import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Member Network | Hindu Business Network",
  description: "Your workspace for building meaningful business connections.",
  icons: { icon: "/hbn-logo.jpg" },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  )
}
