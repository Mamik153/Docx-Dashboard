import type { Metadata } from "next"
import "@fontsource/outfit/500.css"
import "@fontsource/outfit/600.css"
import "@fontsource/outfit/700.css"
import "@fontsource/source-sans-3/400.css"
import "@fontsource/source-sans-3/500.css"
import "@fontsource/source-sans-3/600.css"
import "@fontsource/source-sans-3/700.css"
import "@fontsource/geist-mono/400.css"
import "@fontsource/geist-mono/500.css"

import { siteConfig } from "@/config/site"
import { AppProviders } from "@/providers/app-providers"
import "./globals.css"

export const metadata: Metadata = {
  title: `${siteConfig.name} — Collaborative Team Documents`,
  description: siteConfig.description,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="antialiased font-sans">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
