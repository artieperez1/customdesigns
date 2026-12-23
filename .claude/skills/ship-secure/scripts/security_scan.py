#!/usr/bin/env python3
"""Pattern scanner for common security holes. Standard library only.

  security_scan.py [PATH] [--deps] [--history | --unpushed] [--json]

Exit 0: nothing HIGH. Exit 1: at least one HIGH. Exit 2: the scan could not run.
Secret values are never printed.

Suppress a false positive with a comment on the same line: security-ok: <reason>
Where a comment can't go (old commits, whole files, packages), add a line to
.ship-secure-ok in the project root: <id printed with the finding> <reason>
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

PACKAGES = {".git", "node_modules", "venv", ".venv", "__pycache__"}
# Generated or third-party code: checked for secrets, not for coding patterns.
BUILT = {"dist", "build", ".next", "out", "vendor", "coverage"}
SKIP_NAMES = {"package-lock.json", "yarn.lock", "pnpm-lock.yaml", "poetry.lock", "bun.lock"}
OWN_DIR = ".claude/skills/ship-secure/"
MAX_BYTES = 3_000_000
LONG_LINE = 5_000

JS = {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro", ".html", ".htm"}
PY = {".py"}
CODE = JS | PY | {".rb", ".php", ".go", ".java", ".cs"}
HTML = {".html", ".htm", ".vue", ".svelte", ".astro", ".jsx", ".tsx", ".php"}
YAML = {".yml", ".yaml"}

SECRETS = [
    ("Stripe secret key", r"\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}"),
    ("Webhook signing secret", r"\bwhsec_[A-Za-z0-9+/=]{20,}"),
    ("AWS access key", r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b"),
    ("GitHub token", r"\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})"),
    ("Slack token", r"\bxox[abprs]-[A-Za-z0-9-]{20,}"),
    ("Anthropic key", r"\bsk-ant-[A-Za-z0-9_-]{20,}"),
    ("OpenAI key", r"\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}"),
    ("SendGrid key", r"\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}"),
    ("Supabase secret key", r"\bsb_secret_[A-Za-z0-9_-]{16,}"),
    ("Resend key", r"\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{16,}"),
    ("Private key", r"-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY"),
    ("Database URL with password", r"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis)://[^\s:/@\"'`]+:(?![\$<{\[*]|password\b|postgres@)[^\s@\"'`]{6,}@(?!localhost|127\.0\.0\.1)"),
]
SECRETS = [(n, re.compile(p)) for n, p in SECRETS]
JWT = re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}")

SENSITIVE = r"(?:token|secret|otp|passw|session|reset|nonce|api_?key|invite|verif|csrf|salt|auth|\bcode)"
INPUT = r"(?:req(?:uest)?\.(?:body|query|params|headers|args|form|json|GET|POST)|searchParams|location\.(?:hash|search|href)|document\.referrer|event\.data)"

# (id, severity, extensions, regex, message)
RULES = [
    ("public-secret", "HIGH", None, r"\b(?:NEXT_PUBLIC|VITE|REACT_APP|EXPO_PUBLIC|PUBLIC)_[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE_KEY|PASSWORD)", "A secret has a public prefix, so it is shipped to every visitor"),
    ("weak-random", "HIGH", JS, rf"(?i){SENSITIVE}\w*\s*[:=][^;\n]{{0,80}}Math\.random\(", "Token built from Math.random(), which can be predicted. Use crypto.randomBytes or getRandomValues"),
    ("weak-random", "HIGH", PY, rf"(?i){SENSITIVE}\w*\s*=[^\n]{{0,80}}\brandom\.(?:choice|randint|random|sample|choices|getrandbits)\(", "Token built from random. Use the secrets module"),
    ("sql-injection", "HIGH", JS, r"(?i)\b(?:query|execute|raw|unsafe|queryRawUnsafe|executeRawUnsafe|prepare)\(\s*`\s*(?:select|insert|update|delete|with)\b[^`]*\$\{", "SQL built from a template string. Use parameters"),
    ("sql-injection", "HIGH", JS, r"(?i)\b(?:query|execute|raw)\(\s*([\"'])\s*(?:select|insert|update|delete)\b(?:(?!\1)[^\n])*\1\s*\+", "SQL built by joining strings. Use parameters"),
    ("sql-injection", "HIGH", PY, r"(?i)\bexecute(?:many)?\(\s*(?:f[\"']|[\"'][^\n]*[\"']\s*(?:%\s*[\w(]|\+|\.format\())", "SQL built from formatted text. Use parameters"),
    ("command-injection", "HIGH", JS, r"\b(?:exec|execSync)\(\s*(?:`[^`\n]*\$\{|[\"'][^\"'\n]*[\"']\s*\+)", "Shell command built from variables. Use execFile with an argument array"),
    ("command-injection", "HIGH", PY, r"(?:os\.system\(\s*(?:f[\"']|[^\n)]*\+)|subprocess\.\w+\(\s*f[\"'][^\n]*shell\s*=\s*True)", "Shell command built from variables. Pass a list without shell=True"),
    ("eval-input", "HIGH", CODE, rf"\b(?:eval|new Function)\([^\n)]*{INPUT}", "User input is run as code"),
    ("dom-xss", "HIGH", JS, rf"(?:innerHTML|outerHTML)\s*\+?=[^\n;]*{INPUT}|(?:insertAdjacentHTML|document\.write)\([^\n]*{INPUT}", "User input written into the page as HTML. Use textContent"),
    ("ssrf", "HIGH", JS, rf"\b(?:fetch|got|axios(?:\.\w+)?)\(\s*{INPUT}", "Server fetches any address a visitor names. Allowlist hosts and block private addresses"),
    ("hardcoded-secret", "MEDIUM", CODE, r"(?i)\b\w*(?:secret|password|passwd|api_?key|private_?key)\w*[\"']?\s*[:=]\s*[\"'](?=[^\"'\s]*\d)[^\"'\s<>{}$]{12,}[\"']", "Looks like a secret written in code. Load it from the environment"),
    ("raw-html", "MEDIUM", JS, r"dangerouslySetInnerHTML|\bv-html=|\{@html\b", "Raw HTML output. Confirm the source is trusted or sanitized with DOMPurify"),
    ("tls-off", "HIGH", CODE, r"rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\W{1,6}0|\bverify\s*=\s*False\b|InsecureSkipVerify:\s*true", "Certificate checks are off, so traffic can be intercepted"),
    ("jwt-none", "HIGH", CODE, r"(?i)algorithms?[\"']?\s*[:=]\s*(?:\[[^\]]*)?[\"']none[\"']|verify_signature[\"']?\s*:\s*False", "JWT signature is not checked"),
    ("jwt-mixed-alg", "HIGH", CODE, r"algorithms[\"']?\s*[:=]\s*\[[^\]]*(?:HS\d+[^\]]*[RE]S\d+|[RE]S\d+[^\]]*HS\d+)", "JWT accepts HMAC and public-key algorithms together (attack 8)"),
    ("jwt-no-alg", "MEDIUM", JS, r"\bjwt\.verify\((?![^\n]*algorithms)[^\n]*\)", "jwt.verify without a fixed algorithm list (attack 8)"),
    ("jwt-decode", "MEDIUM", JS, r"\b(?:jwt\.decode|jwtDecode|jwt_decode)\(", "Decoding a JWT does not verify it. Never use the result for a trust decision"),
    ("timing", "MEDIUM", JS, r"(?i)\b\w*(?:signature|hmac|digest|secret|apikey|api_key)\w*\s*[!=]==?\s*(?!null|undefined|[\"'`]|true|false|\d)\w", "Secret compared with ===. Use crypto.timingSafeEqual (attack 14)"),
    ("old-cipher", "HIGH", JS, r"\bcreate(?:Cipher|Decipher)\(", "Outdated cipher call with weak key handling. Use createCipheriv with aes-256-gcm"),
    ("cbc", "MEDIUM", CODE, r"(?i)aes-?\d{3}-cbc|\bMODE_CBC\b", "AES-CBC without authentication allows padding oracle attacks. Use GCM (attack 15)"),
    ("weak-hash", "HIGH", CODE, r"(?i)(?:md5|sha1|sha256)[\"'()]*[^\n]{0,30}passw", "Fast hash used on a password. Use Argon2id"),
    ("xxe", "HIGH", CODE, r"\bnoent\s*:\s*true|resolve_entities\s*=\s*True|LIBXML_NOENT", "XML parser expands external entities (attack 18)"),
    ("xml-stdlib", "MEDIUM", PY, r"^\s*(?:import|from)\s+(?:xml\.(?:etree|dom|sax)|lxml)\b", "Use defusedxml if any of this XML comes from outside (attack 18)"),
    ("ssti", "HIGH", CODE, rf"render_template_string\([^\n]*(?:{INPUT}|\+|\bf[\"'])|(?:ejs\.render|Handlebars\.compile|pug\.(?:render|compile)|nunjucks\.renderString)\([^\n]*{INPUT}", "User input becomes a server template (attack 17)"),
    ("proto-pollution", "MEDIUM", JS, rf"\b(?:merge|defaultsDeep|extend|deepmerge|set)\([^\n]*{INPUT}", "Request data merged into an object. Validate it with a strict schema first (attack 16)"),
    ("mass-assignment", "MEDIUM", JS, r"(?:data|values|insert|update|create)\s*[:(]\s*(?:\{\s*\.\.\.)?\s*(?:req|request)\.body\b|\.(?:insert|update|upsert|create)\(\s*(?:body|await req(?:uest)?\.json\(\))\s*\)", "Whole request body written to the database. List the allowed fields"),
    ("redos", "MEDIUM", CODE, r"\((?:\?:)?(?:\\[wdsS]|\[[^\]\n]+\]|\.|[a-zA-Z])[+*]\)[+*]", "Nested repeat in a regex can freeze the server (attack 7)"),
    ("regex-input", "MEDIUM", JS, rf"new RegExp\([^\n]*{INPUT}", "User input used as a regex. Escape it first (attack 7)"),
    ("forwarded-for", "MEDIUM", CODE, r"(?i)[\"']x-forwarded-for[\"']", "Clients can fake this header. Use the IP your host sets, and limit by account too (attack 11)"),
    ("forwarded-host", "MEDIUM", CODE, r"(?i)[\"']x-forwarded-host[\"']|\$\{\s*req\.(?:headers\.host|hostname)\s*\}", "URL built from a header the client controls. Use a configured site URL (attack 10)"),
    ("open-redirect", "MEDIUM", CODE, rf"\bredirect\(\s*{INPUT}", "Redirect target comes from the request. Allow only your own paths"),
    ("cors-any", "MEDIUM", CODE | {".json", ".toml"}, r"(?i)access-control-allow-origin[\"']?\s*[,:]\s*(?:[\"']value[\"']\s*:\s*)?[\"']\*|\bcors\(\s*\)", "Any site may call this. List exact origins unless the data is public"),
    ("cors-reflect", "HIGH", JS, r"(?i)access-control-allow-origin[\"']\s*,\s*(?:req|request)\.headers|\borigin\s*:\s*true[^\n]*credentials\s*:\s*true", "Any origin is trusted with the user's cookies"),
    ("token-storage", "MEDIUM", JS, r"(?i)localStorage(?:\.setItem\(\s*[\"'`]|\.|\[[\"'])\w*(?:token|jwt|session|secret)", "Login token in localStorage can be read by any script. Use an HttpOnly cookie"),
    ("ws-origin", "MEDIUM", JS, r"new (?:WebSocketServer|WebSocket\.Server)\((?![^\n]*verifyClient)", "Confirm the Origin header is checked when a socket opens (attack 19)"),
    ("http-asset", "HIGH", HTML, r"<(?:script|iframe|form|link)\b[^>]*\b(?:src|href|action)=[\"']http://(?!localhost|127\.0\.0\.1|www\.w3\.org)", "Loaded or sent without encryption. Use https"),
    ("dev-host", "MEDIUM", JS, r"\bserver\s*:\s*\{[^}]*\bhost\s*:\s*(?:true|[\"']0\.0\.0\.0[\"'])", "Dev server is open to everyone on the network. Keep it on localhost"),
    ("debug-on", "HIGH", PY, r"\.run\([^\n]*debug\s*=\s*True|^\s*DEBUG\s*=\s*True\b", "Debug mode can expose code and run commands in production"),
    ("firebase-open", "HIGH", {".rules"}, r"allow\s+[\w,\s]+:\s*if\s+true", "Firebase rule lets anyone in"),
    ("pr-target", "HIGH", YAML, r"^\s*pull_request_target\s*:|\bon:\s*\[?[^\]\n]*pull_request_target", "Runs outside pull requests with your secrets. Use pull_request"),
    ("actions-injection", "HIGH", YAML, r"(?:run:|echo)[^\n]*\$\{\{\s*github\.(?:event\.[\w.]*(?:title|body|message|ref|label)|head_ref)", "Text from a pull request is run as a command. Pass it through env"),
    ("action-unpinned", "MEDIUM", YAML, r"uses:\s*(?!actions/|github/|\./|docker://)[\w.-]+/[\w./-]+@(?![0-9a-f]{40}\b)\S+", "Third-party action is not pinned to a commit SHA"),
]
RULES = [(i, s, e, re.compile(p, re.M), m) for i, s, e, p, m in RULES]

SCRIPT_TAG = re.compile(r"<script\b[^>]*\bsrc=[\"'](?:https:)?//[^\"']+[\"'][^>]*>", re.I)
NAME = r'((?:"?\w+"?\.)?"?\w+"?)'
CREATE_TABLE = re.compile(rf"\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?{NAME}", re.I)
SET_RLS = re.compile(rf"\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?{NAME}\s+(enable|disable)\s+row\s+level\s+security", re.I)
CREATE_VIEW = re.compile(rf"\bcreate\s+(?:or\s+replace\s+)?(materialized\s+)?view\s+(?:if\s+not\s+exists\s+)?{NAME}([^;]*?)\bas\b", re.I)
INVOKER = re.compile(r"security_invoker\s*=\s*(?:true|on|1)", re.I)
ALTER_VIEW = re.compile(rf"\balter\s+view\s+(?:if\s+exists\s+)?{NAME}\s+set\s*\([^)]*security_invoker\s*=\s*(?:true|on|1)", re.I)
POLICY = re.compile(r"\bcreate\s+policy\b[^;]*", re.I)
FUNCTION = re.compile(r"\bcreate\s+(?:or\s+replace\s+)?function\b", re.I)
SQL_COMMENT = re.compile(r"--[^\n]*|/\*.*?\*/", re.S)
OK_NOTE = re.compile(r"security-ok:\s*\S{3,}")


def run(cmd, cwd):
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, errors="replace")


def list_files(root):
    r = run(["git", "ls-files", "-co", "--exclude-standard", "-z"], root)
    names = [n for n in r.stdout.split("\0") if n] if r.returncode == 0 else []
    if not names:  # not a repo, or a folder its parent repo ignores
        for d, dirs, files in os.walk(root):
            dirs[:] = [x for x in dirs if x not in PACKAGES]
            names += [os.path.relpath(os.path.join(d, f), root) for f in files]
    for n in sorted(set(names)):
        p = Path(n)
        if OWN_DIR in n.replace(os.sep, "/") or p.name in SKIP_NAMES or PACKAGES & set(p.parts[:-1]):
            continue
        full = root / n
        if full.is_file() and not full.is_symlink():
            yield n, full


def jwt_is_admin(m):
    """Supabase's anon key is a public JWT. Only service_role is a secret."""
    import base64
    part = m.group(1)
    try:
        body = json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))
    except Exception:
        return False
    return isinstance(body, dict) and body.get("role") == "service_role"


