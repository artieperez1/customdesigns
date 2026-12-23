#!/usr/bin/env python3
"""Give every page a strict Content-Security-Policy, and refuse unsafe patterns.

    python3 security/harden.py           write or refresh the policy in every page
    python3 security/harden.py --check   change nothing; exit 1 if anything is unsafe or stale

Run it after editing any page: a policy lists the exact hash of each inline
script, so an edited script stays blocked until its hash is refreshed.
"""
import base64
import hashlib
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Every outside host a page may contact. Anything missing here is blocked by the browser.
# Scripts are deliberately absent: they must be served from this repo.
GOOGLE_FONTS = {"style-src": ["https://fonts.googleapis.com"], "font-src": ["https://fonts.gstatic.com"]}
JOHN_PAINE = {"img-src": ["https://jp3co.com"], "frame-src": ["https://www.linkedin.com"]}
GOTORQ = "https://www.gotorq.com"
PAGES = "https://artieperez1.github.io"
EXTRA = {
    "airline.html": {"media-src": ["https://d8j0ntlcm91z4.cloudfront.net"]},
    "gotorq-local.html": {
        "style-src": [GOTORQ], "font-src": [GOTORQ], "img-src": [GOTORQ, PAGES],
        "media-src": [GOTORQ, PAGES], "base-uri": [GOTORQ],
    },
}

TAG = re.compile(r'[ \t]*<meta http-equiv="Content-Security-Policy"[^>]*>\n?', re.I)
CHARSET = re.compile(r"<meta charset[^>]*>\n?", re.I)
SCRIPT = re.compile(r"<script\b([^>]*)>(.*?)</script\s*>", re.I | re.S)
TYPE = re.compile(r"""\btype\s*=\s*["']?([^"'\s>]+)""", re.I)
SRC = re.compile(r"""\bsrc\s*=\s*["']?([^"'\s>]+)""", re.I)
EXECUTES = {"", "module", "text/javascript", "application/javascript", "importmap"}

UNSAFE_HTML = [
    (re.compile(r"<[a-z][^<>]*\son[a-z]+\s*=\s*[\"']", re.I), "inline event handler (use addEventListener)"),
    (re.compile(r"""\b(?:href|src|action)\s*=\s*["']?\s*javascript:""", re.I), "javascript: URL"),
    (re.compile(r"""<(?:script|link|img|iframe|source|video|audio)\b[^>]*\b(?:src|href)\s*=\s*["']?http://""", re.I),
     "resource loaded over plain http"),
]
UNSAFE_JS = [
    (re.compile(r"\beval\s*\("), "eval()"),
    (re.compile(r"\bnew\s+Function\s*\("), "new Function()"),
    (re.compile(r"\bdocument\.write(?:ln)?\s*\("), "document.write()"),
]
SECRETS = re.compile(
    rb"AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|sk_live_[0-9A-Za-z]{16,}|sk-ant-[0-9A-Za-z_-]{20,}|sk-proj-[0-9A-Za-z_-]{20,}"
    rb"|gh[pousr]_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{40,}|xox[abprs]-[0-9A-Za-z-]{10,}"
    rb"|-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----"
)
SECRET_FILES = re.compile(r"(?:^|/)(?:\.env(?:\..+)?|id_rsa|id_ed25519|.+\.(?:pem|key|p12|pfx))$")


def tracked_files():
    listed = subprocess.run(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
        cwd=ROOT, capture_output=True, check=True, text=True).stdout
    return sorted(name for name in listed.split("\0") if name and (ROOT / name).is_file())


def policy(name, html):
    hashes, has_file_script = [], False
    for attributes, body in SCRIPT.findall(html):
        kind = TYPE.search(attributes)
        if (kind.group(1).lower() if kind else "") not in EXECUTES:
            continue
        if SRC.search(attributes):
            has_file_script = True
            continue
        # Browsers hash the script after turning CRLF into LF.
        digest = hashlib.sha256(body.replace("\r\n", "\n").encode()).digest()
        source = f"'sha256-{base64.b64encode(digest).decode()}'"
        if source not in hashes:
            hashes.append(source)
    if re.search(r"^\s*import\b.*\bfrom\b|[\"']imports[\"']", html, re.M):
        has_file_script = True
    rules = {
        "default-src": ["'none'"],
        "script-src": (["'self'"] if has_file_script else []) + hashes or ["'none'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "data:"],
        "font-src": ["'self'"],
        "media-src": ["'self'"],
        "connect-src": ["'self'"],
        "frame-src": [],
        "worker-src": ["'self'"] if name.startswith("torq-preview/") else [],
        "base-uri": [],
        "form-action": [],
    }
    additions = [EXTRA.get(name, {})]
    if "fonts.googleapis.com" in html:
        additions.append(GOOGLE_FONTS)
    if name.startswith("john-paine/"):
        additions.append(JOHN_PAINE)
    for extra in additions:
        for directive, hosts in extra.items():
            rules[directive] = rules[directive] + hosts
    return "; ".join(f"{directive} {' '.join(sources or [chr(39) + 'none' + chr(39)])}" for directive, sources in rules.items())


def with_policy(name, html):
    html = TAG.sub("", html)
    tag = f'<meta http-equiv="Content-Security-Policy" content="{policy(name, html)}">\n'
    charset, base = CHARSET.search(html), html.lower().find("<base")
    if not charset:
        raise SystemExit(f"{name}: add <meta charset=\"utf-8\"> to the head first")
    # A policy only governs what follows it, so it has to come before any <base>.
    at = base if 0 <= base < charset.start() else charset.end()
    if at and html[at - 1] != "\n" and at == charset.end():
        tag = tag.rstrip("\n")
    return html[:at] + tag + html[at:]


def problems(name, raw):
    found = []
    if SECRET_FILES.search(name):
        found.append("secret file must not be committed")
    if SECRETS.search(raw):
        found.append("looks like a live key or private key; revoke it, then remove it")
    if name.endswith((".html", ".js", ".mjs")) and name != "three.module.js":
        text = raw.decode("utf-8")
        found += [why for pattern, why in UNSAFE_JS if pattern.search(text)]
        if name.endswith(".html"):
            markup = SCRIPT.sub("", text)
            found += [why for pattern, why in UNSAFE_HTML if pattern.search(markup)]
            for attributes, _ in SCRIPT.findall(text):
                src = SRC.search(attributes)
                if src and re.match(r"(?:https?:)?//", src.group(1), re.I):
                    found.append(f"script from another site: {src.group(1)} (download it into this repo)")
    return found


def main():
    check, failures, changed, pages = "--check" in sys.argv[1:], [], 0, 0
    for name in tracked_files():
        path = ROOT / name
        raw = path.read_bytes()
        failures += [f"{name}: {why}" for why in problems(name, raw)]
        if not name.endswith(".html"):
            continue
        pages += 1
        html = raw.decode("utf-8")
        wanted = with_policy(name, html)
        if wanted != html:
            if check:
                failures.append(f"{name}: security policy missing or out of date (run python3 security/harden.py)")
            else:
                path.write_bytes(wanted.encode("utf-8"))
                changed += 1
    for failure in failures:
        print(f"FAIL {failure}")
    print(f"{pages} pages checked, {changed} updated, {len(failures)} problems")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
