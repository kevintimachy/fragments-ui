import { useCallback, useEffect, useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { createTextFragment, getUserFragments } from './api'
import './App.css'

function App() {
  const auth = useAuth()
  const [fragments, setFragments] = useState(null)
  const [text, setText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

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

    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      const fragment = await createTextFragment(auth.user, text)
      setFragments((current) => [fragment, ...(current ?? [])])
      setText('')
      setMessage('Text fragment created.')
    } catch (err) {
      setError(`Could not create fragment: ${err.message}`)
    } finally {
      setIsSaving(false)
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
        <h2 id="create-heading">Create a text fragment</h2>
        <form onSubmit={handleSubmit}>
          <label htmlFor="fragment-text">Text</label>
          <textarea
            id="fragment-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Write something to store in Fragments…"
            rows="6"
            required
          />
          <button type="submit" disabled={isSaving || !text.trim()}>
            {isSaving ? 'Creating…' : 'Create fragment'}
          </button>
        </form>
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
        {message && (
          <p className="notice success" role="status">
            {message}
          </p>
        )}
        {fragments === null || isLoading ? (
          <p>Loading fragments…</p>
        ) : fragments.length ? (
          <ul className="fragment-list">
            {fragments.map((fragment) => (
              <li key={fragment.id}>
                <code>{fragment.id}</code>
                <span>{fragment.type}</span>
                <span>{fragment.size} bytes</span>
                <time dateTime={fragment.created}>
                  {new Date(fragment.created).toLocaleString()}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p>No fragments yet. Create one above.</p>
        )}
      </section>
    </main>
  )
}

export default App
