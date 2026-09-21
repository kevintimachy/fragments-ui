import { useAuth } from 'react-oidc-context'

function App() {
  const auth = useAuth()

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