import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import SharePage from './app/share/SharePage.jsx'

// The only client-side "route" this app has — a share link is a fresh
// hard navigation (new tab / incognito window), never an in-app link the
// owner clicks, so a one-time check of the initial URL is enough; no
// router library needed. Everything else stays on App's page-state tabs.
const shareMatch = window.location.pathname.match(/^\/share\/([^/]+)\/?$/)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {shareMatch ? <SharePage token={decodeURIComponent(shareMatch[1])} /> : <App />}
  </StrictMode>,
)
