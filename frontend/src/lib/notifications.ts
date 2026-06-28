const KEY = 'bc_notifications'
const EVENT = 'bc-notifications-changed'

export interface AppNotification {
  id: string
  title: string
  jobId: string
  createdAt: string
  read: boolean
}

export function getNotifications(): AppNotification[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') }
  catch { return [] }
}

export function addNotification(title: string, jobId: string) {
  const list = getNotifications()
  // Don't duplicate for the same job
  if (list.some(n => n.jobId === jobId)) return
  list.unshift({ id: crypto.randomUUID(), title, jobId, createdAt: new Date().toISOString(), read: false })
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30)))
  window.dispatchEvent(new Event(EVENT))
}

export function markAllRead() {
  const list = getNotifications().map(n => ({ ...n, read: true }))
  localStorage.setItem(KEY, JSON.stringify(list))
  window.dispatchEvent(new Event(EVENT))
}

export function removeNotification(id: string) {
  const list = getNotifications().filter(n => n.id !== id)
  localStorage.setItem(KEY, JSON.stringify(list))
  window.dispatchEvent(new Event(EVENT))
}

export function onNotificationsChange(cb: () => void) {
  window.addEventListener(EVENT, cb)
  return () => window.removeEventListener(EVENT, cb)
}

export function unreadCount(): number {
  return getNotifications().filter(n => !n.read).length
}
