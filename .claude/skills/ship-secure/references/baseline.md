# Baseline: the everyday holes

The reel's list leaves these out, and they are the likelier way into a small app.

## Access control
- Changing `/orders/123` to `/orders/124` must not show someone else's order. Put the owner in the query: `where id = $1 and user_id = $2`.
- Admin routes check the role on the server, in each handler. Framework middleware alone isn't enough.
- Next.js server actions and API routes are public endpoints even if no page links to them.
- Test as: nobody, a normal user, a different user, an admin.

## Data
- Supabase and Firebase: turn on RLS or rules for every exposed table before the first insert. With RLS off, the public key reads everything.
- Write separate policies for select, insert, update, and delete. Updates need `with check`, so a row can't be reassigned. `using (true)` means everyone.
- The `service_role` key skips every rule. Server only.
- Don't let users edit columns such as `role`, `plan`, or `credits`. Don't base permissions on `user_metadata`, which users can change themselves.
- Storage buckets are private by default; share files through short-lived signed links.
- Backups exist, and one has been restored as a test.

## Sessions and forms
- Cookies: `HttpOnly; Secure; SameSite=Lax`. Don't keep session tokens in `localStorage`, where any injected script can read them.
- New session ID at login. Logout ends the session on the server. A password change ends the others.
- State-changing requests use POST and check `Origin` or a CSRF token.
- Public forms: server validation, length caps, rate limit, a honeypot or Turnstile, and no user text in email headers.
- CORS lists exact origins. Never echo back whatever origin asked while allowing credentials.
- If there is 2FA, login must require it before issuing a session, and the code check must belong to that pending login, not to any user ID sent in.
- Chat, live updates, and notifications go only to people allowed to see them. Sending to every connected client is a leak.
- Redirect targets (`?next=`) must be paths on your own site.

## Uploads and outbound requests
- Uploads: cap size, check the real file type, generate the filename, store outside the web root or in a bucket, and serve from a separate domain or as a download. SVG and HTML can run scripts.
- If a user supplies a URL your server fetches: https only, allowlist hosts where possible, block private and metadata addresses (`169.254.169.254`, `localhost`, `10.x`) after DNS lookup, and re-check on redirect.

## Webhooks and money
- Verify the signature on the raw body before parsing, and reject old timestamps.
- Record event IDs so a repeated event does nothing.
- Look up prices, discounts, and plan on the server. Never trust an amount from the browser.
- Unlock paid features from the webhook, not the success page.
- Make balance and coupon changes atomic, so two requests at once can't both win.

## AI features
- Call the model from the server. Require login or a strict limit, cap input and output length, and set a spending limit with the provider.
- Treat everything the model reads (pages, emails, files, user text) as untrusted, and treat its output the same way: escape it, and never run it.
- Tools run with the current user's permissions, checked in code. A system prompt is not access control.
- Sending, paying, deleting, and publishing need human confirmation.
- No secrets in prompts. Assume users can extract the system prompt.

## Hosting and headers
Send these from the host (`next.config`, `vercel.json`, `_headers`, or the server):

```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

- Add only the outside hosts the site uses. Try the policy as `Content-Security-Policy-Report-Only` first on a live site. Confirm every subdomain has HTTPS before `includeSubDomains`.
- GitHub Pages can't send custom headers. Put the policy in a `<meta http-equiv="Content-Security-Policy">` tag, which ignores `frame-ancestors`. A real login or customer data belongs on a host that can set headers.
- Every GitHub Pages project under one username shares an origin, so they share `localStorage`, IndexedDB, and service worker access. Don't put anything sensitive beside an experiment.
- No public source maps, `.env`, `.git`, debug pages, or test logins in production.
- Remove DNS records that point at services you've dropped, or someone else can claim them.

## Accounts and supply chain
- 2FA, ideally passkeys, on GitHub, the domain registrar, hosting, database, email, and payments. One stolen login there beats all the code above.
- Commit the lockfile and install with `npm ci`. Check that a package exists and is the real one before adding it, because AI tools sometimes invent names that attackers then register.
- Keep the dev server on localhost.
- GitHub Actions: least `permissions`, third-party actions pinned to a commit SHA, and no `pull_request_target` that checks out outside code.
- Turn on GitHub secret scanning, push protection, and Dependabot.

## If it has already happened
1. Rotate the exposed key or password first.
2. End all sessions.
3. Save logs before changing anything else.
4. Close the hole, then check what was accessed.
5. If personal data was involved, notification laws may apply. Tell the user to call a lawyer promptly.
