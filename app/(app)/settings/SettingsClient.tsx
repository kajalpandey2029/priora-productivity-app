"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { Loader2, Save, LogOut, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { updateUserSettings, deleteAccount } from "@/actions/users"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface UserSettings {
  id: string
  name: string | null
  email: string | null
  image: string | null
  dailyAvailableMinutes: number
  preferredPriorityMode: string
  preferredWorkStyle: string
  timezone: string | null
  weekStartsOn?: number
  notificationsEnabled?: boolean
  focusRemindersEnabled?: boolean
}

export function SettingsClient({ user }: { user: UserSettings }) {
  const { toast } = useToast()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [form, setForm] = useState({
    name: user.name || '',
    dailyAvailableMinutes: user.dailyAvailableMinutes,
    preferredPriorityMode: user.preferredPriorityMode,
    preferredWorkStyle: user.preferredWorkStyle,
    weekStartsOn: user.weekStartsOn ?? 1,
    notificationsEnabled: user.notificationsEnabled ?? true,
    focusRemindersEnabled: user.focusRemindersEnabled ?? true,
  })

  const handleSave = () => {
    startTransition(async () => {
      const result = await updateUserSettings(form)
      if (result.success) {
        toast({ title: "Settings saved!" })
        router.refresh()
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  const handleDeleteAccount = () => {
    if (!confirm("Are you sure? This will permanently delete your account and all data. This action cannot be undone.")) return
    startTransition(async () => {
      await deleteAccount()
      await signOut({ callbackUrl: '/auth/register' })
    })
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <div className="rounded-lg border bg-card p-5 space-y-4">
        <h2 className="font-semibold">Profile</h2>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input value={user.email || ''} disabled className="opacity-60" />
            <p className="text-xs text-muted-foreground">Email cannot be changed</p>
          </div>
        </div>
      </div>

      {/* Productivity */}
      <div className="rounded-lg border bg-card p-5 space-y-4">
        <h2 className="font-semibold">Productivity</h2>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Daily Available Time (minutes)</Label>
            <Select
              value={form.dailyAvailableMinutes.toString()}
              onValueChange={v => setForm(f => ({ ...f, dailyAvailableMinutes: parseInt(v) }))}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {[60, 90, 120, 180, 240, 300, 360, 420, 480].map(m => (
                  <SelectItem key={m} value={m.toString()}>
                    {m < 60 ? `${m}m` : `${m / 60}h${m % 60 ? ` ${m % 60}m` : ''}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Used to prevent task overload in recommendations</p>
          </div>

          <div className="space-y-1.5">
            <Label>Priority Mode</Label>
            <Select value={form.preferredPriorityMode} onValueChange={v => setForm(f => ({ ...f, preferredPriorityMode: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="BALANCED">Balanced (default)</SelectItem>
                <SelectItem value="DEADLINE_FIRST">Deadline First</SelectItem>
                <SelectItem value="IMPACT_FIRST">Impact First</SelectItem>
                <SelectItem value="SURVIVAL">Survival Mode</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Work Style</Label>
            <Select value={form.preferredWorkStyle} onValueChange={v => setForm(f => ({ ...f, preferredWorkStyle: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="DEEP_WORK">Deep Work</SelectItem>
                <SelectItem value="BALANCED">Balanced</SelectItem>
                <SelectItem value="QUICK_WINS">Quick Wins</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Week Starts On</Label>
            <Select value={form.weekStartsOn.toString()} onValueChange={v => setForm(f => ({ ...f, weekStartsOn: parseInt(v) }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Sunday</SelectItem>
                <SelectItem value="1">Monday</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Save */}
      <Button onClick={handleSave} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save Settings
      </Button>

      <Separator />

      {/* Danger zone */}
      <div className="rounded-lg border border-destructive/20 bg-destructive/3 p-5 space-y-3">
        <h2 className="font-semibold text-destructive">Danger Zone</h2>
        <p className="text-sm text-muted-foreground">These actions are permanent and cannot be undone.</p>
        <div className="flex gap-3">
          <Button variant="destructive" size="sm" onClick={() => signOut({ callbackUrl: '/auth/login' })}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
          <Button variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground" onClick={handleDeleteAccount} disabled={isPending}>
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </div>
      </div>
    </div>
  )
}
