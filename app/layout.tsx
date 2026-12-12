import { ClerkProvider } from "@clerk/nextjs"
import { shadcn } from "@clerk/ui/themes"
import { Fraunces, Geist, Geist_Mono } from "next/font/google"
import Script from "next/script"
import type { Metadata } from "next"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" })

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-logo" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})
export const metadata: Metadata = {
  title: {
    default: "Playgen",
    template: "%s · Playgen",
  },
  description:
    "Describe a game and watch it come to life. PlayGen is an agentic Three.js game builder that plans the scene, writes the code, and streams playable worlds from plain English.",
  icons: {
    icon: "/icon.svg",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fraunces.variable,
        fontMono.variable,
        "font-sans",
        geist.variable
      )}
    >
      <body>
        <Script id="theme-init" strategy="beforeInteractive">
          {`(() => {
            const root = document.documentElement;
            let theme = "system";
            try {
              theme = localStorage.getItem("theme") || "system";
            } catch {}
            const resolvedTheme =
              theme === "system"
                ? window.matchMedia("(prefers-color-scheme: dark)").matches
                  ? "dark"
                  : "light"
                : theme;
            root.classList.remove("light", "dark");
            root.classList.add(resolvedTheme);
            if (resolvedTheme === "light" || resolvedTheme === "dark") {
              root.style.colorScheme = resolvedTheme;
            }
          })();`}
        </Script>
        <ClerkProvider appearance={{ theme: shadcn }}>
          <ThemeProvider>{children}</ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  )
}
