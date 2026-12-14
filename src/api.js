const apiUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:8080'
).replace(/\/$/, '')

function endpoint(path) {
  return `${apiUrl}${path}`
}

/** fetch() an API path with the user's Cognito token attached. */
function authorizedFetch(user, path, options = {}) {
  return fetch(endpoint(path), {
    ...options,
    headers: {
      Authorization: `Bearer ${user.id_token}`,
      ...options.headers,
    },
  })
}

/** Turn a failed response into an Error using the API's error message, if any. */
async function toError(response) {
  const data = await response.json().catch(() => ({}))
  return new Error(
    data.error?.message || `${response.status} ${response.statusText}`,
  )
}

async function request(user, path, options = {}) {
  const response = await authorizedFetch(user, path, options)
  if (!response.ok) throw await toError(response)
  return response.json()
}

/** Get the authenticated user's fragment metadata. */
export async function getUserFragments(user) {
  const data = await request(user, '/v1/fragments?expand=1')
  return data.fragments ?? []
}

/**
 * Create a fragment of the given Content-Type for the authenticated user.
 * Returns the new fragment's metadata and the Location header the API sent back.
 */
export async function createFragment(user, content, type) {
  const response = await authorizedFetch(user, '/v1/fragments', {
    method: 'POST',
    headers: { 'Content-Type': type },
    body: content,
  })
  if (!response.ok) throw await toError(response)

  const data = await response.json()
  return { fragment: data.fragment, location: response.headers.get('Location') }
}

/**
 * Replace an existing fragment's data. The type must match the fragment's
 * original type (the API returns 400 otherwise). Returns the updated metadata.
 */
export async function updateFragment(user, id, content, type) {
  const data = await request(user, `/v1/fragments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': type },
    body: content,
  })
  return data.fragment
}

/** Delete a fragment. The API responds with 204 No Content. */
export async function deleteFragment(user, id) {
  const response = await authorizedFetch(user, `/v1/fragments/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw await toError(response)
}

/**
 * Get a fragment's data, asking the API for the given format via the Accept header.
 * Returns the Content-Type the API responded with, and either the body as text,
 * or (for images) a Blob, since reading binary data as text would corrupt it.
 */
export async function getFragmentData(user, id, accept = '*/*') {
  const response = await authorizedFetch(user, `/v1/fragments/${id}`, {
    headers: { Accept: accept },
  })
  if (!response.ok) throw await toError(response)

  const contentType = response.headers.get('Content-Type') ?? ''
  if (contentType.startsWith('image/')) {
    return { contentType, blob: await response.blob() }
  }
  return { contentType, body: await response.text() }
}
