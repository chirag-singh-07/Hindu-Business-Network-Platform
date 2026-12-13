"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"
import {
  API_BASE,
  CLIENT_HEADERS,
  fetchAdminCsrf,
  fetchAdminProfile,
  getApiMessage,
  getStoredCsrfToken,
  refreshBrowserSession,
  setStoredCsrfToken,
  type AdminUser,
  type AuthResponse,
} from "@/lib/admin-auth"

type AdminAuthContextValue = {
  admin: AdminUser | null
  accessToken: string
  checkingSession: boolean
  busy: boolean
  pendingEmail: string
  flashNotice: string
  setPendingEmail: (email: string) => void
  setFlashNotice: (notice: string) => void
  login: (email: string, password: string) => Promise<AdminUser>
  requestPasswordReset: (email: string) => Promise<string>
  resetPassword: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<string>
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<string>
  refreshAccessToken: () => Promise<string | null>
  refreshSession: () => Promise<boolean>
  signOut: () => Promise<void>
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)

const SESSION_CHECK_TIMEOUT_MS = 12000

type RestoredAdminSession = {
  accessToken: string
  user: AdminUser
}

let browserSessionPromise: Promise<RestoredAdminSession> | null = null

function refreshBrowserAdminSession(): Promise<RestoredAdminSession> {
  if (!browserSessionPromise) {
    const restoreSession = async (): Promise<RestoredAdminSession> => {
      let csrfToken = getStoredCsrfToken()
      if (!csrfToken) csrfToken = await fetchAdminCsrf()

      let session: AuthResponse
      try {
        session = await refreshBrowserSession(csrfToken)
      } catch (error) {
        if (
          !(error instanceof Error) ||
          !error.message.toLowerCase().includes("csrf")
        ) {
          throw error
        }

        // The CSRF cookie may have rotated in another tab. Re-sync once, then
        // retry the refresh with a matching cookie/header pair.
        csrfToken = await fetchAdminCsrf()
        session = await refreshBrowserSession(csrfToken)
      }

      const user = await fetchAdminProfile(session.accessToken)
      return { accessToken: session.accessToken, user }
    }

    const trackedPromise = (async () => {
      // Refresh cookies are shared by tabs. Serialize rotation across tabs so
      // one tab cannot invalidate the cookie another tab is currently using.
      if (typeof navigator !== "undefined" && navigator.locks) {
        return navigator.locks.request(
          "hbn-admin-browser-session-refresh",
          restoreSession
        )
      }
      return restoreSession()
    })().finally(() => {
      if (browserSessionPromise === trackedPromise) {
        browserSessionPromise = null
      }
    })
    browserSessionPromise = trackedPromise
  }
  return browserSessionPromise
}

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const sessionGeneration = useRef(0)
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [accessToken, setAccessToken] = useState("")
  const [checkingSession, setCheckingSession] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pendingEmail, setPendingEmail] = useState("")
  const [flashNotice, setFlashNotice] = useState("")

  useEffect(() => {
    let active = true
    const generationAtStart = sessionGeneration.current
    const hadSession = Boolean(getStoredCsrfToken())

    const timeoutId = window.setTimeout(() => {
      if (active) setCheckingSession(false)
    }, SESSION_CHECK_TIMEOUT_MS)

    void refreshBrowserAdminSession()
      .then(({ accessToken: restoredAccessToken, user }) => {
        if (!active || generationAtStart !== sessionGeneration.current) return
        setAccessToken(restoredAccessToken)
        setAdmin(user)
      })
      .catch(() => {
        if (!active || generationAtStart !== sessionGeneration.current) return
        setAccessToken("")
        setAdmin(null)
        setStoredCsrfToken("")
        if (hadSession) {
          setFlashNotice(
            "Your saved admin session could not be restored. Sign in again to continue."
          )
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId)
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
      window.clearTimeout(timeoutId)
    }
  }, [])

  const login = useCallback(
    async (email: string, password: string): Promise<AdminUser> => {
      sessionGeneration.current += 1
      setBusy(true)
      try {
        const pendingSessionRefresh = browserSessionPromise
        if (pendingSessionRefresh) await pendingSessionRefresh.catch(() => null)
        const response = await fetch(`${API_BASE}/auth/admin/login`, {
          method: "POST",
          headers: CLIENT_HEADERS,
          credentials: "include",
          body: JSON.stringify({ email, password }),
        })
        if (!response.ok) throw new Error(await getApiMessage(response))
        const session = (await response.json()) as AuthResponse
        if (!session.user) {
          throw new Error("Admin identity could not be verified.")
        }
        const csrf = response.headers.get("X-CSRF-Token") ?? ""
        if (csrf) setStoredCsrfToken(csrf)
        setAccessToken(session.accessToken)
        setAdmin(session.user)
        setPendingEmail(session.user.email)
        setFlashNotice("")
        return session.user
      } finally {
        setBusy(false)
      }
    },
    []
  )

  const requestPasswordReset = useCallback(
    async (email: string): Promise<string> => {
      setBusy(true)
      try {
        const response = await fetch(`${API_BASE}/auth/password/forgot`, {
          method: "POST",
          headers: CLIENT_HEADERS,
          body: JSON.stringify({ email }),
        })
        if (!response.ok) throw new Error(await getApiMessage(response))
        setPendingEmail(email)
        return await getApiMessage(response)
      } finally {
        setBusy(false)
      }
    },
    []
  )

  const resetPassword = useCallback(
    async (
      email: string,
      code: string,
      newPassword: string
    ): Promise<string> => {
      setBusy(true)
      try {
        const response = await fetch(`${API_BASE}/auth/password/reset`, {
          method: "POST",
          headers: CLIENT_HEADERS,
          body: JSON.stringify({ email, code, newPassword }),
        })
        if (!response.ok) throw new Error(await getApiMessage(response))
        const message = await getApiMessage(response)
        setPendingEmail(email)
        setFlashNotice(message)
        return message
      } finally {
        setBusy(false)
      }
    },
    []
  )

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<string> => {
      sessionGeneration.current += 1
      setBusy(true)
      try {
        let token = accessToken
        if (!token) {
          const refreshed = await refreshBrowserAdminSession()
          token = refreshed.accessToken
          setAccessToken(refreshed.accessToken)
          setAdmin(refreshed.user)
        }
        const response = await fetch(`${API_BASE}/auth/password/change`, {
          method: "POST",
          headers: {
            ...CLIENT_HEADERS,
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
          body: JSON.stringify({ currentPassword, newPassword }),
        })
        if (!response.ok) throw new Error(await getApiMessage(response))
        const message = await getApiMessage(response)
        setStoredCsrfToken("")
        setAccessToken("")
        setAdmin(null)
        setFlashNotice(message)
        return message
      } finally {
        setBusy(false)
      }
    },
    [accessToken]
  )

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    sessionGeneration.current += 1
    const generation = sessionGeneration.current
    try {
      const session = await refreshBrowserAdminSession()
      if (generation === sessionGeneration.current) {
        setAccessToken(session.accessToken)
        setAdmin(session.user)
      }
      return session.accessToken
    } catch {
      return null
    }
  }, [])

  const refreshSession = useCallback(async (): Promise<boolean> => {
    setBusy(true)
    try {
      const refreshed = await refreshAccessToken()
      if (refreshed) return true

      sessionGeneration.current += 1
      setStoredCsrfToken("")
      setAccessToken("")
      setAdmin(null)
      setFlashNotice("Your admin session expired. Sign in again to continue.")
      return false
    } finally {
      setBusy(false)
    }
  }, [refreshAccessToken])

  const signOut = useCallback(async () => {
    sessionGeneration.current += 1
    setBusy(true)
    try {
      const pendingSessionRefresh = browserSessionPromise
      if (pendingSessionRefresh) await pendingSessionRefresh.catch(() => null)
      const csrf = getStoredCsrfToken() || (await fetchAdminCsrf())
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: { ...CLIENT_HEADERS, "X-CSRF-Token": csrf },
        credentials: "include",
        body: JSON.stringify({}),
      })
    } catch {
      // Clear local session state even if API logout fails.
    } finally {
      setStoredCsrfToken("")
      setAccessToken("")
      setAdmin(null)
      setFlashNotice("You have been signed out.")
      setBusy(false)
    }
  }, [])

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        accessToken,
        checkingSession,
        busy,
        pendingEmail,
        flashNotice,
        setPendingEmail,
        setFlashNotice,
        login,
        requestPasswordReset,
        resetPassword,
        changePassword,
        refreshAccessToken,
        refreshSession,
        signOut,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider")
  }
  return ctx
}
