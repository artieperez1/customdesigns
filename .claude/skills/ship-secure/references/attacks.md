# The 20 attacks

The list comes from a reel by @murphmaxxing (Nov 2026). The explanations, fixes, and tests here are our own. Most small sites are exposed to only a few of these. Give each a verdict and move on.

Contents: 1 Rapid Reset · 2 bcrypt truncation · 3 SAML forgery · 4 Microsoft email spoof · 5 GraphQL aliases · 6 2FA replay · 7 ReDoS · 8 JWT confusion · 9 Request smuggling · 10 Cache poisoning · 11 Rate-limit spoof · 12 RLS bypass by view · 13 Math.random tokens · 14 Timing · 15 Padding oracle · 16 Prototype pollution · 17 Template injection · 18 XXE · 19 WebSocket hijack · 20 Unicode usernames

## Availability

**1. HTTP/2 Rapid Reset** (CVE-2023-44487). A client opens and cancels streams nonstop until the server falls over. Google reported a 398 million requests-per-second peak in 2023.
- Applies: you run your own HTTP/2 server or load balancer. A managed host or CDN handles it at the edge.
- Fix: patched web server and runtime, a CDN in front, and an origin that accepts traffic only from that CDN.
- Test: check versions and confirm the origin IP isn't directly reachable. Never test by sending load.

**7. ReDoS.** One crafted string makes a regex run for minutes and freezes a single-threaded server.
- Look for: nested or overlapping repeats such as `(a+)+` or `(\w|\d)*`, and `new RegExp(userInput)`.
- Fix: cap input length before matching, use a parser or simple check, or use the RE2 engine. Escape user text before putting it in a pattern.
- Test: time the regex on 50,000 repeated characters plus one that fails. It should finish in milliseconds.

## Login and identity

**2. bcrypt truncation.** bcrypt reads only the first 72 bytes. Okta built a cache key by running user ID + username + password through bcrypt, and with usernames of 52 characters or more, a login could succeed without the right password (fixed Oct 30, 2024).
- Look for: bcrypt over joined fields, or bcrypt used for a cache key or token.
- Fix: hash the password alone with Argon2id. If staying on bcrypt, reject passwords over 72 bytes. Use HMAC-SHA-256 for keys.
- Test: two passwords sharing the first 72 bytes must not both work.

**3. SAML forgery.** The signature is checked on one part of the XML while the identity is read from another. ruby-saml, used by GitLab, needed fixes for this in 2024 (CVE-2024-45409) and again in 2025 (CVE-2025-25291 and 25292).
- Fix: a maintained library on its latest version, or let the auth provider handle it. Require signed assertions, read identity only from the signed element, and check audience, recipient, expiry, and one-time use.
- Test: a response with an edited NameID, and one replayed, are both refused.

**4. Microsoft login email spoof ("nOAuth").** In Entra ID, the `email` claim can be set by another tenant's admin. Matching accounts on it lets an attacker sign in as someone else.
- Look for: account lookup or linking by `email` from a multi-tenant Microsoft login.
- Fix: identify users by `iss` + `sub`, or `tid` + `oid`. Link to an existing account only after that account's owner proves control. The same rule applies to every social login: never auto-link on an unverified email.

**5. 2FA brute force with GraphQL aliases.** One request holds hundreds of aliased `verifyCode` calls, and the rate limiter counts one.
- Fix: count attempts per account inside the verify function, lock after about 5, and expire codes quickly. Also cap aliases, depth, and batch size.
- Test: one request with 20 aliases gets no more attempts than 20 requests would.

**6. 2FA code replay.** A code stays valid for its time window, so a phished or overheard one works again.
- Fix: store the last accepted time step per user and reject it or anything older, atomically. Allow at most one step of clock drift. Offer passkeys, which resist phishing.
- Test: the same code twice; the second fails.

**8. JWT algorithm confusion.** The server expects RS256, but the attacker signs with HS256 using your public key as the secret. A sibling flaw accepts `alg: none`.
- jsonwebtoken 9 and later already refuses this when the key is a proper public key, so call that protected but still fix the list.
- Look for: `verify()` without a fixed algorithm list, and `jwt.decode()` used to make a trust decision.
- Fix: pass `algorithms: ["RS256"]` explicitly, and check issuer, audience, and expiry.
- Test: tokens signed `none`, and HS256 with the public key, are refused.

**13. Predictable tokens.** `Math.random()` output can be worked out from earlier values.
- Fix: `crypto.randomBytes(32)`, `crypto.getRandomValues`, or Python `secrets`. Store reset tokens hashed, single-use, and short-lived. `Math.random()` is fine for animation.

