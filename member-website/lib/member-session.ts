const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/$/, "")

let accessToken: string | null = null
let accessTokenExpiresAt = 0

export function setMemberAccessToken(token: string, expiresInSeconds = 900) {
  accessToken = token
  accessTokenExpiresAt = Date.now() + Math.max(0, expiresInSeconds - 30) * 1000
}

function getCsrfCookie() {
  const value = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("hbn_csrf="))?.slice("hbn_csrf=".length)
  return value ? decodeURIComponent(value) : null
}

async function refreshMemberAccessToken() {
  const csrfToken = getCsrfCookie()
  if (!csrfToken) throw new Error("Please sign in to your HBN member account before publishing a post.")

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "X-Client-Type": "browser", "X-CSRF-Token": csrfToken },
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || typeof result.accessToken !== "string") {
    accessToken = null
    accessTokenExpiresAt = 0
    throw new Error(response.status === 401 ? "Your member session has expired. Sign in again to publish." : result.message ?? "Could not refresh your member session.")
  }
  setMemberAccessToken(result.accessToken, result.expiresIn)
  return result.accessToken as string
}

async function getMemberAccessToken() {
  if (accessToken && Date.now() < accessTokenExpiresAt) return accessToken
  return refreshMemberAccessToken()
}

export async function createMemberTextPost(content: string, visibility: "public" | "members") {
  const publish = async (token: string) => fetch(`${API_BASE_URL}/posts`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ content, visibility }),
  })

  let token = await getMemberAccessToken()
  let response = await publish(token)
  if (response.status === 401) {
    accessToken = null
    accessTokenExpiresAt = 0
    token = await refreshMemberAccessToken()
    response = await publish(token)
  }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message ?? "Your post could not be published. Please try again.")
  return result
}
