"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Plus, Target, Trash2, MoreHorizontal, Calendar, FolderKanban } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { createGoal, deleteGoal, updateGoal } from "@/actions/goals"
import { useToast } from "@/hooks/use-toast"
import { cn, formatDate } from "@/lib/utils"

interface Goal {
  id: string; title: string; description: string | null
  status: string; color: string; targetDate: string | null
  progress: number; isDemo: boolean; createdAt: string
  projectCount: number; taskCount: number; completedCount: number
  projects: Array<{ id: string; title: string; color: string }>
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#22c55e', '#06b6d4']

export function GoalsClient({ goals }: { goals: Goal[] }) {
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', color: COLORS[0], targetDate: '' })

  const active = goals.filter(g => g.status === 'ACTIVE')
  const completed = goals.filter(g => g.status === 'COMPLETED')

  const handleCreate = () => {
    startTransition(async () => {
      const result = await createGoal({ title: form.title, description: form.description || undefined, color: form.color, targetDate: form.targetDate || undefined })
      if (result.success) {
        toast({ title: "Goal created!" })
        setCreating(false)
        setForm({ title: '', description: '', color: COLORS[0], targetDate: '' })
      } else toast({ variant: "destructive", title: "Error", description: result.error })
    })
  }

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deleteGoal(id)
      toast({ title: "Goal deleted" })
    })
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Goals</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{active.length} active goal{active.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New Goal</Button>
      </div>

      {active.length === 0 && completed.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <Target className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-medium">Give your work a direction.</p>
          <p className="text-sm text-muted-foreground">Goals provide the &ldquo;why&rdquo; behind your projects and tasks.</p>
          <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Create Goal</Button>
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {active.map(goal => (
                <GoalCard key={goal.id} goal={goal} onDelete={() => handleDelete(goal.id)} />
              ))}
            </div>
          )}
          {completed.length > 0 && (
            <div className="space-y-3">
              <p className="section-header">Completed</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {completed.map(goal => <GoalCard key={goal.id} goal={goal} completed onDelete={() => handleDelete(goal.id)} />)}
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Goal</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input placeholder="What do you want to achieve?" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea placeholder="Why is this goal important?" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>Target Date</Label>
              <Input type="date" value={form.targetDate} onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-2">
                {COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                    className={cn("h-7 w-7 rounded-full", form.color === c && "ring-2 ring-offset-2 ring-border scale-110")}
                    style={{ background: c }} />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={isPending || !form.title.trim()}>Create Goal</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function GoalCard({ goal, completed, onDelete }: { goal: Goal; completed?: boolean; onDelete: () => void }) {
  const taskProgress = goal.taskCount > 0 ? Math.round((goal.completedCount / goal.taskCount) * 100) : 0

  return (
    <div className={cn("rounded-lg border bg-card p-4 space-y-3", completed && "opacity-60")}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-3 w-3 rounded-full shrink-0" style={{ background: goal.color }} />
          <Link href={`/goals/${goal.id}`} className="font-medium hover:text-primary truncate">
            {goal.title}
          </Link>
          {goal.isDemo && <Badge variant="secondary" className="text-xs">Demo</Badge>}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild><Link href={`/goals/${goal.id}`}>View Details</Link></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {goal.description && <p className="text-sm text-muted-foreground line-clamp-2">{goal.description}</p>}

      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{goal.completedCount}/{goal.taskCount} tasks</span>
          <span>{taskProgress}%</span>
        </div>
        <Progress value={taskProgress} className="h-1.5" />
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {goal.projectCount > 0 && (
          <span className="flex items-center gap-1"><FolderKanban className="h-3 w-3" />{goal.projectCount} project{goal.projectCount !== 1 ? 's' : ''}</span>
        )}
        {goal.targetDate && (
          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(goal.targetDate)}</span>
        )}
      </div>
    </div>
  )
}