**14. Timing leaks.** `===` stops at the first wrong character, which can reveal a secret bit by bit. A login that answers faster for unknown emails reveals who has an account.
- Fix: `crypto.timingSafeEqual` on equal-length digests, or `hmac.compare_digest`. Run a dummy hash when the user doesn't exist, and return the same message either way.

**15. Padding oracle.** If a server reacts differently to bad padding in an AES-CBC cookie, an attacker can decrypt or forge the cookie without the key.
- Fix: authenticated encryption (AES-GCM or a sealed-cookie library), or an opaque random session ID with data on the server. One generic error for any bad cookie.
- Test: flip one byte; the cookie is rejected the same way every time.

**20. Unicode username clone.** In 2013, someone could register `ᴮᴵᴳᴮᴵᴿᴰ`, reset its password, and take over `bigbird` on Spotify because the name was normalized differently in two places.
- Fix: normalize once (NFKC, then lowercase), store that value, and put the unique constraint on it. Reject names that change when normalized again. For handles, allow only `a-z 0-9 _ -`. Tie resets to the user ID, never to a name looked up again.
- Test: registering a lookalike of an existing name fails.

## Proxies, caches, and limits

**9. Request smuggling.** The proxy and the server disagree on where a request ends, so a hidden second request slips past the proxy's rules.
- Applies: you run your own proxy in front of your own server.
- Fix: patch both, use HTTP/2 through to the origin, and reject requests with both `Content-Length` and `Transfer-Encoding`. Repeat authorization in the app; never rely on the proxy alone.

**10. Cache poisoning.** A header the cache ignores, such as `X-Forwarded-Host`, changes the page. The attacker's version is cached and served to everyone.
- Look for: page content, redirects, or reset links built from request headers.
- Fix: use a configured site URL. Send `Cache-Control: private, no-store` on anything personal. Add any header that affects output to the cache key.
- Test: send a fake `X-Forwarded-Host` to a local copy; it must not appear in the response.

**11. Rate-limit spoof.** The limiter trusts `X-Forwarded-For`, and the attacker sends a new fake value each time.
- Fix: use the client IP your host sets, or trust only the exact number of proxies you run. Limit by account too.
- Test: rotate the header; the limit still triggers.

## Data and code execution

**12. Reading past RLS with a view.** Postgres views run with their creator's rights by default, so a view over a protected table can hand every row to anyone.
- Fix: `create view ... with (security_invoker = true)` on Postgres 15 or newer. Materialized views have no RLS, so keep them out of the exposed schema. Diff tools can drop the setting, so check migrations. Review `security definer` functions the same way.
- Test: as the anonymous role and as user B, select from every view and table. Only permitted rows return.

**16. Prototype pollution.** Merging JSON with a `__proto__` key changes every object in the app, which can lead to code execution.
- Look for: deep merge or set-by-path on request bodies or query strings.
- Fix: validate against a strict schema first, use `Object.create(null)` or `Map`, and update merge libraries.
- Test: send `{"__proto__":{"polluted":true}}`; `({}).polluted` stays undefined.

**17. Template injection.** User text becomes part of a server template and runs as code.
- Look for: `render_template_string`, `ejs.render`, or `Handlebars.compile` on a string that includes input.
- Fix: templates are fixed files and user text is only ever a variable. For user-written templates, use a logic-less engine.
- Test: submit `{{7*7}}` and `<%= 7*7 %>`; the output never shows 49.

**18. XXE.** An XML file asks the parser to include `/etc/passwd` or call an internal address. SVG, DOCX, and XLSX uploads contain XML too.
- Fix: turn off DTDs and external entities (Python: `defusedxml`). Accept JSON where you can.

**19. WebSocket hijack.** Browsers send cookies when opening a WebSocket from any site, so a malicious page can act as the logged-in user.
- Fix: check `Origin` against an exact allowlist at connection, require a short-lived token, use `SameSite` cookies, and authorize each message.
- Test: connect with `Origin: https://evil.example`; it is refused.

## Sources

- Okta advisory: https://trust.okta.com/security-advisories/okta-ad-ldap-delegated-authentication-username/
- ruby-saml: https://github.blog/security/sign-in-as-anyone-bypassing-saml-sso-authentication-with-parser-differentials/
- Spotify usernames: https://engineering.atspotify.com/2013/6/creative-usernames
- Supabase view check: https://supabase.github.io/splinter/0010_security_definer_view
- Prevention guides for the rest: https://cheatsheetseries.owasp.org
