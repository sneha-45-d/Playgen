import "server-only"

import { auth } from "@clerk/nextjs/server"
import { auth as triggerAuth } from "@trigger.dev/sdk"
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
      orgId: games.orgId,
      title: games.title,
      chatState: games.chatState,
    })
    .from(games)
    .where(and(eq(games.id, id), eq(games.orgId, orgId)))
    .limit(1)

  if (!game) {
    return undefined
  }

  const initialSession = game.chatState?.sessionStarted
    ? {
        publicAccessToken: await triggerAuth.createPublicToken({
          scopes: {
            read: { sessions: game.id },
            write: { sessions: game.id },
          },
          expirationTime: "1h",
        }),
        lastEventId: game.chatState.transcript?.cursors?.lastOutEventId,
      }
    : undefined

  return {
    id: game.id,
    orgId: game.orgId,
    title: game.title,
    initialSession,
  }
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
