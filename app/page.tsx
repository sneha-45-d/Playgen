import { UserButton } from "@clerk/nextjs"
import { auth } from "@clerk/nextjs/server"
import Image from "next/image"
import { OrganizationSwitcher } from  "@clerk/nextjs"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default async function Page() {
  await auth.protect()

  return (
    <main data-page="playgen">
      <Empty data-part="playgen-content">
        <EmptyHeader>
          <EmptyMedia data-part="brand">
            <Image src="/logo.svg" alt="" width={28} height={28} priority />
          </EmptyMedia>
          <EmptyTitle>What should we build today?</EmptyTitle>
          <EmptyDescription>
            Build your own racers, shooters, puzzles, and whole worlds using
            your own words. If you can describe it, you can play it.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
      <UserButton />
      <OrganizationSwitcher />
    </main>
  )
}
