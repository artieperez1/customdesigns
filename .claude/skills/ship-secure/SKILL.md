---
name: ship-secure
description: Security skill for everything built or changed - websites, landing pages, apps, APIs, forms, databases, AI features, automations, and deploys. Use it on EVERY task that writes or edits code, not only when security is mentioned. Build mode applies safe defaults while coding; audit mode checks an existing project against 20 named attacks (SAML forgery, JWT confusion, RLS bypass, 2FA replay, request smuggling, prototype pollution and more) plus the everyday holes that breach small apps - leaked keys, missing access checks, injection, unsafe uploads, unverified webhooks. Triggers - "is this secure", "audit my app", "can this be hacked", "harden this", "security check", "before I launch", login, payments, admin, API key, Supabase, webhook, upload. Not for attacking systems the user doesn't own.
---

# Ship Secure

Every project should be hard to break into before it goes live. This skill has two modes and one gate. No app is unhackable, so never say one is. Report what was checked, what was fixed, and what is still open.

## Pick the mode

- **Build** (default): any task that creates or changes code. Apply the rules silently and mention security in the reply only when something needs the user.
- **Audit**: "is this secure," "check my app," or a launch. On a smaller task in a project you haven't seen audited, run the scanner, finish the task, and offer the full audit in one line.

Work that changes code ends at the gate. If the user only asked for a check, report and offer the fixes; don't edit.

## 1. Size the attack surface first

Work out which of these the project has. Skip what doesn't apply, because a list of irrelevant warnings hides the real one.

| The project has | Read |
|---|---|
| Static pages only | Section 2 rules marked **S**, then hosting in `references/baseline.md` |
| Forms, API routes, or a server | All of section 2, `references/baseline.md`, and `references/attacks.md` 7, 10, 11, 16, 17 |
| Login, sessions, SSO, 2FA, or roles | `references/attacks.md` 2-6, 8, 11, 13-15, 20 |
| Supabase, Firebase, or Postgres | `references/attacks.md` 12, and "Data" in `references/baseline.md` |
| GraphQL, WebSockets, XML, templates, a proxy or CDN | `references/attacks.md` 1, 5, 9, 10, 17-19 |
| An LLM, agent, or chatbot | "AI features" in `references/baseline.md` |
| Payments or webhooks | "Webhooks and money" in `references/baseline.md` |

## 2. Rules while building

The first four cause most small-app breaches. Get them right before worrying about exotic attacks.

1. **Check ownership on the server, on every request.** Being logged in isn't permission. Each read, write, and delete confirms this user may touch this record. Hiding a button is not access control.
2. **S: Secrets never reach the browser or the repo.** Anything prefixed `NEXT_PUBLIC_`, `VITE_`, or `REACT_APP_` is public, and so is everything in client JavaScript. Keep keys in the host's environment settings. A key that was ever committed is burned: rotate it first, then clean up. Deleting the line doesn't help because git history keeps it.
3. **Never build a query, shell command, HTML string, or template by joining in user input.** Use parameterized queries, argument arrays, and `textContent` or framework escaping.
4. **Validate on the server with an allowlist schema.** Name the fields you accept. Spreading a request body into a database write lets someone send `role: "admin"`.
5. **Use a maintained auth provider or library.** Don't hand-write password hashing, session tokens, SAML, or JWT checks.
6. **Limit anything that costs money or can be guessed:** login, reset, 2FA, forms, email or SMS sends, LLM calls. Key limits by account as well as IP.
7. **S: Load as little third-party code as possible.** Self-host it, or pin the version with an `integrity` hash. Every outside script can read everything on the page.
8. **Fail closed and stay quiet.** An error in an auth check denies access. Users see a generic message; details go to server logs, without passwords, tokens, or personal data. Catch errors in every async handler: in Express 4, one unhandled rejection lets a stranger crash the server.
9. **S: A password box in front of public files protects nothing** unless the content is encrypted or the server refuses to send it. `noindex` hides a page from Google, not from people.
10. **Collect less.** Data you never stored can't leak. Never take SSNs, card numbers, or credit reports through a general contact form. Send people to the provider built for it.

