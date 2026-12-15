# Embedded campaign checks

From the repository root, install the normal development dependencies with npm ci. Then run these commands.

```sh
npm --prefix tests/postgres ci --ignore-scripts --no-audit --no-fund
npm --prefix tests/postgres test
```

The separate lockfile keeps PostgreSQL WebAssembly out of the application install. The harness opens a new in-memory PGlite instance, creates five fixture tables from the repository’s Drizzle column definitions and foreign keys, and discards them after the run. No database URL, migrations, hosted account, or external narrator is needed.

Run in separate processes with TZ set to UTC, America/New_York and Asia/Kolkata to check the synthetic birthday round trip. PGlite uses a single PostgreSQL connection. Queued requests check the application’s revision guard, while contention across distinct connections, hosted driver behavior and migration compatibility still need an isolated staging database.
