import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { onAuthChange, type FirebaseUser } from './lib/firebase'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage'
import JobPage from './pages/JobPage'
import StudyGuidePage from './pages/StudyGuidePage'
import DashboardPage from './pages/DashboardPage'
import Header from './components/Header'

// DEV PREVIEW: bypass auth and Supabase entirely for local UI development.
// Set VITE_DEV_PREVIEW=true in frontend/.env — never in production.
const DEV_PREVIEW = import.meta.env.VITE_DEV_PREVIEW === 'true'
const DEV_MOCK_USER = { uid: 'dev', email: 'dev@basecamp.com', displayName: 'Dev User' } as unknown as FirebaseUser

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(DEV_PREVIEW ? DEV_MOCK_USER : null)
  const [loading, setLoading] = useState(!DEV_PREVIEW)

  useEffect(() => {
    if (DEV_PREVIEW) return
    const unsubscribe = onAuthChange((fbUser) => {
      setUser(fbUser)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full spinner" />
      </div>
    )
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        {user && <Header user={user} />}
        <main className="flex-1">
          <Routes>
            <Route path="/"            element={user ? <HomePage />       : <Navigate to="/auth" replace />} />
            <Route path="/job/:id"     element={user ? <JobPage />        : <Navigate to="/auth" replace />} />
            <Route path="/guide/:id"   element={user ? <StudyGuidePage /> : <Navigate to="/auth" replace />} />
            <Route path="/dashboard"   element={user ? <DashboardPage />  : <Navigate to="/auth" replace />} />
            <Route path="/auth"        element={!user ? <AuthPage />      : <Navigate to="/"    replace />} />
            <Route path="*"            element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
