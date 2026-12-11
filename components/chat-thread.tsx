"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type UIMessage } from "ai"
import { useEffect, useMemo, useRef } from "react"

import { ChatComposer } from "@/components/chat-composer"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble"

function getErrorMessage(error: Error) {
  try {
    const response = JSON.parse(error.message)

    if (
      typeof response === "object" &&
      response !== null &&
      "error" in response &&
      typeof response.error === "string"
    ) {
      return response.error
    }
  } catch {
    return error.message
  }

  return error.message
}

export function ChatThread({
  gameId,
  gameTitle,
  initialMessages,
}: {
  gameId: string
  gameTitle: string
  initialMessages: UIMessage[]
}) {
  const submittedInitialPrompts = useRef(new Set<string>())
  const transport = useMemo(
    () => new DefaultChatTransport({ body: { gameId } }),
    [gameId]
  )
  const { messages, sendMessage, status, error } = useChat({
    id: gameId,
    messages: initialMessages,
    transport,
  })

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
            {getErrorMessage(error)}
          </p>
        )}
      </div>
      <footer className="bg-background/95 sticky bottom-0 z-10 border-t px-6 py-4 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl">
          <ChatComposer
            disabled={isBusy}
            onSendMessage={(text) => {
              void sendMessage({ text })
            }}
          />
        </div>
      </footer>
    </main>
  )
}
