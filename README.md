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

## Gemini API

Chat uses the Gemini API. Create a key in
[Google AI Studio](https://aistudio.google.com/apikey) and add it to `.env.local`:

```env
GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
```

`GEMINI_API_KEY` is also supported. The default model is `gemini-3.6-flash`;
override it with `GOOGLE_GENERATIVE_AI_MODEL` if needed.
