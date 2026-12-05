# Owner Device Monitor

The first CinchPOS owner portal is available at `/owner` after deployment.

## Vercel setup

1. In the `cinchpos-vercel-frontend` Vercel project, add the environment variable `ADMIN_PORTAL_KEY` for Production, Preview, and Development.
2. Use a long, random value from a password manager. Do not commit it or place it in a frontend `VITE_` variable.
3. Redeploy the Vercel project.
4. Open `/owner` and enter the same key. The key stays only in the browser session.

## What the starter records

The desktop heartbeat sends a random installation ID, business ID/name, app version, platform, and server-generated last-seen timestamp. It does not send invoices, customer details, employee records, or product data.

The heartbeat is monitoring-only. A failure never blocks startup, billing, printing, inventory, or offline use.

## Before production licensing

This starter is an observation layer, not a licensing authority. Add authenticated device enrollment, request rate limiting, audit logs, and a signed offline license grant service before using it to restrict customer access.
