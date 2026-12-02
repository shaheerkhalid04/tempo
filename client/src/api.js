// One small helper for every call to the Express API.
export async function api(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // If the login cookie expired, tell the auth context to show the login page.
    if (response.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('tempo:logged-out'))
    }
    throw new Error(data?.error || 'Something went wrong. Please try again.')
  }
  return data
}
