# Playgen

## Database

The app uses Drizzle ORM with Neon Postgres. Set `DATABASE_URL` to Neon's pooled
connection string for app queries and `DATABASE_URL_UNPOOLED` to the direct
connection string for Drizzle Kit commands in `.env.local`.

Define tables in `lib/db/schema.ts`, then sync them directly to Neon with:

```bash
npm run db:push
```

Import `db` from `lib/db` only in server-side code.
