import { ChatThread } from "@/components/chat-thread"
import { getGame } from "@/lib/games/queries"
import { notFound } from "next/navigation"

export default async function GamePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const game = await getGame(id)

  if (!game) {
    notFound()
  }

  return (
    <ChatThread
      gameId={game.id}
      gameTitle={game.title}
      initialMessages={game.messages}
    />
  )
}
