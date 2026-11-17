import { useCallback, useEffect, useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { createFragment, getFragmentData, getUserFragments } from './api'
import './App.css'

// Fragment types the API supports for now (any text/* type, plus JSON)
const FRAGMENT_TYPES = [
  'text/plain',
  'text/markdown',
  'text/html',
  'text/csv',
  'application/json',
]

// Extra formats a fragment type can be converted into, beyond its own type
const CONVERSIONS = {
  'text/markdown': ['text/html'],
}

// "text/markdown; charset=utf-8" -> "text/markdown"
const mimeType = (type) => type.split(';')[0].trim()

function App() {
  const auth = useAuth()
  const [fragments, setFragments] = useState(null)
  const [text, setText] = useState('')
  const [type, setType] = useState(FRAGMENT_TYPES[0])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const [viewed, setViewed] = useState(null)

  const loadFragments = useCallback(async () => {
    if (!auth.user) return

    setIsLoading(true)
    setError('')
    try {
      setFragments(await getUserFragments(auth.user))
    } catch (err) {
      setError(`Could not load fragments: ${err.message}`)
    } finally {
      setIsLoading(false)
    }
  }, [auth.user])

  useEffect(() => {
    if (!auth.isAuthenticated || !auth.user) return

    let isCurrent = true
    getUserFragments(auth.user).then(
      (userFragments) => {
        if (isCurrent) setFragments(userFragments)
      },
      (err) => {
        if (isCurrent) setError(`Could not load fragments: ${err.message}`)
      },
    )

    return () => {
      isCurrent = false
    }
  }, [auth.isAuthenticated, auth.user])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!text.trim() || !auth.user) return

    setError('')
    setCreated(null)

    // Catch invalid JSON here, rather than storing it as a JSON fragment
    if (type === 'application/json') {
      try {
        JSON.parse(text)
      } catch (err) {
        setError(`Invalid JSON: ${err.message}`)
        return
      }
    }

    setIsSaving(true)
    try {
      const result = await createFragment(auth.user, text, type)
      setFragments((current) => [result.fragment, ...(current ?? [])])
      setCreated(result)
      setText('')
    } catch (err) {
      setError(`Could not create fragment: ${err.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  async function viewFragment(fragment, accept) {
    setError('')
    try {
      const result = await getFragmentData(auth.user, fragment.id, accept)
      setViewed({ id: fragment.id, accept, ...result })
    } catch (err) {
      setViewed(null)
      setError(`Could not get fragment as ${accept}: ${err.message}`)
    }
  }

  function signOut() {
    const clientId = import.meta.env.VITE_AWS_COGNITO_CLIENT_ID
    const logoutUri = import.meta.env.VITE_OAUTH_SIGN_IN_REDIRECT_URL
    const cognitoDomain = import.meta.env.VITE_AWS_COGNITO_DOMAIN

    auth.removeUser()
    window.location.assign(
      `https://${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`,
    )
  }

  if (auth.isLoading) return <main className="auth-state">Signing you in…</main>

  if (auth.error) {
    return (
      <main className="auth-state">
        Authentication error: {auth.error.message}
      </main>
    )
  }

  if (!auth.isAuthenticated) {
    return (
      <main className="auth-state">
        <h1>Fragments</h1>
        <p>Sign in with Amazon Cognito to test your Fragments API.</p>
        <button type="button" onClick={() => auth.signinRedirect()}>
          Sign in
        </button>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <header>
        <div>
          <p className="eyebrow">Fragments API tester</p>
          <h1>Welcome, {auth.user?.profile['cognito:username'] || 'user'}</h1>
        </div>
        <button className="secondary" type="button" onClick={signOut}>
          Sign out
        </button>
      </header>

      <section aria-labelledby="create-heading">
        <h2 id="create-heading">Create a fragment</h2>
        <form onSubmit={handleSubmit}>
          <label htmlFor="fragment-type">Type</label>
          <select
            id="fragment-type"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            {FRAGMENT_TYPES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>

          <label htmlFor="fragment-text">Content</label>
          <textarea
            id="fragment-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={
              type === 'application/json'
                ? '{ "hello": "world" }'
                : 'Write something to store in Fragments…'
            }
            rows="6"
            required
          />
          <button type="submit" disabled={isSaving || !text.trim()}>
            {isSaving ? 'Creating…' : 'Create fragment'}
          </button>
        </form>

        {created && (
          <div className="notice success" role="status">
            <p>
              Created a <code>{created.fragment.type}</code> fragment (201
              Created).
            </p>
            <p>
              Location: <code>{created.location}</code>
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="fragments-heading">
        <div className="section-heading">
          <div>
            <h2 id="fragments-heading">Your fragments</h2>
            <p>
              Using{' '}
              <code>
                {import.meta.env.VITE_API_URL || 'http://localhost:8080'}
              </code>
            </p>
          </div>
          <button
            className="secondary"
            type="button"
            onClick={loadFragments}
            disabled={isLoading}
          >
            {isLoading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        {fragments === null || isLoading ? (
          <p>Loading fragments…</p>
        ) : fragments.length ? (
          <ul className="fragment-list">
            {fragments.map((fragment) => {
              const ownType = mimeType(fragment.type)
              const formats = [ownType, ...(CONVERSIONS[ownType] ?? [])]

              return (
                <li key={fragment.id}>
                  <dl>
                    <dt>id</dt>
                    <dd>
                      <code>{fragment.id}</code>
                    </dd>
                    <dt>type</dt>
                    <dd>{fragment.type}</dd>
                    <dt>size</dt>
                    <dd>{fragment.size} bytes</dd>
                    <dt>created</dt>
                    <dd>
                      <time dateTime={fragment.created}>
                        {new Date(fragment.created).toLocaleString()}
                      </time>
                    </dd>
                    <dt>updated</dt>
                    <dd>
                      <time dateTime={fragment.updated}>
                        {new Date(fragment.updated).toLocaleString()}
                      </time>
                    </dd>
                    <dt>ownerId</dt>
                    <dd>
                      <code>{fragment.ownerId}</code>
                    </dd>
                  </dl>
                  <div className="actions">
                    {formats.map((format) => (
                      <button
                        key={format}
                        className="secondary"
                        type="button"
                        onClick={() => viewFragment(fragment, format)}
                      >
                        View as {format}
                      </button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p>No fragments yet. Create one above.</p>
        )}
      </section>

      {viewed && (
        <section aria-labelledby="viewer-heading">
          <h2 id="viewer-heading">Fragment data</h2>
          <dl className="response-meta">
            <dt>GET</dt>
            <dd>
              <code>/v1/fragments/{viewed.id}</code>
            </dd>
            <dt>Accept</dt>
            <dd>
              <code>{viewed.accept}</code>
            </dd>
            <dt>Content-Type</dt>
            <dd>
              <code>{viewed.contentType}</code>
            </dd>
          </dl>
          <pre>{viewed.body}</pre>
        </section>
      )}
    </main>
  )
}

export default App
