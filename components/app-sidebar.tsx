import Link from "next/link"
import { UserButton } from "@clerk/nextjs"
import { Coins, MessageSquare, SquarePen } from "lucide-react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar"

type AppSidebarProps = {
  games: { id: string; title: string }[]
}

function GameLinks({ games }: AppSidebarProps) {
  if (games.length === 0) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton variant="outline" className="border-dashed">
          <MessageSquare />
          Your games will live here.
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  return games.map((game) => (
    <SidebarMenuItem key={game.id}>
      <SidebarMenuButton render={<Link href={`/games/${game.id}`} />}>
        <MessageSquare />
        <span>{game.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  ))
}

export function AppSidebar({ games }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarTrigger />
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" isActive>
              <SquarePen />
              <span>New game</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarGroup>
          <SidebarGroupLabel className="h-6">Recents</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="group-data-[collapsible=icon]:hidden">
              <GameLinks games={games} />
            </SidebarMenu>
            <SidebarMenu>
              <SidebarMenuItem className="hidden group-data-[collapsible=icon]:block">
                <Popover>
                  <PopoverTrigger
                    render={<SidebarMenuButton aria-label="Recents" />}
                  >
                    <MessageSquare />
                    <span>Recents</span>
                  </PopoverTrigger>
                  <PopoverContent side="right" align="start" sideOffset={8}>
                    <SidebarMenu>
                      <GameLinks games={games} />
                    </SidebarMenu>
                  </PopoverContent>
                </Popover>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton>
              <Coins />
              <span>Credits</span>
              <SidebarMenuBadge>$1.00</SidebarMenuBadge>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <UserButton
              appearance={{ elements: { userButtonBox: "shrink-0" } }}
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
