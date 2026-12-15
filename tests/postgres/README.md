# Embedded campaign checks

From the repository root, install the normal development dependencies with npm ci. Then run these commands.

```sh
npm --prefix tests/postgres ci --ignore-scripts --no-audit --no-fund
npm --prefix tests/postgres test
```

The separate lockfile keeps PostgreSQL WebAssembly out of the application install. The harness opens a new in-memory PGlite instance, creates six fixture tables from the repository’s Drizzle column definitions and foreign keys, and discards them after the run. No database URL, migrations, hosted account, or external narrator is needed.

Run in separate processes with TZ set to UTC, America/New_York and Asia/Kolkata to check the synthetic birthday round trip. PGlite uses a single PostgreSQL connection. The standard run checks queued requests on that connection.

## Distinct PostgreSQL connections on Windows x64

For the optional native suite, use an isolated checkout under a writable scratch folder. From the checkout root install the pinned PostgreSQL 17.12 test binary into a new sibling directory named pg-tools. These instructions assume that sibling path is unused.

```powershell
npm.cmd install --prefix ../pg-tools --no-save --ignore-scripts --no-audit --no-fund @embedded-postgres/windows-x64@17.12.0-beta.19
npm.cmd --prefix tests/postgres run test:multi
```

The multi suite starts an authenticated, disposable cluster bound to 127.0.0.1 on a temporary port. It uses the same six synthetic tables as the default suite. It accepts no external database URL or existing cluster. The temporary cluster is shut down and removed on teardown. The downloaded tools stay available for the next run.

Two one-connection pools represent separate clients for one fixture owner. A third backend holds the selected row until PostgreSQL reports both clients blocked. Tests fail if the backends are shared or the race ran sequentially. This checks real lock contention, pause and resume from the other client, isolation between two adventures, and delayed model results. It does not exercise real sign-in, hosted pooling, deployed migrations or a live narrator.

## Synthetic browser journey

Use a private Windows x64 checkout with Node 24, Chromium installed for Playwright, the pinned local PostgreSQL tools described above and no Next environment files. Start with a fresh local production build made without external services. Run from the repository root.

```powershell
npm.cmd --prefix tests/postgres run test:journey
```

The launcher starts its own loopback database and a child Next process with a restricted environment. Never point it at a running service. The application runs its normal age attestation, Better Auth email/password signup and login, legal acceptance, character creation, prologue, saves and court actions. A fresh browser context signs in again after the first roll. A separate context checks underage rejection. Only synthetic identities are used.

The child handles the narrator stream in memory and declines external fetches. Chromium uses 360px, reduced motion and keyboard and emulated touch. Art requests use the missing-art state. The assertions check the database roll, restored history and exactly two saved narrations after a reply and reload. The disposable tables use Drizzle definitions plus the required unique indexes. This does not test migrations, hosted auth callbacks, mail delivery, payment processing, real models or a deployed build.

To exercise confirmation and password recovery in the same disposable environment, run the following command.

```powershell
npm.cmd --prefix tests/postgres run test:journey -- --mail-check
```

The child process handles outgoing mail in memory for the single synthetic address. The browser opens the confirmation action in a fresh context and checks the change in PostgreSQL. After saving the first roll, another context requests recovery. The test opens the reset action, selects a new password and signs in again to resume the saved roll. Both actions must target the exact loopback origin. The fixture uses no mail service and cannot verify hosted callback registration or delivery.

To exercise hard reloads in the same isolated journey, run the following command after a fresh local build.

```powershell
npm.cmd --prefix tests/postgres run test:journey -- --interrupt
```

The first barrier holds the adventure row until PostgreSQL reports that the die save is blocked. The browser reloads the old observatory scene before the lock is released. The page must recover the saved die without another choice. The second barrier pauses the synthetic narrator after the action is recorded. The browser must keep the submitted draft and prevent resending while it waits, clear the draft only after a matched reply, and show exactly one saved action after the final reload. Use --interrupt-reply to exercise only the second barrier.

Both browser paths continue from the first confirmed turn to the companion letter. The test drafts Ysra’s suggested reply without submitting it, sends it explicitly, checks for a third narration and reloads. It then opens the new postscript by keyboard, drafts the Linet lead and verifies that another visit to the journal leaves that draft intact. No second message is sent by opening a letter or drafting a response. The launcher reports success only after teardown finishes.
