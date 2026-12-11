import Image from "next/image"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ChatComposer } from "@/components/chat-composer"

export default function Page() {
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
        <EmptyContent>
          <ChatComposer />
        </EmptyContent>
      </Empty>
    </main>
  )
}
