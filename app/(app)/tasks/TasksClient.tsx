"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Plus, Search, SlidersHorizontal, CheckCheck, Circle, Clock, Calendar, ArrowUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TaskCard } from "@/components/tasks/TaskCard"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { completeTask, startTask } from "@/actions/tasks"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface Task {
  id: string
  title: string
  description: string | null
  status: string
  dueDate: string | null
  estimatedMinutes: number
  importance: number
  impact: number
  category: string
  priorityScore: number
  priorityFactors: string | null
  isDemo: boolean
  project: { id: string; title: string; color: string } | null
  goal: { id: string; title: string } | null
  dependsOn: Array<{ dependsOnTask: { id: string; title: string; status: string } }>
  dependedOnBy: Array<{ taskId: string }>
}

interface Project { id: string; title: string; color: string }
interface Goal { id: string; title: string }

const filters = [
  { label: 'Active', value: 'active' },
  { label: 'Today', value: 'today' },
  { label: 'Completed', value: 'completed' },
  { label: 'All', value: 'all' },
]

const sortOptions = [
  { label: 'Priority Score', value: 'priority' },
  { label: 'Due Date', value: 'due' },
  { label: 'Importance', value: 'importance' },
  { label: 'Impact', value: 'impact' },
  { label: 'Effort (shortest)', value: 'effort' },
  { label: 'Recently Created', value: 'created' },
]

export function TasksClient({
  tasks,
  projects,
  goals,
  currentFilter,
  currentSort,
}: {
  tasks: Task[]
  projects: Project[]
  goals: Goal[]
  currentFilter: string
  currentSort: string
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [isPending, startTransition] = useTransition()

  const handleComplete = (taskId: string) => {
    startTransition(async () => {
      const result = await completeTask(taskId)
      if (result.success) toast({ title: "Task completed! 🎉" })
      else toast({ variant: "destructive", title: "Error", description: result.error })
    })
  }

  const handleStart = (taskId: string) => {
    startTransition(async () => {
      await startTask(taskId)
      toast({ title: "Task started" })
    })
  }

  const setFilter = (value: string) => {
    router.push(`/tasks?filter=${value}&sort=${currentSort}`)
  }

  const setSort = (value: string) => {
    router.push(`/tasks?filter=${currentFilter}&sort=${value}`)
  }

  const filtered = tasks.filter(t => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (
      t.title.toLowerCase().includes(q) ||
      t.description?.toLowerCase().includes(q) ||
      t.project?.title.toLowerCase().includes(q) ||
      t.goal?.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    )
  })

  const tasksByStatus = {
    inProgress: filtered.filter(t => t.status === 'IN_PROGRESS'),
    todo: filtered.filter(t => t.status === 'TODO'),
    completed: filtered.filter(t => t.status === 'COMPLETED'),
    cancelled: filtered.filter(t => t.status === 'CANCELLED'),
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} task{filtered.length !== 1 ? 's' : ''}
            {searchQuery && ` matching "${searchQuery}"`}
          </p>
        </div>
        <Button asChild>
          <Link href="/tasks/new">
            <Plus className="h-4 w-4" />
            New Task
          </Link>
        </Button>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Filter tabs */}
        <div className="flex gap-1 p-1 rounded-lg bg-muted">
          {filters.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "px-3 py-1 rounded-md text-sm font-medium transition-colors",
                currentFilter === f.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <Select value={currentSort} onValueChange={setSort}>
          <SelectTrigger className="w-44 h-8">
            <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map(o => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-8 h-8"
          />
        </div>
      </div>

      {/* Tasks */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <div className="text-4xl">📋</div>
          <p className="font-medium">No tasks found</p>
          <p className="text-sm text-muted-foreground">
            {searchQuery ? "Try a different search term" : "Create your first task to get started"}
          </p>
          {!searchQuery && (
            <Button asChild className="mt-2">
              <Link href="/tasks/new"><Plus className="h-4 w-4" /> Create Task</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {tasksByStatus.inProgress.length > 0 && (
            <div className="space-y-2">
              <p className="section-header flex items-center gap-1.5">
                <Circle className="h-3 w-3 text-blue-500 fill-blue-500" />
                In Progress
              </p>
              {tasksByStatus.inProgress.map(task => (
                <TaskCard
                  key={task.id}
                  task={{
                    ...task,
                    dueDate: task.dueDate ? new Date(task.dueDate) : null,
                    priorityFactors: null,
                  }}
                  compact
                  onComplete={handleComplete}
                  onStart={handleStart}
                />
              ))}
            </div>
          )}

          {tasksByStatus.todo.length > 0 && (
            <div className="space-y-2">
              {tasksByStatus.inProgress.length > 0 && <Separator />}
              <p className="section-header">To Do</p>
              {tasksByStatus.todo.map(task => (
                <TaskCard
                  key={task.id}
                  task={{
                    ...task,
                    dueDate: task.dueDate ? new Date(task.dueDate) : null,
                    priorityFactors: null,
                  }}
                  compact
                  onComplete={handleComplete}
                  onStart={handleStart}
                />
              ))}
            </div>
          )}

          {tasksByStatus.completed.length > 0 && (
            <div className="space-y-2">
              <Separator />
              <p className="section-header flex items-center gap-1.5">
                <CheckCheck className="h-3 w-3 text-green-500" />
                Completed
              </p>
              {tasksByStatus.completed.map(task => (
                <div key={task.id} className="flex items-center gap-3 py-2 opacity-50">
                  <CheckCheck className="h-4 w-4 text-green-500 shrink-0" />
                  <Link href={`/tasks/${task.id}`} className="text-sm line-through hover:text-foreground transition-colors truncate">
                    {task.title}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
