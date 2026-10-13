const apiUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:8080'
).replace(/\/$/, '')

function endpoint(path) {
  return `${apiUrl}${path}`
}

async function request(user, path, options = {}) {
  const response = await fetch(endpoint(path), {
    ...options,
    headers: {
      Authorization: `Bearer ${user.id_token}`,
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.error?.message || `${response.status} ${response.statusText}`,
    )
  }

  return data
}

/** Get the authenticated user's fragment metadata. */
export async function getUserFragments(user) {
  const data = await request(user, '/v1/fragments?expand=1')
  return data.fragments ?? []
}

/** Create a UTF-8 plain-text fragment for the authenticated user. */
export async function createTextFragment(user, content) {
  const data = await request(user, '/v1/fragments', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: content,
  })
  return data.fragment
}
