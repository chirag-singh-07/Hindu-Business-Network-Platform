export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1"
).replace(/\/$/, "");
let accessToken = "";
let expires = 0;
let refreshing: Promise<string> | undefined;
let generation = 0;
export function setMemberAccessToken(token: string, seconds = 900) {
  generation++;
  accessToken = token;
  expires = Date.now() + Math.max(0, seconds - 30) * 1000;
}
function invalidate() {
  setMemberAccessToken("");
  window.dispatchEvent(new Event("member-expired"));
}
async function sessionRequest(action: "refresh" | "logout") {
  const csrf = document.cookie
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith("hbn_member_csrf="))
    ?.slice("hbn_member_csrf=".length);
  if (!csrf) {
    invalidate();
    throw Error("Sign in to your member account.");
  }
  const response = await fetch(API_BASE_URL + "/auth/" + action, {
    method: "POST",
    credentials: "include",
    headers: {
      "X-Client-Type": "browser",
      "X-Session-Scope": "member",
      "X-CSRF-Token": decodeURIComponent(csrf),
    },
  });
  if (!response.ok) {
    if ([401, 403].includes(response.status)) invalidate();
    throw Error("Unable to " + action + " your session. Please try again.");
  }
  return response;
}
async function serialized<T>(fn: () => Promise<T>): Promise<T> {
  return navigator.locks
    ? await navigator.locks.request("hbn-member-rotation", fn)
    : await fn();
}
function token() {
  if (accessToken && Date.now() < expires) return Promise.resolve(accessToken);
  if (!refreshing) {
    const start = generation;
    refreshing = serialized(async () => {
      const data = await (await sessionRequest("refresh")).json();
      if (start !== generation || !data.accessToken)
        throw Error("Session changed. Please reload.");
      setMemberAccessToken(data.accessToken, data.expiresIn);
      return accessToken;
    }).finally(() => {
      refreshing = undefined;
    });
  }
  return refreshing;
}
export async function memberAccessToken() {
  return token();
}
export function memberLiveUrl() {
  return API_BASE_URL.replace(/^http/, "ws") + "/live";
}
export async function signOut() {
  await serialized(async () => {
    await sessionRequest("logout");
    setMemberAccessToken("");
  });
  window.location.replace("/login");
}
export async function memberApiFetch(path: string, init: RequestInit = {}) {
  const request = (value: string) =>
    fetch(API_BASE_URL + path, {
      ...init,
      cache: "no-store",
      credentials: "include",
      headers: {
        ...Object.fromEntries(new Headers(init.headers).entries()),
        "X-Client-Type": "browser",
        Authorization: "Bearer " + value,
      },
    });
  const current = await token();
  let response = await request(current);
  if (
    response.status === 401 &&
    path !== "/auth/password/change" &&
    !init.signal?.aborted
  ) {
    if (accessToken === current) expires = 0;
    response = await request(await token());
    if (response.status === 401) invalidate();
  }
  return response;
}

export async function createMemberPost(
  content: string,
  visibility: "public" | "members",
  image?: File,
) {
  const form = new FormData();
  form.set("content", content);
  form.set("visibility", visibility);
  if (image) form.set("image", image);
  const response = await memberApiFetch("/posts", {
    method: "POST",
    ...(image
      ? { body: form }
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, visibility }),
        }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      result.message ?? "Your post could not be published. Please try again.",
    );
  return result;
}
