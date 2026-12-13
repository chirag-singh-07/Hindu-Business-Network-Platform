export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1"
).replace(/\/$/, "")

export const CLIENT_HEADERS = {
  "Content-Type": "application/json",
  "X-Client-Type": "browser",
} as const

export const CSRF_STORAGE_KEY = "hbn-admin-csrf"

export type AdminUser = {
  id: string
  email: string
  role: "admin" | "super_admin"
}

export type AuthResponse = {
  accessToken: string
  tokenType?: string
  expiresIn?: number
  user?: AdminUser
}

export type AdminReports = {
  messaging: {
    daily: { date: string; sent: number; delivered: number; read: number }[]
  }
  reviews: { daily: { date: string; ratings: number[] }[] }
  "ad-drafts": {
    total: number
    daily: { date: string; created: number; edited: number }[]
  }
}

export type AdminOverview = {
  messaging: AdminReports["messaging"]
  reviews: AdminReports["reviews"]
  adDrafts: AdminReports["ad-drafts"]
  memberships: {
    premium: number
    chat: number
    filters: number
    contacts: number
  }
  engagement: {
    daily: {
      date: string
      posts: number
      membersOnly: number
      comments: number
      likes: number
    }[]
  }
  generatedAt: string
  memberStats: {
    total: number
    active: number
    pendingVerification: number
    suspended: number
  }
  businessStats: { total: number; verified: number; pending: number }
  memberRegistrations: Array<{ date: string; count: number }>
}

export type AdminMember = {
  id: string
  displayName: string
  maskedEmail: string
  status: "active" | "pending_verification" | "suspended"
  joinedAt: string
  hasBusinessProfile: boolean
}

export type AdminMemberPage = {
  items: AdminMember[]
  total: number
  limit: number
  hasMore: boolean
  nextCursor: string | null
}

export async function getApiMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => ({}))) as {
    message?: string | string[]
  }
  if (Array.isArray(body.message)) return body.message.join(" ")
  if (body.message) return body.message
  return response.ok
    ? "Request completed."
    : "We could not complete that request. Try again."
}

export function getStoredCsrfToken(): string {
  if (typeof window === "undefined") return ""
  return window.sessionStorage.getItem(CSRF_STORAGE_KEY) ?? ""
}

export function setStoredCsrfToken(token: string): void {
  if (typeof window === "undefined") return
  if (token) {
    window.sessionStorage.setItem(CSRF_STORAGE_KEY, token)
  } else {
    window.sessionStorage.removeItem(CSRF_STORAGE_KEY)
  }
}

export async function fetchAdminCsrf(signal?: AbortSignal): Promise<string> {
  const response = await fetch(`${API_BASE}/auth/admin/csrf`, {
    headers: { "X-Client-Type": "browser" },
    credentials: "include",
    signal,
  })
  if (!response.ok) {
    throw new Error(await getApiMessage(response))
  }
  const data = (await response.json()) as { csrfToken: string }
  setStoredCsrfToken(data.csrfToken)
  return data.csrfToken
}

export async function fetchAdminProfile(
  accessToken: string,
  signal?: AbortSignal
): Promise<AdminUser> {
  const response = await fetch(`${API_BASE}/auth/admin/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Client-Type": "browser",
    },
    credentials: "include",
    signal,
  })
  if (!response.ok) {
    throw new Error(await getApiMessage(response))
  }
  return (await response.json()) as AdminUser
}

export async function fetchAdminOverview(
  accessToken: string,
  days = 30,
  signal?: AbortSignal
): Promise<AdminOverview> {
  const response = await fetch(`${API_BASE}/admin/overview?days=${days}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Client-Type": "browser",
    },
    credentials: "include",
    signal,
  })
  if (!response.ok) throw new Error(await getApiMessage(response))
  return (await response.json()) as AdminOverview
}

export async function fetchAdminMembers(
  accessToken: string,
  options: {
    search?: string
    status?: string
    cursor?: string
    limit?: number
  },
  signal?: AbortSignal
): Promise<AdminMemberPage> {
  const params = new URLSearchParams()
  if (options.search) params.set("search", options.search)
  if (options.status) params.set("status", options.status)
  if (options.cursor) params.set("cursor", options.cursor)
  if (options.limit) params.set("limit", String(options.limit))
  const response = await fetch(`${API_BASE}/admin/members/cursor?${params}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Client-Type": "browser",
    },
    credentials: "include",
    signal,
  })
  if (!response.ok) throw new Error(await getApiMessage(response))
  return (await response.json()) as AdminMemberPage
}

export async function deleteAdminMember(
  accessToken: string,
  memberId: string
): Promise<{ id: string; deletedAt: string }> {
  const response = await fetch(
    `${API_BASE}/admin/members/${encodeURIComponent(memberId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-Client-Type": "browser",
      },
      credentials: "include",
    }
  )
  if (!response.ok) throw new Error(await getApiMessage(response))
  return (await response.json()) as { id: string; deletedAt: string }
}

export async function refreshBrowserSession(
  csrfToken: string,
  signal?: AbortSignal
): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { ...CLIENT_HEADERS, "X-CSRF-Token": csrfToken },
    credentials: "include",
    body: JSON.stringify({}),
    signal,
  })
  if (!response.ok) {
    throw new Error(await getApiMessage(response))
  }
  const newCsrf = response.headers.get("X-CSRF-Token")
  if (newCsrf) setStoredCsrfToken(newCsrf)
  return (await response.json()) as AuthResponse
}
