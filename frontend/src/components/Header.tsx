import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, BookOpen, Plus, LayoutGrid, Bell, X, Check } from 'lucide-react'
import { signOut, type FirebaseUser } from '../lib/firebase'
import {
  getNotifications,
  markAllRead,
  removeNotification,
  onNotificationsChange,
  unreadCount,
  type AppNotification,
} from '../lib/notifications'

interface Props {
  user: FirebaseUser
}

function timeAgo(iso: string) {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (secs < 60) return 'just now'
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`
  return `${Math.floor(secs / 86400)}d ago`
}

export default function Header({ user }: Props) {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  function refresh() {
    setNotifications(getNotifications())
  }

  useEffect(() => {
    refresh()
    return onNotificationsChange(refresh)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function handleBellClick() {
    if (!open) {
      markAllRead()
    }
    setOpen(o => !o)
  }

  async function handleSignOut() {
    await signOut()
    navigate('/auth', { replace: true })
  }

  const count = unreadCount()

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-brand-900 text-sm tracking-tight">
            Basecamp <span className="text-brand-600">Study Guide</span>
          </span>
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-100 transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">My Guides</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Guide</span>
          </Link>

          {/* Notification bell */}
          <div className="relative" ref={panelRef}>
            <button
              onClick={handleBellClick}
              className="relative p-1.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {count > 0 && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
              )}
            </button>

            {open && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                  <span className="text-sm font-semibold text-brand-900">Notifications</span>
                  {notifications.length > 0 && (
                    <button
                      onClick={() => { setNotifications([]); localStorage.setItem('bc_notifications', '[]') }}
                      className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <Bell className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">No notifications yet</p>
                    <p className="text-xs text-slate-300 mt-0.5">You'll be notified when your guide is ready.</p>
                  </div>
                ) : (
                  <ul className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                    {notifications.map((n) => (
                      <li key={n.id} className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors">
                        <div className="w-7 h-7 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/job/${n.jobId}`}
                            onClick={() => setOpen(false)}
                            className="text-sm font-medium text-brand-900 hover:text-brand-600 transition-colors leading-tight block"
                          >
                            {n.title}
                          </Link>
                          <span className="text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); removeNotification(n.id); refresh() }}
                          className="p-0.5 text-slate-300 hover:text-slate-500 transition-colors flex-shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
            <span className="text-xs text-slate-500 hidden sm:block max-w-[160px] truncate">
              {user.email}
            </span>
            <button
              onClick={handleSignOut}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
