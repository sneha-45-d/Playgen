"use server"

import { auth } from "@clerk/nextjs/server"
import { auth as triggerAuth } from "@trigger.dev/sdk"
import { chat } from "@trigger.dev/sdk/ai"
import { randomUUID } from "node:crypto"
import { and, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import type { UIMessage } from "ai"

import { db } from "@/lib/db"
import { games } from "@/lib/db/schema"
import { gameTranscriptStorage } from "@/lib/games/transcript-storage"
import type { gameChat } from "@/trigger/game-chat"

const startTriggerChatSession =
  chat.createStartSessionAction<typeof gameChat>("game-chat")
const loadTriggerTranscript = chat.createLoadTranscriptAction(
  gameTranscriptStorage
)

async function requireGameAccess(chatId: string) {
  if (!chatId.trim()) {
    throw new Error("A game ID is required.")
  }

  const { userId, orgId } = await auth()

  if (!userId) {
    throw new Error("You must be signed in to access this game.")
  }

  if (!orgId) {
    throw new Error("Select an organization before chatting.")
  }

  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.id, chatId), eq(games.orgId, orgId)))
    .limit(1)

  if (!game) {
    throw new Error("Game not found in the active organization.")
  }

  return { orgId }
}

export async function startGameChatSession(chatId: string) {
  const clientData = await requireGameAccess(chatId)
  const session = await startTriggerChatSession({ chatId, clientData })
  const [updatedGame] = await db
    .update(games)
    .set({
      chatState: sql`jsonb_set(
        COALESCE(${games.chatState}, '{}'::jsonb),
        '{sessionStarted}',
        'true'::jsonb,
        true
      )`,
    })
    .where(and(eq(games.id, chatId), eq(games.orgId, clientData.orgId)))
    .returning({ id: games.id })

  if (!updatedGame) {
    throw new Error("Game not found in the active organization.")
  }

  return session
}

export async function mintGameChatAccessToken(chatId: string) {
  await requireGameAccess(chatId)

  return triggerAuth.createPublicToken({
    scopes: {
      read: { sessions: chatId },
      write: { sessions: chatId },
    },
    expirationTime: "1h",
  })
}

export async function loadGameTranscript({
  chatId,
  limit,
  before,
}: {
  chatId: string
  limit?: number
  before?: string
}) {
  const clientData = await requireGameAccess(chatId)

  return loadTriggerTranscript({
    chatId,
    clientData,
    limit,
    before,
  })
}

export async function createGame(formData: FormData) {
  const { userId, orgId } = await auth()

  if (!userId) {
    throw new Error("You must be signed in to create a game.")
  }

  if (!orgId) {
    throw new Error("Select an organization before creating a game.")
  }

  const title = formData.get("title")

  if (typeof title !== "string" || !title.trim()) {
    throw new Error("Enter a game description before submitting.")
  }

  const prompt = title.trim()
  const initialMessage: UIMessage = {
    id: randomUUID(),
    role: "user",
    parts: [{ type: "text", text: prompt }],
    metadata: { autoSend: true },
  }

  const [game] = await db
    .insert(games)
    .values({
      userId,
      orgId,
      title: prompt,
      messages: [initialMessage],
    })
    .returning({ id: games.id })

  if (!game) {
    throw new Error("Unable to create the game.")
  }

  revalidatePath("/", "layout")
  redirect(`/games/${game.id}`)
}
