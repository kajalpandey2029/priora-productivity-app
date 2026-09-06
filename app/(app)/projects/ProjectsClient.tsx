"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Plus, FolderKanban, Archive, Trash2, MoreHorizontal, Target, CheckCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createProject, deleteProject, archiveProject } from "@/actions/projects"
import { useToast } from "@/hooks/use-toast"
import { cn, formatDate, getPriorityBadgeColor } from "@/lib/utils"

interface Project {
  id: string
  title: string
  description: string | null
  status: string
  color: string
  targetDate: string | null
  goal: { id: string; title: string } | null
  isDemo: boolean
  taskCount: number
  completedCount: number
  avgPriority: number
}

interface Goal { id: string; title: string }

const PROJECT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f97316', '#eab308', '#22c55e', '#06b6d4',
]

export function ProjectsClient({ projects, goals }: { projects: Project[]; goals: Goal[] }) {
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    title: '', description: '', color: PROJECT_COLORS[0], goalId: '', targetDate: '',
  })

  const handleCreate = () => {
    if (!form.title.trim()) return
    startTransition(async () => {
      const result = await createProject({
        title: form.title,
        description: form.description || undefined,
        color: form.color,
        goalId: form.goalId || undefined,
        targetDate: form.targetDate || undefined,
      })
      if (result.success) {
        toast({ title: "Project created!" })
        setCreating(false)
        setForm({ title: '', description: '', color: PROJECT_COLORS[0], goalId: '', targetDate: '' })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  const handleArchive = (id: string) => {
    startTransition(async () => {
      await archiveProject(id)
      toast({ title: "Project archived" })
    })
  }

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deleteProject(id)
      toast({ title: "Project deleted" })
    })
  }

  const active = projects.filter(p => p.status === 'ACTIVE')
  const archived = projects.filter(p => p.status === 'ARCHIVED')

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{active.length} active</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> New Project
        </Button>
      </div>

      {/* Active */}
      {active.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <FolderKanban className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-medium">Turn related tasks into a project.</p>
          <p className="text-sm text-muted-foreground">Projects help you track progress toward bigger goals.</p>
          <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Create Project</Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {active.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              onArchive={() => handleArchive(project.id)}
              onDelete={() => handleDelete(project.id)}
            />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <div className="space-y-3">
          <p className="section-header">Archived</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {archived.map(project => (
              <ProjectCard
                key={project.id}
                project={project}
                archived
                onDelete={() => handleDelete(project.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Project</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input
                placeholder="Project name"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                placeholder="Optional description"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Target Date</Label>
                <Input
                  type="date"
                  value={form.targetDate}
                  onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))}
                />
              </div>
              {goals.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Goal</Label>
                  <Select value={form.goalId} onValueChange={v => setForm(f => ({ ...f, goalId: v === 'none' ? '' : v }))}>
                    <SelectTrigger><SelectValue placeholder="No goal" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No goal</SelectItem>
                      {goals.map(g => <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-2 flex-wrap">
                {PROJECT_COLORS.map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, color }))}
                    className={cn(
                      "h-7 w-7 rounded-full transition-transform",
                      form.color === color && "scale-125 ring-2 ring-offset-2 ring-border"
                    )}
                    style={{ background: color }}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={isPending || !form.title.trim()}>
              Create Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ProjectCard({
  project, archived, onArchive, onDelete,
}: {
  project: Project;
  archived?: boolean;
  onArchive?: () => void;
  onDelete: () => void;
}) {
  const progress = project.taskCount > 0
    ? Math.round((project.completedCount / project.taskCount) * 100)
    : 0

  return (
    <div className={cn("rounded-lg border bg-card p-4 space-y-3", archived && "opacity-60")}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-3 w-3 rounded-full shrink-0" style={{ background: project.color }} />
          <Link href={`/projects/${project.id}`} className="font-medium hover:text-primary transition-colors truncate">
            {project.title}
          </Link>
          {project.isDemo && <Badge variant="secondary" className="text-xs">Demo</Badge>}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/projects/${project.id}`}>View Tasks</Link>
            </DropdownMenuItem>
            {!archived && onArchive && (
              <DropdownMenuItem onClick={onArchive}>
                <Archive className="h-4 w-4" /> Archive
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive">
              <Trash2 className="h-4 w-4" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {project.description && (
        <p className="text-sm text-muted-foreground line-clamp-2">{project.description}</p>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{project.completedCount}/{project.taskCount} tasks</span>
          <span>{progress}%</span>
        </div>
        <Progress value={progress} className="h-1.5" />
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {project.goal && (
          <span className="flex items-center gap-1">
            <Target className="h-3 w-3" />
            {project.goal.title}
          </span>
        )}
        {project.targetDate && (
          <span>{formatDate(project.targetDate)}</span>
        )}
        {project.avgPriority > 0 && (
          <span className={cn("priority-badge ml-auto", getPriorityBadgeColor(project.avgPriority))}>
            ~{project.avgPriority}
          </span>
        )}
      </div>
    </div>
  )
}
