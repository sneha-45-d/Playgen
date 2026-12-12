"use client"

import { useChat } from "@ai-sdk/react"
import type { UIMessage } from "ai"
import {
  useLoadTranscript,
  usePendingMessages,
  useTriggerChatTransport,
} from "@trigger.dev/sdk/chat/react"
import { useCallback, useEffect, useRef, useState } from "react"

import { ChatComposer } from "@/components/chat-composer"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble"
import {
  loadGameTranscript,
  mintGameChatAccessToken,
  startGameChatSession,
} from "@/lib/games/actions"
import type { gameChat } from "@/trigger/game-chat"

type InitialChatSession = {
  publicAccessToken: string
  lastEventId?: string
}

function getChatErrorMessage(error: Error) {
  const safePrefixes = [
    "A game ID is required.",
    "Game not found in the active organization.",
    "Google rejected the Gemini API key.",
    "Select an organization before chatting.",
    "Set GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY",
    "The Gemini API could not complete the request.",
    "The Gemini API quota or rate limit was reached.",
    "The Gemini model",
    "You must be signed in to access this game.",
  ]

  if (safePrefixes.some((prefix) => error.message.startsWith(prefix))) {
    return error.message
  }

  return "Unable to send your message. Check that the Trigger.dev worker is running, then try again."
}

export function ChatThread({
  gameId,
  orgId,
  gameTitle,
  initialSession,
}: {
  gameId: string
  orgId: string
  gameTitle: string
  initialSession?: InitialChatSession
}) {
  const transport = useTriggerChatTransport<typeof gameChat>({
    task: "game-chat",
    accessToken: ({ chatId }) => mintGameChatAccessToken(chatId),
    startSession: ({ chatId }) => startGameChatSession(chatId),
    clientData: { orgId },
    sessions: initialSession ? { [gameId]: initialSession } : undefined,
  })
  const {
    messages: initialMessages,
    isLoading,
    error: transcriptError,
  } = useLoadTranscript<UIMessage>(gameId, loadGameTranscript, { transport })

  if (isLoading) {
    return (
      <main className="flex min-h-svh items-center justify-center">
        <p role="status" className="text-muted-foreground text-sm">
          Loading conversation...
        </p>
      </main>
    )
  }

  if (transcriptError) {
    return (
      <main className="flex min-h-svh items-center justify-center px-6">
        <p role="alert" className="text-destructive text-sm">
          Unable to load this conversation. Refresh and try again.
        </p>
      </main>
    )
  }

  return (
    <LoadedChatThread
      key={gameId}
      gameId={gameId}
      gameTitle={gameTitle}
      initialMessages={initialMessages}
      resume={Boolean(initialSession) && initialMessages.length > 0}
      transport={transport}
    />
  )
}

function LoadedChatThread({
  gameId,
  gameTitle,
  initialMessages,
  resume,
  transport,
}: {
  gameId: string
  gameTitle: string
  initialMessages: UIMessage[]
  resume: boolean
  transport: ReturnType<typeof useTriggerChatTransport<typeof gameChat>>
}) {
  const submittedInitialPrompts = useRef(new Set<string>())
  const { messages, setMessages, sendMessage, stop, status, error } = useChat({
    id: gameId,
    messages: initialMessages,
    transport,
    resume,
  })
  const pending = usePendingMessages({
    transport,
    chatId: gameId,
    status,
    messages,
    setMessages,
    sendMessage,
  })
  const [stopError, setStopError] = useState<string>()

  const stopGeneration = useCallback(() => {
    stop()
    setStopError(undefined)
    void transport.stopGeneration(gameId).catch(() => {
      setStopError(
        "Unable to stop generation on the server. It may still be running."
      )
    })
  }, [gameId, stop, transport])

  const initialPrompt = messages.find(
    (message) =>
      message.role === "user" &&
      typeof message.metadata === "object" &&
      message.metadata !== null &&
      "autoSend" in message.metadata &&
      message.metadata.autoSend === true
  )
  const initialPromptText = initialPrompt?.parts.find(
    (part) => part.type === "text"
  )

  useEffect(() => {
    if (
      !initialPrompt ||
      !initialPromptText ||
      initialPromptText.type !== "text" ||
      submittedInitialPrompts.current.has(initialPrompt.id)
    ) {
      return
    }

    submittedInitialPrompts.current.add(initialPrompt.id)
    void sendMessage({
      text: initialPromptText.text,
      messageId: initialPrompt.id,
    })
  }, [initialPrompt, initialPromptText, sendMessage])

  const isBusy = status === "submitted" || status === "streaming"
  const lastMessage = messages.at(-1)
  const isWaitingForAssistant =
    isBusy &&
    (lastMessage?.role === "user" ||
      (lastMessage?.role === "assistant" &&
        !lastMessage.parts.some(
          (part) => part.type === "text" && part.text.length > 0
        )))

  return (
    <main className="flex min-h-svh flex-col">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-8">
        <p className="text-muted-foreground text-xs">{gameTitle}</p>
        <BubbleGroup aria-label="Conversation" className="w-full gap-6">
          {messages.map((message) => {
            const isAssistant = message.role === "assistant"
            const text = message.parts.reduce(
              (content, part) =>
                part.type === "text" ? content + part.text : content,
              ""
            )

            if (!text) {
              return null
            }

            return (
              <div
                key={message.id}
                className={`flex items-start gap-3 ${isAssistant ? "" : "justify-end"}`}
              >
                {isAssistant && (
                  <Avatar size="sm">
                    <AvatarImage src="/logo.svg" alt="Playgen" />
                  </Avatar>
                )}
                <Bubble
                  align={isAssistant ? "start" : "end"}
                  variant={isAssistant ? "ghost" : "secondary"}
                >
                  <BubbleContent>{text}</BubbleContent>
                </Bubble>
              </div>
            )
          })}
          {pending.pending.map((message) => (
            <div
              key={message.id}
              className="flex items-start justify-end gap-3"
            >
              <Bubble align="end" variant="secondary">
                <BubbleContent>
                  {message.text}
                  <span className="text-muted-foreground mt-1 block text-xs">
                    Queued for the next response
                  </span>
                </BubbleContent>
              </Bubble>
            </div>
          ))}
          {isWaitingForAssistant && (
            <div className="flex items-start gap-3">
              <Avatar size="sm">
                <AvatarImage src="/logo.svg" alt="Playgen" />
              </Avatar>
              <Bubble align="start" variant="ghost">
                <BubbleContent>
                  <span role="status">Thinking...</span>
                </BubbleContent>
              </Bubble>
            </div>
          )}
        </BubbleGroup>
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {getChatErrorMessage(error)}
          </p>
        )}
        {stopError && (
          <p role="alert" className="text-destructive text-sm">
            {stopError}
          </p>
        )}
      </div>
      <footer className="bg-background/95 sticky bottom-0 z-10 border-t px-6 py-4 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl">
          <ChatComposer
            isSubmitting={isBusy}
            canSendWhileSubmitting={status === "streaming"}
            onStopMessage={stopGeneration}
            onSendMessage={(text) => pending.steer(text)}
          />
        </div>
      </footer>
    </main>
  )
}
