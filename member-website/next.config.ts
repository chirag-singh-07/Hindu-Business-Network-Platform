import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === "development" ? ".next-preview" : ".next",
}

export default nextConfig
