"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { CheckCheck, Play, Clock, Calendar, MoreHorizontal, Trash2, Edit } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn, formatMinutes, getDeadlineStatus, getPriorityBadgeColor, getCategoryColor, getCategoryIcon } from "@/lib/utils"
import { completeTask, deleteTask, startTask } from "@/actions/tasks"
import { useToast } from "@/hooks/use-toast"
import type { PriorityFactors } from "@/lib/priorityEngine"

interface Task {
  id: string
  title: string
  priorityScore: number
  dueDate: Date | null
  estimatedMinutes: number
  importance: number
  impact: number
  status: string
  priorityFactors?: PriorityFactors | null
  project?: { id: string; title: string; color: string } | null
  description?: string | null
  category?: string
}

interface TaskCardProps {
  task: Task
  compact?: boolean
  onComplete?: (id: string) => void
  onStart?: (id: string) => void
  showProject?: boolean
}

export function TaskCard({ task, compact = false, onComplete, onStart, showProject = true }: TaskCardProps) {
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [isCompleting, setIsCompleting] = useState(false)

  const deadlineStatus = getDeadlineStatus(task.dueDate)

  const handleComplete = () => {
    if (onComplete) {
      onComplete(task.id)
      return
    }
    setIsCompleting(true)
    startTransition(async () => {
      const result = await completeTask(task.id)
      if (!result.success) {
        setIsCompleting(false)
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  const handleStart = () => {
    if (onStart) {
      onStart(task.id)
      return
    }
    startTransition(async () => {
      await startTask(task.id)
      toast({ title: "Task started" })
    })
  }

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteTask(task.id)
      if (result.success) {
        toast({ title: "Task deleted" })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  if (isCompleting) return null

  if (compact) {
    return (
      <div className={cn(
        "group flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 transition-all hover:shadow-sm",
        deadlineStatus.urgent && "border-orange-500/20",
      )}>
        {/* Complete button */}
        <button
          onClick={handleComplete}
          disabled={isPending}
          className="h-4 w-4 rounded-full border-2 border-muted-foreground/40 hover:border-primary hover:bg-primary/10 transition-colors shrink-0 flex items-center justify-center group"
          aria-label="Complete task"
        >
          <CheckCheck className="h-2.5 w-2.5 text-primary opacity-0 group-hover:opacity-100" />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Link href={`/tasks/${task.id}`} className="text-sm font-medium hover:text-primary transition-colors truncate">
              {task.title}
            </Link>
            {task.status === 'IN_PROGRESS' && (
              <span className="text-xs text-blue-500 shrink-0">In Progress</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
            {showProject && task.project && (
              <span className="truncate">{task.project.title}</span>
            )}
            {task.dueDate && (
              <span className={deadlineStatus.color}>{deadlineStatus.label}</span>
            )}
            {task.estimatedMinutes > 0 && (
              <span className="flex items-center gap-0.5">
                <Clock className="h-3 w-3" />
                {formatMinutes(task.estimatedMinutes)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={cn("priority-badge text-xs", getPriorityBadgeColor(task.priorityScore))}>
            {task.priorityScore}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100">
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/tasks/${task.id}/edit`}>
                  <Edit className="h-4 w-4" /> Edit
                </Link>
              </DropdownMenuItem>
              {task.status !== 'IN_PROGRESS' && (
                <DropdownMenuItem onClick={handleStart}>
                  <Play className="h-4 w-4" /> Start
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                <Trash2 className="h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    )
  }

  // Full task card
  return (
    <div className={cn(
      "group rounded-lg border bg-card p-4 space-y-3 transition-all hover:shadow-sm",
      deadlineStatus.urgent && "border-orange-500/20",
    )}>
      <div className="flex items-start gap-3">
        <button
          onClick={handleComplete}
          disabled={isPending}
          className="mt-0.5 h-4 w-4 rounded-full border-2 border-muted-foreground/40 hover:border-primary transition-colors shrink-0"
        />
        <div className="flex-1 min-w-0">
          <Link href={`/tasks/${task.id}`} className="font-medium hover:text-primary transition-colors">
            {task.title}
          </Link>
          {task.description && (
            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{task.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={cn("priority-badge", getPriorityBadgeColor(task.priorityScore))}>
            {task.priorityScore}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/tasks/${task.id}/edit`}><Edit className="h-4 w-4" /> Edit</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleStart}><Play className="h-4 w-4" /> Start Focus</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                <Trash2 className="h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
        {task.category && (
          <span className={cn("px-1.5 py-0.5 rounded text-xs", getCategoryColor(task.category))}>
            {getCategoryIcon(task.category)} {task.category}
          </span>
        )}
        {task.dueDate && (
          <span className={cn("flex items-center gap-0.5", deadlineStatus.color)}>
            <Calendar className="h-3 w-3" />
            {deadlineStatus.label}
          </span>
        )}
        {task.estimatedMinutes > 0 && (
          <span className="flex items-center gap-0.5">
            <Clock className="h-3 w-3" />
            {formatMinutes(task.estimatedMinutes)}
          </span>
        )}
        {showProject && task.project && (
          <Link href={`/projects/${task.project.id}`} className="hover:text-foreground transition-colors">
            {task.project.title}
          </Link>
        )}
      </div>
    </div>
  )
}
