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
