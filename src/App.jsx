import { useCallback, useEffect, useState } from 'react'
import { useAuth } from 'react-oidc-context'
import {
  createFragment,
  deleteFragment,
  getFragmentData,
  getUserFragments,
  updateFragment,
} from './api'
import {
  FORMATS,
  FRAGMENT_TYPES,
  isImageType,
  mimeType,
  validateText,
} from './formats'
import FragmentContentInput from './FragmentContentInput'
import './App.css'

function App() {
  const auth = useAuth()
  const [fragments, setFragments] = useState(null)
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [type, setType] = useState(FRAGMENT_TYPES[0])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)
  const [viewed, setViewed] = useState(null)
  // The fragment being edited: { id, type, text, file }
  const [editing, setEditing] = useState(null)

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

  // Free the memory used by a viewed image when it's replaced or closed
  useEffect(() => {
    if (!viewed?.imageUrl) return
    return () => URL.revokeObjectURL(viewed.imageUrl)
  }, [viewed])

  function changeType(newType) {
    setType(newType)
    setFile(null)
  }

  async function handleCreate(event) {
    event.preventDefault()
    if (!auth.user) return

    const content = isImageType(type) ? file : text
    if (!content || (!isImageType(type) && !text.trim())) return

    setError('')
    setNotice(null)
    const invalid = isImageType(type) ? '' : validateText(text, type)
    if (invalid) {
      setError(invalid)
      return
    }

    setIsSaving(true)
    try {
      const result = await createFragment(auth.user, content, type)
      setFragments((current) => [result.fragment, ...(current ?? [])])
      setNotice({
        message: `Created a ${result.fragment.type} fragment (201 Created).`,
        location: result.location,
      })
      setText('')
      setFile(null)
      event.target.reset()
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
      setViewed({
        id: fragment.id,
        accept,
        contentType: result.contentType,
        body: result.body,
        imageUrl: result.blob ? URL.createObjectURL(result.blob) : null,
        size: result.blob?.size,
      })
    } catch (err) {
      setViewed(null)
      setError(`Could not get fragment as ${accept}: ${err.message}`)
    }
  }

  async function startEdit(fragment) {
    setError('')
    setNotice(null)
    const ownType = mimeType(fragment.type)
    if (isImageType(ownType)) {
      setEditing({ id: fragment.id, type: fragment.type, text: '', file: null })
      return
    }
    // Load the current text so it can be edited in place
    try {
      const { body } = await getFragmentData(auth.user, fragment.id, ownType)
      setEditing({
        id: fragment.id,
        type: fragment.type,
        text: body,
        file: null,
      })
    } catch (err) {
      setError(`Could not load fragment for editing: ${err.message}`)
    }
  }

  async function handleUpdate(event) {
    event.preventDefault()
    const image = isImageType(editing.type)
    const content = image ? editing.file : editing.text
    if (!content) return

    const invalid = image ? '' : validateText(editing.text, editing.type)
    if (invalid) {
      setError(invalid)
      return
    }

    setError('')
    setIsSaving(true)
    try {
      const updated = await updateFragment(
        auth.user,
        editing.id,
        content,
        editing.type,
      )
      setFragments((current) =>
        current.map((fragment) =>
          fragment.id === updated.id ? updated : fragment,
        ),
      )
      setNotice({ message: `Updated fragment ${updated.id} (200 OK).` })
      if (viewed?.id === updated.id) setViewed(null)
      setEditing(null)
    } catch (err) {
      setError(`Could not update fragment: ${err.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(fragment) {
    if (!window.confirm(`Delete fragment ${fragment.id}?`)) return

    setError('')
    setNotice(null)
    try {
      await deleteFragment(auth.user, fragment.id)
      setFragments((current) =>
        current.filter((other) => other.id !== fragment.id),
      )
      if (viewed?.id === fragment.id) setViewed(null)
      if (editing?.id === fragment.id) setEditing(null)
      setNotice({
        message: `Deleted fragment ${fragment.id} (204 No Content).`,
      })
    } catch (err) {
      setError(`Could not delete fragment: ${err.message}`)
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
        <form onSubmit={handleCreate}>
          <label htmlFor="fragment-type">Type</label>
          <select
            id="fragment-type"
            value={type}
            onChange={(event) => changeType(event.target.value)}
          >
            {FRAGMENT_TYPES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>

          <label htmlFor="fragment-content">
            {isImageType(type) ? 'Image file' : 'Content'}
          </label>
          <FragmentContentInput
            id="fragment-content"
            type={type}
            text={text}
            onText={setText}
            onFile={setFile}
          />
          <button
            type="submit"
            disabled={isSaving || (isImageType(type) ? !file : !text.trim())}
          >
            {isSaving ? 'Saving…' : 'Create fragment'}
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

        {notice && (
          <div className="notice success" role="status">
            <p>{notice.message}</p>
            {notice.location && (
              <p>
                Location: <code>{notice.location}</code>
              </p>
            )}
          </div>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        {fragments === null || isLoading ? (
          <p>Loading fragments…</p>
        ) : fragments.length ? (
          <ul className="fragment-list">
            {fragments.map((fragment) => (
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
                  {(FORMATS[mimeType(fragment.type)] ?? []).map((format) => (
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
                <div className="actions">
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => startEdit(fragment)}
                    disabled={editing?.id === fragment.id}
                  >
                    Edit
                  </button>
                  <button
                    className="danger"
                    type="button"
                    onClick={() => handleDelete(fragment)}
                  >
                    Delete
                  </button>
                </div>

                {editing?.id === fragment.id && (
                  <form className="editor" onSubmit={handleUpdate}>
                    <label htmlFor={`edit-${fragment.id}`}>
                      {isImageType(editing.type)
                        ? `Replace with a new ${mimeType(editing.type)} image`
                        : `Edit ${mimeType(editing.type)} content`}
                    </label>
                    <FragmentContentInput
                      id={`edit-${fragment.id}`}
                      type={mimeType(editing.type)}
                      text={editing.text}
                      onText={(value) =>
                        setEditing((current) => ({ ...current, text: value }))
                      }
                      onFile={(value) =>
                        setEditing((current) => ({ ...current, file: value }))
                      }
                    />
                    <div className="actions">
                      <button type="submit" disabled={isSaving}>
                        {isSaving ? 'Saving…' : 'Save changes'}
                      </button>
                      <button
                        className="secondary"
                        type="button"
                        onClick={() => setEditing(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>No fragments yet. Create one above.</p>
        )}
      </section>

      {viewed && (
        <section aria-labelledby="viewer-heading">
          <div className="section-heading">
            <h2 id="viewer-heading">Fragment data</h2>
            <button
              className="secondary"
              type="button"
              onClick={() => setViewed(null)}
            >
              Close
            </button>
          </div>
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
            {viewed.imageUrl && (
              <>
                <dt>Size</dt>
                <dd>{viewed.size} bytes</dd>
              </>
            )}
          </dl>
          {viewed.imageUrl ? (
            <div className="image-view">
              <img src={viewed.imageUrl} alt={`Fragment as ${viewed.accept}`} />
              <a
                href={viewed.imageUrl}
                download={`${viewed.id}.${viewed.accept.split('/')[1]}`}
              >
                Download {viewed.accept}
              </a>
            </div>
          ) : (
            <pre>{viewed.body}</pre>
          )}
        </section>
      )}
    </main>
  )
}

export default App
