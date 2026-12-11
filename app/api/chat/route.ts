import { auth } from "@clerk/nextjs/server"
import { anthropic } from "@ai-sdk/anthropic"
import {
  APICallError,
  convertToModelMessages,
  safeValidateUIMessages,
  streamText,
} from "ai"

const maxMessages = 50

function getStreamErrorMessage(error: unknown) {
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 401 || error.statusCode === 403) {
      return "The AI provider rejected its API key. Check ANTHROPIC_API_KEY and restart the server."
    }

    if (error.statusCode === 429) {
      return "The AI provider is rate-limited or out of credits. Check your Anthropic account."
    }

    if (error.statusCode === 404) {
      return "The configured AI model is unavailable for this API key."
    }
  }

  return "The AI provider could not complete the request. Please try again."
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

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "Anthropic is not configured on the server." },
      { status: 503 }
    )
  }

  const result = streamText({
    model: anthropic("claude-sonnet-4-5"),
    system:
      "You are Playgen, a concise assistant that helps users design and refine video game ideas. Ask a clarifying question when it would help.",
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 700,
  })

  return result.toUIMessageStreamResponse({
    onError: getStreamErrorMessage,
  })
}
