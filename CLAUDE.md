# Security rules

This repo is public and GitHub Pages publishes all of it. Anything committed is readable by anyone, including in the git history after it is deleted.

## Every change

1. After editing or adding a page, run `python3 security/harden.py`. It writes the page's Content-Security-Policy. Skip it and an edited inline script stops running.
2. Before committing, run `python3 security/harden.py --check`. GitHub runs the same check on pull requests and on `main`.
3. Never loosen the policy to make something work. `'unsafe-inline'` and `'unsafe-eval'` are not allowed for scripts. If a page needs a new outside host, add that exact host for that page in `security/harden.py` and say why in the pull request.

## Rules for pages

- Scripts live in this repo. No CDN scripts, tag managers, or trackers.
- Use `addEventListener`, not `onclick="..."` attributes.
- Put visitor or URL text on the page with `textContent`. `innerHTML` is only for markup written in this repo.
- Look up URL input with `Object.hasOwn(table, key)`, never `table[key]` alone.
- No keys, passwords, client data, or `.env` files. If one is ever committed, revoke it first, then remove it.
- `torq-preview/` is encrypted, and its files are public, so the password is the only lock and can be guessed offline without limit. Use a random passphrase of at least six words. When it changes, generate a new salt too. Old versions in the git history still open with the old password.

## Anything with a server, login, or database

Don't build it in this repo. Wherever it is built, all 20 of these must be handled, each with a test that attempts the attack.

| Attack | Required defense |
|---|---|
| HTTP/2 rapid reset | Sit behind a CDN with DDoS protection; keep the web server patched |
| Over-long username login bypass (bcrypt ignores input past 72 bytes) | Hash passwords alone with Argon2id; never use bcrypt to build a cache key |
| Forged SAML login | Maintained SAML library, kept patched; read identity only from the signed assertion |
| Spoofed Microsoft login email | Identify users by issuer plus `sub` (or `tid` plus `oid`), never by email |
| 2FA brute force through GraphQL aliases | Count attempts per account, not per request; cap aliases and query cost |
| 2FA code replay | Accept each code once; record the last time step used |
| Regex freeze (ReDoS) | Cap input length; no nested quantifiers; use RE2 for untrusted input |
| JWT signed with the public key | Pin the accepted algorithm in code; never read it from the token |
| Request smuggling | Patched proxy and server; HTTP/2 to the origin; reject requests with conflicting lengths |
| Cache poisoning by header | Never build output from unkeyed headers such as `X-Forwarded-Host`; don't cache signed-in pages |
| Rate limit bypass by spoofed IP | Trust `X-Forwarded-For` only from your own proxy; also limit per account |
| Reading past RLS through a view | `security_invoker = true` on every Postgres view; test as a second user |
| Predictable `Math.random` tokens | `crypto.randomBytes(32)` or `crypto.getRandomValues` |
| Guessing tokens by timing | Constant-time comparison (`crypto.timingSafeEqual`) |
| Padding oracle on cookies | Authenticated encryption (AES-GCM), or random session IDs with no data in them |
| Prototype pollution to code execution | Validate input against a schema; reject `__proto__`, `constructor`, `prototype` |
| Template injection | Never compile a template from user input; pass it as data |
| XXE file read | Turn off DTDs and external entities in the XML parser |
| WebSocket hijacking | Check `Origin` on connect and require a per-session token |
| Unicode username clone | Normalize (NFKC, then case-fold) before saving and before the unique check |

Also required: permission checks on the server for every record, parameterized queries, `HttpOnly`, `Secure` and `SameSite` cookies, rate limits on login and forms, HTTPS only, secrets in the host's secret store, and MFA on every admin account.

<!-- ship-secure:start -->
## Security

Use the `ship-secure` skill (`.claude/skills/ship-secure/SKILL.md`) on every task that adds or changes code here. Before calling work done, run:

`python3 .claude/skills/ship-secure/scripts/security_scan.py . --deps`

Fix every HIGH finding. Never commit keys or `.env` files.
<!-- ship-secure:end -->