def find_secrets(text):
    for name, rx in SECRETS:
        for m in rx.finditer(text):
            yield name, m.start(), m.group(0)
    for m in JWT.finditer(text):
        if jwt_is_admin(m):
            yield "Supabase service_role key", m.start(), m.group(0)


def full_name(name):
    name = name.replace('"', "").lower()
    return name if "." in name else "public." + name


def blank_comments(sql):
    """Remove comments but keep every line number."""
    return SQL_COMMENT.sub(lambda m: re.sub(r"[^\n]", " ", m.group(0)), sql)


class Scan:
    def __init__(self, root):
        self.root, self.findings, self.notes, self.count = root, [], [], 0
        self.sql = []
        self.accepted = {}
        ok = root / ".ship-secure-ok"
        for line in ok.read_text().splitlines() if ok.is_file() else []:
            key, _, reason = line.strip().partition(" ")
            if key and not key.startswith("#") and len(reason.strip()) >= 3:
                self.accepted[key] = reason.strip()

    def add(self, sev, rule, where, line, msg, key=None):
        """key: id for .ship-secure-ok, given to findings that can't carry a comment."""
        if key in self.accepted:
            note = f"Accepted {key}: {self.accepted[key]}"
            if note not in self.notes:
                self.notes.append(note)
            return
        if key:
            msg += f" (id {key})"
        f = {"severity": sev, "rule": rule, "file": where, "line": line, "message": msg}
        if f not in self.findings:
            self.findings.append(f)

    def hit(self, sev, rule, name, text, pos, msg):
        start = text.rfind("\n", 0, pos) + 1
        end = text.find("\n", pos)
        if OK_NOTE.search(text[start:end if end != -1 else len(text)]):
            return
        self.add(sev, rule, name, text.count("\n", 0, pos) + 1, msg)

    def file(self, name, full):
        base, ext = full.name, full.suffix.lower()
        if re.fullmatch(r"\.env(\..+)?", base) and not re.search(r"example|sample|template", base):
            self.add("HIGH", "env-file", name, 1, "Environment file is not ignored by git. Add it to .gitignore and rotate its keys if it was pushed", f"env-file:{name}")
        if ext in {".pem", ".p12", ".pfx"} or base in {"id_rsa", "id_ed25519"}:
            self.add("HIGH", "key-file", name, 1, "Key file in the project. Move it out and rotate it if it was pushed", f"key-file:{name}")
        if full.stat().st_size > MAX_BYTES:
            if ext in CODE | {".json", ".sql", ".md", ".txt"} | YAML:
                self.notes.append(f"Skipped {name}: larger than {MAX_BYTES // 1_000_000} MB")
            return
        raw = full.read_bytes()
        if raw[:2] in (b"\xff\xfe", b"\xfe\xff"):
            text = raw.decode("utf-16", "replace")
        elif b"\0" in raw[:8000]:
            return
        else:
            text = raw.decode("utf-8", "replace")
        self.count += 1
        for label, pos, _ in find_secrets(text):
            self.hit("HIGH", "secret", name, text, pos, f"{label} in a file. Rotate it, then load it from the environment")
        if ext == ".sql":
            self.sql.append((name, blank_comments(text)))
        if BUILT & set(Path(name).parts[:-1]) or re.search(r"\.min\.js$|\.module\.js$|\.bundle\.js$", base):
            return
        # Very long lines are embedded data or bundles; patterns there are slow and noisy.
        code = "\n".join(" " if len(l) > LONG_LINE else l for l in text.split("\n"))
        for rule, sev, exts, rx, msg in RULES:
            if exts is not None and ext not in exts:
                continue
            if exts is None and ext == ".md":
                continue
            for m in rx.finditer(code):
                self.hit(sev, rule, name, code, m.start(), msg)
        if ext in HTML:
            for m in SCRIPT_TAG.finditer(code):
                if "integrity=" not in m.group(0):
                    self.hit("MEDIUM", "script-no-sri", name, code, m.start(), "Outside script with no integrity hash. Self-host it or pin it")

    def database(self):
        rls = {}  # later statements win, so a table can be switched off again
        for _, t in self.sql:
            for m in SET_RLS.finditer(t):
                rls[full_name(m.group(1))] = m.group(2).lower() == "enable"
        invoker = {full_name(m.group(1)) for _, t in self.sql for m in ALTER_VIEW.finditer(t)}
        exposed = (self.root / "supabase").is_dir() or any("supabase" in n for n, _ in self.sql)
        for name, t in self.sql:
            for m in CREATE_TABLE.finditer(t):
                table = full_name(m.group(1))
                private = table.split(".")[0] in {"auth", "private", "internal", "extensions"}
                if exposed and not private and not rls.get(table):
                    self.hit("HIGH", "rls-off", name, t, m.start(), f"Table {table} does not have row level security on")
            for m in CREATE_VIEW.finditer(t):
                v = full_name(m.group(2))
                if m.group(1):
                    self.hit("MEDIUM", "matview", name, t, m.start(), f"Materialized view {v} has no RLS. Keep it out of the exposed schema (attack 12)")
                elif not INVOKER.search(m.group(3)) and v not in invoker:
                    self.hit("HIGH" if exposed else "MEDIUM", "view-bypass", name, t, m.start(), f"View {v} skips row level security. Add with (security_invoker = true) (attack 12)")
            for m in POLICY.finditer(t):
                rule = m.group(0)
                action = re.search(r"\bfor\s+(select|insert|update|delete|all)\b", rule, re.I)
                action = action.group(1).lower() if action else "all"  # Postgres default
                if action == "select" or re.search(r"\bto\s+\"?service_role\b", rule, re.I):
                    continue
                if re.search(r"\b(?:using|check)\s*\(\s*true\s*\)", rule, re.I):
                    self.hit("HIGH", "open-policy", name, t, m.start(), "Policy lets anyone " + ("change" if action == "all" else action) + " rows")
            starts = [m.start() for m in FUNCTION.finditer(t)] + [len(t)]
            for i, j in zip(starts, starts[1:]):
                if re.search(r"security\s+definer", t[i:j], re.I) and not re.search(r"set\s+search_path", t[i:j], re.I):
                    self.hit("MEDIUM", "definer-path", name, t, i, "security definer function without a fixed search_path")

    def deps(self):
        locks = [n for n, _ in ((str(p.relative_to(self.root)), p) for p in self.root.rglob("package-lock.json"))
                 if not (PACKAGES | BUILT) & set(Path(n).parts)]
        if not locks:
            self.notes.append("Dependencies not checked: no package-lock.json found")
        for lock in locks:
            folder = (self.root / lock).parent
            try:
                ship = json.loads(run(["npm", "audit", "--package-lock-only", "--omit=dev", "--json"], folder).stdout)["vulnerabilities"]
                every = json.loads(run(["npm", "audit", "--package-lock-only", "--json"], folder).stdout)["vulnerabilities"]
            except (OSError, ValueError, KeyError):
                self.notes.append(f"Dependencies not checked for {lock}: npm audit failed")
                continue
            for pkg, v in every.items():
                if v["severity"] not in ("high", "critical"):
                    continue
                live = pkg in ship
                self.add("HIGH" if live else "MEDIUM", "dependency", lock, 1,
                         f"{pkg} has a known {v['severity']} vulnerability" + ("" if live else " (build tool only)"), f"dependency:{pkg}")

    def history(self, unpushed=False):
        """Check commits for secrets: all of them, or only those no remote has yet."""
        if not unpushed and run(["git", "rev-parse", "--is-shallow-repository"], self.root).stdout.strip() == "true":
            self.notes.append("History only partly checked: shallow clone. Run git fetch --unshallow first")
        which = ["--branches", "--tags", "HEAD", "--not", "--remotes"] if unpushed else ["--all"]
        # Without the exclude, this skill's own rules would match themselves.
        p = subprocess.Popen(["git", "log", *which, "-p", "--no-color", "--no-ext-diff", "--format=commit %H", "--", ".", f":(exclude){OWN_DIR}**"],
                             cwd=self.root, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, errors="replace")
        commit = path = "?"
        for line in p.stdout:
            if line.startswith("commit "):
                commit = line[7:15]
            elif line.startswith("+++ "):
                path = line[4:].strip().removeprefix("b/")
                if re.fullmatch(r"\.env(\..+)?", Path(path).name) and not re.search(r"example|sample|template", path):
                    self.add("HIGH", "env-history", f"{path} @ {commit}", 0, "Environment file in git history. Rotate everything in it", f"env-history:{path}")
            elif line.startswith("+") and not OK_NOTE.search(line):
                for label, _, value in find_secrets(line):
                    key = "secret:" + hashlib.sha256(value.encode()).hexdigest()[:12]
                    self.add("HIGH", "secret-history", f"{path} @ {commit}", 0, f"{label} in git history. Rotate it; deleting the file is not enough", key)
        if p.wait() != 0:
            self.notes.append("History not checked: not a git repository, or git log failed")


