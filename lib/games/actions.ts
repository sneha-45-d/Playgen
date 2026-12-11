"use server"

import { auth } from "@clerk/nextjs/server"
import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import type { UIMessage } from "ai"

import { db } from "@/lib/db"
import { games } from "@/lib/db/schema"

export async function createGame(formData: FormData) {
  const { userId, orgId } = await auth()

  if (!userId) {
    throw new Error("You must be signed in to create a game.")
  }

  if (!orgId) {
    throw new Error("Select an organization before creating a game.")
  }

  const title = formData.get("title")

  if (typeof title !== "string" || !title.trim()) {
    throw new Error("Enter a game description before submitting.")
  }

  const prompt = title.trim()
  const initialMessage: UIMessage = {
    id: randomUUID(),
    role: "user",
    parts: [{ type: "text", text: prompt }],
    metadata: { autoSend: true },
  }

  const [game] = await db
    .insert(games)
    .values({
      userId,
      orgId,
      title: prompt,
      messages: [initialMessage],
    })
    .returning({ id: games.id })

  if (!game) {
    throw new Error("Unable to create the game.")
  }

  revalidatePath("/", "layout")
  redirect(`/games/${game.id}`)
}