If a request conflicts with a rule ("just put the key in the front end for now"), build the safe version, which is usually a small server route, and say so in one line.

## 3. Audit

1. **Map it.** List entry points (routes, forms, webhooks, uploads), who may call each, where secrets live, and what data would hurt to lose.
2. **Run the scanner:** `python3 <skill>/scripts/security_scan.py <project> --deps --history`. `--history` checks old commits for secrets and needs a full clone. It matches patterns, so it can't see missing access checks or broken logic. A clean scan is the start of the audit.
3. **Read the code** for what the scanner can't see. Trace each entry point from input to database and ask "what if I change this ID, repeat this call, skip this step, or send this twice?" Then walk `references/attacks.md` and give every attack a verdict: vulnerable, protected (cite the line), or not applicable (say why). Note features that are unfinished or not connected yet, since their holes open when they go live.
4. **Prove it** where that is safe: a failing test, or a request against a local copy. Never run attacks against a live site, a third party's service, or anything the user doesn't own. No load testing in production.
5. **Fix** by severity. Fix clear problems in the code now. Ask first when a fix would log users out, change data, rotate a live key, or change what the product does.
6. **Re-test** each fix, and confirm the normal path still works.

Severity:
- **Critical**: a stranger can get data, money, or control today, or knock the site offline with a single request. Open signup counts as a stranger, because anyone can make an account. If the project is live, tell the user right away, then finish the audit.
- **High**: the same, but it needs an account that isn't open to everyone, or a specific condition.
- **Medium**: needs another bug to matter, or the impact is limited.
- **Low**: hardening.

Report in this shape, in plain words, because the reader may not be an engineer:

```
**Verdict:** one sentence: safe to launch, or not, and why.

| Severity | What someone could do | Where | Status |
|---|---|---|---|

Status is Fixed, Open, or Needs you.

**The 20 named attacks:** one line each for vulnerable, protected, and not applicable.
**You need to do:** steps only the user can take (rotate a key, change a dashboard setting).
**Not checked:** what was out of reach, and why.
```

Don't pad it. If a project is clean, say so and stop. Every finding needs a file and line, plus a concrete story of who does what. Drop any you can't write that story for.

## 4. The gate

Before saying work is done, committing, or deploying:

- `security_scan.py --deps` exits 0, and you have read its NOTE lines, which list what it could not check. Fix HIGH findings. For a false positive, add `security-ok: <reason>` on that line. For an old commit, a whole file, or a package, add the printed id and a reason to `.ship-secure-ok`. A secret in history goes there only after the user confirms it was rotated. Never accept a finding just to get a pass.
- New or changed endpoints: tested with no login and with the wrong user, and both are refused.
- Dependencies: no known high or critical issue in anything that ships.
- The site still works after the hardening. A content policy that breaks the form is a bug.

If any line can't be checked, say which one.

## 5. Keep every project covered

If the project has no `.claude/skills/ship-secure/`, install the guardrails when you first build in it:

`python3 <skill>/scripts/install.py <project>`

It adds this skill, a `CLAUDE.md` note so each session uses it, a hook that stops Claude from pushing when the scan finds a HIGH issue, and a GitHub check on every push and pull request. It merges with existing files. Run it again to update; that replaces the project's copy of this skill but keeps `references/project.md`. Tell the user in one line that it was added.

The hook catches ordinary pushes made through Claude, including keys in commits that aren't on the remote yet. It is a safety net, not a wall. If a host deploys straight from the main branch, the GitHub check reports a problem but can't stop that deploy, so suggest branch protection or a deploy step that depends on the check.

## 6. Learn

When a hole gets past this skill, fix it, then add the smallest rule that would have caught it: a scanner pattern with a test if it's mechanical, a line in the references if it needs judgment. Put rules that apply to one project in its `references/project.md`, and change everything else in the main copy of this skill. Never loosen a rule to make a scan pass.
