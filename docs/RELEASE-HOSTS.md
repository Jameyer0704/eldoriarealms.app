# Callback hosts before deployment protection changes

Snapshot taken on 2026-12-15. Keep project-wide protection changes and release on hold. This inventory distinguishes project domain metadata from repository defaults. Neither establishes the active registration at a provider.

## Project domain metadata

| Host | Finding |
| --- | --- |
| `eldoriarealms.app` | Verified production apex. Use this as the comparison point for production callback hosts. |
| `www.eldoriarealms.app` | Verified. Redirects to the apex with HTTP 308. Record any reliance on this redirect separately. |
| `v0-dungeons-and-dragons-game-silk.vercel.app` | Verified generated alias in the production domain list. This is a stable project alias. Its presence does not establish the behavior of a branch or individual deployment URL. Check policy scope before relying on access. |
| `eldoria.app` | Absent from this project's domain inventory. Treat the fallback as potentially stale. Ownership and routing are unconfirmed. |

## Repository evidence

| Surface | How the host is selected | Still needed |
| --- | --- | --- |
| Google and Apple sign-in | The former runbook named the generated alias for both. Better Auth uses `BETTER_AUTH_URL`. Trusted origin entries in `lib/auth-providers.ts` also allow generated hosts. | Confirm the effective base hostname and each enabled provider's registered host independently. An allowed origin does not prove registration. |
| Address confirmation and password reset | `lib/auth-server.ts` uses action links supplied by Better Auth. | Confirm the production action host and any configured tracking or redirect host through hostname-only metadata. |
| Lifecycle email and billing consent | `lib/email.ts` and the no-request billing consent branch in `lib/auth-server.ts` fall back to `eldoria.app`. | Confirm the effective public host. These defaults do not establish where confirmation or reset links go. |
| Payment return and cancel | Routes under `app/api/billing` use the configured origin, the request origin or a browser-provided return destination depending on the flow. Portal configuration tooling can default to localhost. | Confirm production return, cancel and portal hosts. Flag any generated or localhost destination. |
| Stripe webhook | `scripts/create-stripe-webhook.mjs` defaults to the generated production alias and permits a configured override. | Confirm the registered endpoint hostname. The script default alone cannot establish the provider destination. |

## Release gate

1. Obtain **hostnames only** from approved provider or deployment metadata. Exclude credentials, user messages, query strings, link contents and customer records. The available metadata did not confirm active provider registrations or effective environment hosts.
2. Compare every hostname with the proposed protection scope, including any branch, deployment or generated host. An access challenge on a required public callback could prevent sign-in, recovery or webhook delivery. The effect on the production alias remains unconfirmed.
3. Verify the affected flows in an approved isolated environment with a synthetic mailbox, isolated data and test-mode payments. No protected staging host, isolated hosted data branch or test mailbox was established during this review. The local test in [the fixture guide](../tests/postgres/README.md) covers application behavior only.
4. Require CI for the exact candidate, the last known good deployment for rollback, and a post-release smoke plan before promotion. Do not change protection or provider configuration to perform this inventory.

The legacy admin seeder has been retired. There is no replacement provisioning command or default target. The maintenance regression checks inspect configuration only.
