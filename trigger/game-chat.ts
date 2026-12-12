import { createGoogle } from "@ai-sdk/google"
import { APICallError } from "ai"
import { chat } from "@trigger.dev/sdk/ai"
import { z } from "zod"

import { gameTranscriptStorage } from "@/lib/games/transcript-storage"

const apiKey =
  process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? process.env.GEMINI_API_KEY
const modelId = process.env.GOOGLE_GENERATIVE_AI_MODEL ?? "gemini-3.6-flash"
const google = createGoogle({ apiKey })

function getStreamErrorMessage(error: unknown) {
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 401 || error.statusCode === 403) {
      return "Google rejected the Gemini API key. Check the key in .env.local and restart the Trigger worker."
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

export const gameChat = chat.agent({
  id: "game-chat",
  clientDataSchema: z.object({
    orgId: z.string().min(1),
  }),
  storage: gameTranscriptStorage,
  system:
    "You are Playgen, a concise assistant that helps users design and refine video game ideas. Ask a clarifying question when it would help.",
  uiMessageStreamOptions: {
    onError: getStreamErrorMessage,
  },
  run: async ({ messages, signal, streamText }) => {
    if (!apiKey) {
      throw new Error(
        "Set GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY in .env.local."
      )
    }

    return streamText({
      model: google(modelId),
      messages,
      abortSignal: signal,
      maxOutputTokens: 700,
    })
  },
})
