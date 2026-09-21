import { useEffect } from 'react'
import { useAuth } from 'react-oidc-context'
import { getUserFragments } from './api'

function App() {
  const auth = useAuth()

  useEffect(() => {
    async function fetchFragments() {
      if (auth.isAuthenticated && auth.user) {
        const userFragments = await getUserFragments(auth.user)
        console.log('userFragments', userFragments)
        // TODO: later in the course, we will show all the user's fragments in the UI...
      }
    }
    fetchFragments()
  }, [auth.isAuthenticated, auth.user])

  const signOutRedirect = () => {
    const clientId = import.meta.env.VITE_AWS_COGNITO_CLIENT_ID
    const logoutUri = import.meta.env.VITE_OAUTH_SIGN_IN_REDIRECT_URL
    const cognitoDomain = `https://${import.meta.env.VITE_AWS_COGNITO_DOMAIN}`
    window.location.href = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`
  }

  if (auth.isLoading) {
    return <div>Loading...</div>
  }

  if (auth.error) {
    return <div>Encountering error... {auth.error.message}</div>
  }

  if (auth.isAuthenticated) {
    return (
      <div>
        <h1>Fragments UI</h1>
        <h2>Welcome {auth.user?.profile['cognito:username']}!</h2>
        <button onClick={() => auth.removeUser()}>Sign out</button>
      </div>
    )
  }

  return (
    <div>
      <h1>Fragments UI</h1>
      <button onClick={() => auth.signinRedirect()}>Sign in</button>
    </div>
  )
}

export default App