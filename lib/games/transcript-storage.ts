import { and, eq, sql } from "drizzle-orm"
import type {
  TranscriptLoadOptions,
  TranscriptLoadResult,
  TranscriptScope,
  TranscriptStorage,
} from "@trigger.dev/sdk/ai"
import type { UIMessage } from "ai"

import { db } from "@/lib/db"
import { games } from "@/lib/db/schema"

export type GameChatClientData = {
  orgId: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function removeAutoSendMarker(message: UIMessage): UIMessage {
  if (
    message.role !== "user" ||
    !isRecord(message.metadata) ||
    message.metadata.autoSend !== true
  ) {
    return message
  }

  const messageWithoutMetadata = { ...message }
  delete messageWithoutMetadata.metadata
  return messageWithoutMetadata
}

export const gameTranscriptStorage: TranscriptStorage<GameChatClientData> = {
  async load<TUIMessage extends UIMessage = UIMessage>(
    scope: TranscriptScope<GameChatClientData>,
    options?: TranscriptLoadOptions
  ): Promise<TranscriptLoadResult<TUIMessage>> {
    const { chatId, clientData } = scope
    const [game] = await db
      .select({
        messages: games.messages,
        chatState: games.chatState,
      })
      .from(games)
      .where(and(eq(games.id, chatId), eq(games.orgId, clientData.orgId)))
      .limit(1)

    if (!game) {
      throw new Error("Game not found in the active organization.")
    }

    const messages = game.messages
    const transcript = game.chatState?.transcript
    const beforeIndex = options?.before
      ? messages.findIndex((message) => message.id === options.before)
      : messages.length

    if (beforeIndex < 0) {
      return {
        messages: [],
        state: transcript?.state ?? null,
        cursors: transcript?.cursors,
        nonFinalIds: [],
      }
    }

    const startIndex =
      options?.limit && options.limit > 0
        ? Math.max(0, beforeIndex - options.limit)
        : 0
    const page = messages.slice(startIndex, beforeIndex)

    return {
      messages: page as TUIMessage[],
      state: transcript?.state ?? null,
      cursors: transcript?.cursors,
      nonFinalIds: transcript?.nonFinalIds?.filter((id) =>
        page.some((message) => message.id === id)
      ),
      nextCursor: startIndex > 0 ? page[0]?.id : undefined,
    }
  },

  async save({ chatId, clientData }, changeset) {
    const entries = changeset.transcript.entries
    const messages = entries.map(({ message }) => removeAutoSendMarker(message))
    const transcript = {
      state: changeset.transcript.state ?? null,
      cursors: changeset.cursors,
      nonFinalIds: entries
        .filter((entry) => !entry.final)
        .map((entry) => entry.id),
    }

    const [savedGame] = await db
      .update(games)
      .set({
        messages,
        chatState: sql`jsonb_set(
          COALESCE(${games.chatState}, '{}'::jsonb),
          '{transcript}',
          ${JSON.stringify(transcript)}::jsonb,
          true
        )`,
      })
      .where(and(eq(games.id, chatId), eq(games.orgId, clientData.orgId)))
      .returning({ id: games.id })

    if (!savedGame) {
      throw new Error("Game not found in the active organization.")
    }
  },
}
