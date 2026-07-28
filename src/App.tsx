import { Home, Map, BookOpen, User } from 'lucide-react'
import { AppShell } from '@/kit/shell'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import HomePage from './pages/Home.tsx'
import MapPage from './pages/Map.tsx'
import BenchPage from './pages/Bench.tsx'
import ResultsPage from './pages/Results.tsx'
import CodexPage from './pages/Codex.tsx'
import ProfilePage from './pages/Profile.tsx'
import SettingsPage from './pages/Settings.tsx'

/** dev smoke hook: lets headless drivers navigate the MemoryRouter */
declare global {
  interface Window {
    __nav?: (path: string) => void
  }
}

function NavHook() {
  const navigate = useNavigate()
  useEffect(() => {
    window.__nav = navigate
  }, [navigate])
  return null
}

const routes = [
  { path: '/', element: <HomePage />, navId: 'home' },
  { path: '/map', element: <MapPage />, navId: 'map' },
  { path: '/codex', element: <CodexPage />, navId: 'codex' },
  { path: '/bench', element: <BenchPage /> },
  { path: '/results', element: <ResultsPage /> },
  { path: '/profile', element: <ProfilePage />, navId: 'profile' },
  { path: '/settings', element: <SettingsPage /> },
  { path: '*', element: <HomePage />, navId: 'home' },
]

const tabs = [
  { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
  { id: 'map', label: 'Map', icon: <Map className="h-5 w-5" /> },
  { id: 'codex', label: 'Codex', icon: <BookOpen className="h-5 w-5" /> },
  { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
]

export default function App() {
  return (
    <>
      <NavHook />
      <AppShell routes={routes} nav={tabs} />
    </>
  )
}
