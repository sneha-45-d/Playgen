import { auth } from "@clerk/nextjs/server"
import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import {
  APICallError,
  convertToModelMessages,
  safeValidateUIMessages,
  streamText,
} from "ai"

const maxMessages = 50
const modelId = process.env.OLLAMA_MODEL ?? "qwen3:4b"
const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
})

function getStreamErrorMessage(error: unknown) {
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 404) {
      return `Ollama does not have the "${modelId}" model yet. Run "ollama pull ${modelId}" and try again.`
    }

    if (error.statusCode === 401 || error.statusCode === 403) {
      return "The Ollama server refused the request. Check that OLLAMA_BASE_URL points to a local Ollama server."
    }
  }

  return "Could not reach Ollama. Start Ollama and check OLLAMA_BASE_URL."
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

  const result = streamText({
    model: ollama(modelId),
    system:
      "You are Playgen, a concise assistant that helps users design and refine video game ideas. Ask a clarifying question when it would help.",
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 700,
  })

  return result.toUIMessageStreamResponse({
    onError: getStreamErrorMessage,
  })
}
