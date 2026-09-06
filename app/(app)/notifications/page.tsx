import type { Metadata } from "next"
export const metadata: Metadata = { title: "Notifications" }

export default function NotificationsPage() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
      <p className="text-sm text-muted-foreground mt-1">You&apos;re all caught up!</p>
    </div>
  )
}
