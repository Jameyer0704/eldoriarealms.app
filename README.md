# Eldoria: Living Realms

An original multiplayer AI fantasy RPG built with Next.js, Vercel, and Neon Postgres.

## Built with v0

This repository is linked to a [v0](https://v0.app) project. You can continue developing by visiting the link below -- start new chats to make changes, and v0 will push commits directly to this repo. Every merge to `main` will automatically deploy.

[Continue working on v0 →](https://v0.app/chat/projects/prj_gC37cteEpC9ZX1zbBf0WRQFN2lTH)

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Environment

Required:

```bash
DATABASE_URL="postgres://..."
ANTHROPIC_API_KEY="..."
```

Optional for staged auth rollout:

```bash
NEON_AUTH_URL="..."
NEXT_PUBLIC_NEON_AUTH_URL="..."
```

The app uses tokenized guest links today and includes server helpers for Neon Auth ownership. Once Neon Auth is provisioned for the production branch, wire the provider cookie/user ID into `lib/auth.ts` and require authenticated access for protected routes.

## Database Migrations

Apply migrations in order from `scripts/`. The overhaul migrations are additive:

```bash
npm run db:migrate:foundation
npm run db:migrate:tokens
npm run db:verify:foundation
```

Rollback helper:

```bash
psql "$DATABASE_URL" -f scripts/rollback_005_overhaul_foundation.sql
```

The rollback preserves core game tables and removes only the new audit/output/auth-token scaffolding.

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

End-to-end smoke tests require a running dev server:

```bash
npm run dev
npm run test:e2e
```

## Vercel Release Path

1. Work on a feature branch and deploy a Vercel preview.
2. Apply `005_overhaul_foundation.sql` and `006_backfill_access_tokens.sql` to the target Neon branch before promoting code that writes audit/output rows or requires tokenized player access.
3. Verify lobby, solo game creation, character creation, dice roll continuation, AI action, image loading, and database persistence.
4. Promote the preview to production only after lint, typecheck, unit tests, build, and smoke tests pass.

## Learn More

To learn more, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [v0 Documentation](https://v0.app/docs) - learn about v0 and how to use it.

<a href="https://v0.app/chat/api/kiro/clone/Jameyer0704/v0-dungeons-and-dragons-game" alt="Open in Kiro"><img src="https://pdgvvgmkdvyeydso.public.blob.vercel-storage.com/open%20in%20kiro.svg?sanitize=true" /></a>
