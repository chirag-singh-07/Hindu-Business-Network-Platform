import type { Metadata } from "next"
import { SiteChrome } from "@/components/site/site-chrome"
import { ToastProvider } from "@/components/ui/toast-provider"
import { MemberThemeProvider } from "@/components/site/theme-control"
import "./globals.css"

export const metadata: Metadata = {
  title: "Member Network | Hindu Business Network",
  description: "Your workspace for building meaningful business connections.",
  icons: { icon: "/hbn-logo.jpg" },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="antialiased scroll-smooth" suppressHydrationWarning>
      <body><MemberThemeProvider><ToastProvider><SiteChrome>{children}</SiteChrome></ToastProvider></MemberThemeProvider></body>
    </html>
  )
}
