export async function apiFetch<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, {
    ...init,
    credentials: "same-origin",
  })

  const json = await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      json?.error?.message ?? `Request failed with status ${res.status}`
    throw new Error(message)
  }

  return json.data as T
}
