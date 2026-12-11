"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"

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

  await db.insert(games).values({
    userId,
    orgId,
    title: title.trim(),
  })

  revalidatePath("/", "layout")
}