def main(argv=None):
    ap = argparse.ArgumentParser(description="Scan a project for common security holes.")
    ap.add_argument("path", nargs="?", default=".")
    ap.add_argument("--deps", action="store_true", help="check npm packages for known vulnerabilities")
    ap.add_argument("--history", action="store_true", help="check past commits for secrets")
    ap.add_argument("--unpushed", action="store_true", help="check commits no remote has yet for secrets")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    root = Path(a.path).resolve()
    if not root.is_dir():
        print(f"Not a folder: {root}", file=sys.stderr)
        return 2
    s = Scan(root)
    for name, full in list_files(root):
        s.file(name, full)
    s.database()
    if a.deps:
        s.deps()
    if a.history or a.unpushed:
        s.history(unpushed=not a.history)
    if not s.count:
        print(f"No readable files in {root}, so nothing was checked", file=sys.stderr)
        return 2
    s.findings.sort(key=lambda f: (f["severity"] != "HIGH", f["file"], f["line"]))
    high = sum(f["severity"] == "HIGH" for f in s.findings)
    if a.json:
        print(json.dumps({"files": s.count, "findings": s.findings, "notes": s.notes}, indent=2))
    else:
        for f in s.findings:
            where = f["file"] + (f":{f['line']}" if f["line"] else "")
            print(f"{f['severity']:<6} {where}  [{f['rule']}] {f['message']}")
        for n in s.notes:
            print(f"NOTE   {n}")
        print(f"\n{s.count} files checked: {high} high, {len(s.findings) - high} medium.")
        print("Patterns only. This cannot see missing access checks or logic flaws.")
    return 1 if high else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # a crash must not look like "found a problem" or like a pass
        print(f"Scan failed: {type(e).__name__}: {e}", file=sys.stderr)
        sys.exit(2)
