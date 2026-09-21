import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from 'react-oidc-context'
import App from './App.jsx'
import './index.css'

const cognitoAuthConfig = {
  authority: `https://cognito-idp.us-east-2.amazonaws.com/${import.meta.env.VITE_AWS_COGNITO_POOL_ID}`,
  client_id: import.meta.env.VITE_AWS_COGNITO_CLIENT_ID,
  redirect_uri: import.meta.env.VITE_OAUTH_SIGN_IN_REDIRECT_URL,
  response_type: 'code',
  scope: 'email openid',
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider {...cognitoAuthConfig}>
      <App />
    </AuthProvider>
  </StrictMode>,
)
