import type { Metadata } from "next"
import { SiteFooter } from "@/components/site/legal-document"
import { SiteHeader } from "@/components/site/site-header"
import "./globals.css"

export const metadata: Metadata = {
  title: "Member Network | Hindu Business Network",
  description: "Your workspace for building meaningful business connections.",
  icons: { icon: "/hbn-logo.jpg" },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="antialiased scroll-smooth">
      <body><SiteHeader />{children}<SiteFooter /></body>
    </html>
  )
}
