import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, desc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { games } from "@/lib/db/schema"

export async function getGame(id: string) {
  const { userId, orgId } = await auth()

  if (!userId || !orgId) {
    return undefined
  }

  const [game] = await db
    .select({
      id: games.id,
      title: games.title,
      messages: games.messages,
    })
    .from(games)
    .where(and(eq(games.id, id), eq(games.orgId, orgId)))
    .limit(1)

  return game
}

export async function listGames() {
  const { userId, orgId } = await auth()

  if (!userId || !orgId) {
    return []
  }

  return db
    .select({ id: games.id, title: games.title })
    .from(games)
    .where(eq(games.orgId, orgId))
    .orderBy(desc(games.createdAt))
}
