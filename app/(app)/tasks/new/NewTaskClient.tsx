"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Sparkles, Loader2, ArrowLeft, Wand2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { createTask } from "@/actions/tasks"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface Project { id: string; title: string; color: string }
interface Goal { id: string; title: string }

interface TaskForm {
  title: string
  description: string
  dueDate: string
  estimatedMinutes: number
  importance: number
  impact: number
  category: string
  projectId: string
  goalId: string
}

const defaultForm: TaskForm = {
  title: "",
  description: "",
  dueDate: "",
  estimatedMinutes: 30,
  importance: 3,
  impact: 3,
  category: "GENERAL",
  projectId: "",
  goalId: "",
}

const categories = ['GENERAL', 'WORK', 'PERSONAL', 'LEARNING', 'HEALTH', 'CREATIVE']

export function NewTaskClient({ projects, goals }: { projects: Project[]; goals: Goal[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [isParsingAI, setIsParsingAI] = useState(false)
  const [form, setForm] = useState<TaskForm>(defaultForm)
  const [aiInput, setAiInput] = useState("")
  const [aiError, setAiError] = useState("")
  const [showAiInput, setShowAiInput] = useState(false)

  const handleAIParse = async () => {
    if (!aiInput.trim()) return
    setIsParsingAI(true)
    setAiError("")

    try {
      const response = await fetch('/api/ai/parse-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: aiInput }),
      })
      const data = await response.json()

      if (data.success && data.task) {
        setForm({
          title: data.task.title || "",
          description: data.task.description || "",
          dueDate: data.task.dueDate ? data.task.dueDate.split('T')[0] : "",
          estimatedMinutes: data.task.estimatedMinutes || 30,
          importance: data.task.importance || 3,
          impact: data.task.impact || 3,
          category: data.task.category || "GENERAL",
          projectId: "",
          goalId: "",
        })
        setShowAiInput(false)
        setAiInput("")
        toast({ title: "Task parsed", description: "Review and adjust the details below." })
      } else {
        setAiError(data.error || "Failed to parse task. Please fill in details manually.")
      }
    } catch {
      setAiError("AI service unavailable. Please fill in task details manually.")
    } finally {
      setIsParsingAI(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return

    startTransition(async () => {
      const result = await createTask({
        title: form.title,
        description: form.description || undefined,
        dueDate: form.dueDate || undefined,
        estimatedMinutes: form.estimatedMinutes,
        importance: form.importance,
        impact: form.impact,
        category: form.category,
        projectId: form.projectId || undefined,
        goalId: form.goalId || undefined,
        status: "TODO",
      })

      if (result.success) {
        toast({ title: "Task created!", description: "Priority score has been calculated." })
        router.push(`/tasks/${result.taskId}`)
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  const RatingButtons = ({ value, onChange, labels }: { value: number; onChange: (v: number) => void; labels: string[] }) => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={cn(
            "flex-1 py-1.5 rounded text-xs font-medium transition-colors",
            value === n
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          )}
          title={labels[n - 1]}
        >
          {n}
        </button>
      ))}
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/tasks"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">New Task</h1>
          <p className="text-sm text-muted-foreground">PRIORA will calculate a priority score automatically</p>
        </div>
      </div>

      {/* AI Input */}
      <div className="mb-6">
        {!showAiInput ? (
          <button
            type="button"
            onClick={() => setShowAiInput(true)}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            Use AI to describe your task in natural language
          </button>
        ) : (
          <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/3 p-4">
            <Label className="text-sm font-medium flex items-center gap-1.5">
              <Wand2 className="h-3.5 w-3.5 text-primary" />
              Describe your task naturally
            </Label>
            <Textarea
              placeholder='e.g., "Tomorrow I need to finish my ML assignment, it will take about 2 hours and is very important"'
              value={aiInput}
              onChange={e => setAiInput(e.target.value)}
              rows={2}
              autoFocus
            />
            {aiError && (
              <p className="flex items-center gap-1.5 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" />
                {aiError}
              </p>
            )}
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAIParse} disabled={isParsingAI || !aiInput.trim()}>
                {isParsingAI ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Parse with AI
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setShowAiInput(false); setAiError("") }}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <div className="space-y-1.5">
          <Label htmlFor="task-title">Title *</Label>
          <Input
            id="task-title"
            placeholder="What needs to be done?"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            required
            className="text-base"
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <Label htmlFor="task-description">Description</Label>
          <Textarea
            id="task-description"
            placeholder="Optional details, context, or notes..."
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            rows={3}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Due Date */}
          <div className="space-y-1.5">
            <Label htmlFor="task-due">Due Date</Label>
            <Input
              id="task-due"
              type="date"
              value={form.dueDate}
              onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
            />
          </div>

          {/* Effort */}
          <div className="space-y-1.5">
            <Label htmlFor="task-effort">Estimated Effort (minutes)</Label>
            <Select
              value={form.estimatedMinutes.toString()}
              onValueChange={v => setForm(f => ({ ...f, estimatedMinutes: parseInt(v) }))}
            >
              <SelectTrigger id="task-effort">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[15, 30, 45, 60, 90, 120, 180, 240, 300, 480].map(m => (
                  <SelectItem key={m} value={m.toString()}>
                    {m < 60 ? `${m} min` : `${m / 60}h${m % 60 ? ` ${m % 60}m` : ''}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        {/* Importance */}
        <div className="space-y-1.5">
          <Label>Importance</Label>
          <p className="text-xs text-muted-foreground">How important is this to you?</p>
          <RatingButtons
            value={form.importance}
            onChange={v => setForm(f => ({ ...f, importance: v }))}
            labels={['Very Low', 'Low', 'Medium', 'High', 'Critical']}
          />
          <p className="text-xs text-muted-foreground">
            {['Very Low', 'Low', 'Medium', 'High', 'Critical'][form.importance - 1]}
          </p>
        </div>

        {/* Impact */}
        <div className="space-y-1.5">
          <Label>Impact</Label>
          <p className="text-xs text-muted-foreground">What's the impact of completing this task?</p>
          <RatingButtons
            value={form.impact}
            onChange={v => setForm(f => ({ ...f, impact: v }))}
            labels={['Minimal', 'Low', 'Moderate', 'High', 'Transformative']}
          />
          <p className="text-xs text-muted-foreground">
            {['Minimal', 'Low', 'Moderate', 'High', 'Transformative'][form.impact - 1]}
          </p>
        </div>

        <Separator />

        <div className="grid grid-cols-2 gap-4">
          {/* Category */}
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map(c => (
                  <SelectItem key={c} value={c}>{c.charAt(0) + c.slice(1).toLowerCase()}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Project */}
          <div className="space-y-1.5">
            <Label>Project</Label>
            <Select value={form.projectId} onValueChange={v => setForm(f => ({ ...f, projectId: v === 'none' ? '' : v }))}>
              <SelectTrigger><SelectValue placeholder="No project" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No project</SelectItem>
                {projects.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Goal */}
        {goals.length > 0 && (
          <div className="space-y-1.5">
            <Label>Goal</Label>
            <Select value={form.goalId} onValueChange={v => setForm(f => ({ ...f, goalId: v === 'none' ? '' : v }))}>
              <SelectTrigger><SelectValue placeholder="No goal" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No goal</SelectItem>
                {goals.map(g => (
                  <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={isPending || !form.title.trim()}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create Task
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href="/tasks">Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  )
}
