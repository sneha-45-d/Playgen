import { auth } from "@clerk/nextjs/server"
import { createGoogle } from "@ai-sdk/google"
import {
  APICallError,
  convertToModelMessages,
  safeValidateUIMessages,
  streamText,
} from "ai"

const maxMessages = 50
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
  const { isAuthenticated } = await auth()
  if (!isAuthenticated) {
    return Response.json({ error: "Unauthorized." }, { status: 401 })
  }

  await auth.protect()

  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    )
  }

  if (!isRecord(body) || !Array.isArray(body.messages)) {
    return Response.json(
      { error: "Request body must include a messages array." },
      { status: 400 }
    )
  }

  const inputMessages: unknown[] = body.messages
  if (inputMessages.length === 0 || inputMessages.length > maxMessages) {
    return Response.json(
      { error: "Messages must contain 1 to 50 items." },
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
  })
}
