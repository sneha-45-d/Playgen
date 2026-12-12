import { randomUUID } from "node:crypto"
import type { UIMessage } from "ai"
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core"

export type GameChatState = {
  sessionStarted?: boolean
  transcript?: {
    state: unknown | null
    cursors?: {
      lastOutEventId?: string
      lastInEventId?: string
    }
    nonFinalIds?: string[]
  }
}

export const games = pgTable(
  "games",
  {
    id: text("id")
      .$defaultFn(() => randomUUID())
      .primaryKey(),
    userId: text("user_id").notNull(),
    orgId: text("org_id").notNull(),
    title: text("title").notNull(),
    messages: jsonb("messages").$type<UIMessage[]>().notNull().default([]),
    chatState: jsonb("chat_state").$type<GameChatState>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("games_user_created_at_idx").on(table.userId, table.createdAt),
    index("games_org_created_at_idx").on(table.orgId, table.createdAt),
  ]
)

export const schema = { games }
