"use client"

import { UserButton, useAuth } from "@clerk/nextjs"
import Link from "next/link"
import { Coins, MessageSquare, SquarePen } from "lucide-react"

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

export function AppSidebar({ games }: AppSidebarProps) {
  const { isLoaded, isSignedIn } = useAuth()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarTrigger />
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link href="/" />} isActive>
              <SquarePen />
              <span>New game</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarGroup>
          <SidebarGroupLabel>Recents</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {games.map((game) => (
                <SidebarMenuItem key={game.id}>
                  <SidebarMenuButton
                    tooltip={game.title}
                    render={
                      <Link href={`/games/${game.id}`} title={game.title} />
                    }
                  >
                    <MessageSquare />
                    <span>{game.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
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
            {!isLoaded ? (
              <SidebarMenuButton disabled>Loading account</SidebarMenuButton>
            ) : isSignedIn ? (
              <UserButton />
            ) : (
              <SidebarMenuButton render={<Link href="/sign-in" />}>
                Sign in
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
