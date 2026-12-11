"use client"

import { useAuth } from "@clerk/nextjs"
import { ArrowUpIcon, ChevronDownIcon, GripIcon } from "lucide-react"
import Link from "next/link"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Button } from "@/components/ui/button"
import { createGame } from "@/lib/games/actions"

type ChatComposerProps = {
  onSendMessage?: (message: string) => void
  disabled?: boolean
}

export function ChatComposer({
  onSendMessage,
  disabled = false,
}: ChatComposerProps) {
  const { isLoaded, isSignedIn, orgId } = useAuth()
  const homeComposerDisabled =
    !onSendMessage && (!isLoaded || !isSignedIn || !orgId)

  return (
    <div className="w-full" data-part="chat-composer">
      {!onSendMessage && isLoaded && !isSignedIn && (
        <p role="status" className="text-muted-foreground mb-2 text-sm">
          Sign in to start a game.{" "}
          <Link href="/sign-in" className="text-foreground underline">
            Sign in
          </Link>
        </p>
      )}
      {!onSendMessage && isLoaded && isSignedIn && !orgId && (
        <p role="status" className="text-muted-foreground mb-2 text-sm">
          Select an organization from your account menu to start a game.
        </p>
      )}
      <form
        action={onSendMessage ? undefined : createGame}
        onSubmit={
          onSendMessage
            ? (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const title = new FormData(form).get("title")

                if (typeof title !== "string" || !title.trim()) {
                  return
                }

                onSendMessage(title.trim())
                form.reset()
              }
            : undefined
        }
      >
        <InputGroup data-part="prompt-box">
          <InputGroupTextarea
            name="title"
            placeholder="Describe the game you want to build..."
            required
            rows={1}
            disabled={disabled || homeComposerDisabled}
          />
          <InputGroupAddon align="block-end" data-part="prompt-controls">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="sm" data-part="model-select" />
                }
              >
                <GripIcon />
                <span>Kimi K3</span>
                <ChevronDownIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem>Kimi K3</DropdownMenuItem>
                <DropdownMenuItem>Claude Sonnet 4.5</DropdownMenuItem>
                <DropdownMenuItem>GPT-5</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              type="submit"
              size="icon-lg"
              aria-label="Build game"
              data-part="send-button"
              disabled={disabled || homeComposerDisabled}
            >
              <ArrowUpIcon />
            </Button>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  )
}
