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

## Local AI

Chat uses a local Ollama model and does not require an AI provider API key.
Install [Ollama](https://ollama.com/download), then download the default model:

```bash
ollama pull qwen3:4b
```

Keep Ollama running while using Playgen. The default endpoint is
`http://localhost:11434/v1`; override it with `OLLAMA_BASE_URL` if needed.
Set `OLLAMA_MODEL` to use a different model already installed in Ollama.
