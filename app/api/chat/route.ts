import { auth } from "@clerk/nextjs/server"
import { createGoogle } from "@ai-sdk/google"
import { and, eq } from "drizzle-orm"
import {
  APICallError,
  convertToModelMessages,
  safeValidateUIMessages,
  streamText,
} from "ai"

import { db } from "@/lib/db"
import { games } from "@/lib/db/schema"

const apiKey =
  process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? process.env.GEMINI_API_KEY
const modelId = process.env.GOOGLE_GENERATIVE_AI_MODEL ?? "gemini-3.6-flash"
const google = createGoogle({ apiKey })

function getStreamErrorMessage(error: unknown) {
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 401 || error.statusCode === 403) {
      return "Google rejected the Gemini API key. Check the key in .env.local and restart the server."
    }

    if (error.statusCode === 429) {
      return "The Gemini API quota or rate limit was reached. Check your Google AI Studio project."
    }

    if (error.statusCode === 404) {
      return `The Gemini model "${modelId}" was not found or is unavailable to this project.`
    }
  }

  return "The Gemini API could not complete the request. Check your key, model, and network."
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export async function POST(request: Request) {
  const { userId, orgId } = await auth()
  if (!userId) {
    return Response.json({ error: "Unauthorized." }, { status: 401 })
  }

  if (!orgId) {
    return Response.json(
      { error: "Select an organization before chatting." },
      { status: 403 }
    )
  }

  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    )
  }

  if (
    !isRecord(body) ||
    typeof body.gameId !== "string" ||
    !Array.isArray(body.messages)
  ) {
    return Response.json(
      { error: "Request body must include a gameId and messages array." },
      { status: 400 }
    )
  }

  const gameId = body.gameId
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.id, gameId), eq(games.orgId, orgId)))
    .limit(1)

  if (!game) {
    return Response.json({ error: "Game not found." }, { status: 404 })
  }

  const inputMessages: unknown[] = body.messages
  if (inputMessages.length === 0) {
    return Response.json(
      { error: "Messages must contain at least one item." },
      { status: 400 }
    )
  }

  const validation = await safeValidateUIMessages({
    messages: inputMessages,
  })

  if (!validation.success) {
    return Response.json(
      { error: "Messages must be valid AI SDK UI messages." },
      { status: 400 }
    )
  }

  const messages = validation.data
  if (
    messages.some((message) => message.role === "system") ||
    messages[messages.length - 1]?.role !== "user"
  ) {
    return Response.json(
      {
        error:
          "Messages must end with a user message and cannot include system messages.",
      },
      { status: 400 }
    )
  }

  if (!apiKey) {
    return Response.json(
      {
        error:
          "Set GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY in .env.local.",
      },
      { status: 503 }
    )
  }

  const result = streamText({
    model: google(modelId),
    system:
      "You are Playgen, a concise assistant that helps users design and refine video game ideas. Ask a clarifying question when it would help.",
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 700,
  })

  return result.toUIMessageStreamResponse({
    onError: getStreamErrorMessage,
    originalMessages: messages,
    onEnd: async ({ messages: fullThread }) => {
      const persistedThread = fullThread.map((message) => {
        if (
          message.role !== "user" ||
          !isRecord(message.metadata) ||
          message.metadata.autoSend !== true
        ) {
          return message
        }

        const messageWithoutAutoSendMarker = { ...message }
        delete messageWithoutAutoSendMarker.metadata
        return messageWithoutAutoSendMarker
      })
      const [savedGame] = await db
        .update(games)
        .set({ messages: persistedThread })
        .where(and(eq(games.id, gameId), eq(games.orgId, orgId)))
        .returning({ id: games.id })

      if (!savedGame) {
        throw new Error("Game not found in the active organization.")
      }
    },
  })
}
