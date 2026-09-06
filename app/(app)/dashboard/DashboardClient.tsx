"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import {
  Play, CheckCheck, Edit, Eye, AlertTriangle, Clock,
  Zap, Calendar, TrendingUp, Target, ChevronRight, 
  Sparkles, RefreshCw, Info,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { TaskCard } from "@/components/tasks/TaskCard"
import { QuickCreateTask } from "@/components/tasks/QuickCreateTask"
import { LoadDemoButton } from "@/components/LoadDemoButton"
import { completeTask, startTask } from "@/actions/tasks"
import { useToast } from "@/hooks/use-toast"
import { cn, formatDate, formatMinutes, getPriorityBadgeColor, getDeadlineStatus } from "@/lib/utils"
import type { PriorityFactors } from "@/lib/priorityEngine"

interface DashboardTask {
  id: string
  title: string
  priorityScore: number
  dueDate: Date | null
  estimatedMinutes: number
  importance: number
  impact: number
  status: string
  priorityFactors: PriorityFactors | null
  project?: { id: string; title: string; color: string } | null
  goal?: { id: string; title: string } | null
  description?: string | null
  category?: string
}

interface DashboardClientProps {
  greeting: string
  topRecommendation: DashboardTask | null
  topExplanation: string | null
  atRiskTasks: DashboardTask[]
  dueTodayTasks: DashboardTask[]
  quickWins: DashboardTask[]
  upcomingTasks: DashboardTask[]
  recentCompleted: Array<{ id: string; title: string; completedAt: string | null; priorityScore: number }>
  totalActive: number
  dailyAvailableMinutes: number
}

export function DashboardClient({
  greeting,
  topRecommendation,
  topExplanation,
  atRiskTasks,
  dueTodayTasks,
  quickWins,
  upcomingTasks,
  recentCompleted,
  totalActive,
  dailyAvailableMinutes,
}: DashboardClientProps) {
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [completedTaskId, setCompletedTaskId] = useState<string | null>(null)

  const handleStart = (taskId: string) => {
    startTransition(async () => {
      const result = await startTask(taskId)
      if (result.success) {
        toast({ title: "Task started", description: "Good luck! Stay focused." })
      }
    })
  }

  const handleComplete = (taskId: string) => {
    setCompletedTaskId(taskId)
    startTransition(async () => {
      const result = await completeTask(taskId)
      if (result.success) {
        toast({ title: "Task completed! 🎉", description: "Great work. Keep the momentum going." })
      } else {
        setCompletedTaskId(null)
      }
    })
  }

  const deadlineStatus = topRecommendation?.dueDate
    ? getDeadlineStatus(topRecommendation.dueDate)
    : null

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-10">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <p className="text-muted-foreground text-sm">{greeting}</p>
        <h1 className="text-2xl font-bold mt-1 tracking-tight">
          What should I work on right now?
        </h1>
      </motion.div>

      {/* Top Recommendation */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
      >
        {topRecommendation ? (
          <AnimatePresence mode="wait">
            {completedTaskId === topRecommendation.id ? (
              <motion.div
                key="completed"
                initial={{ scale: 0.98, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="rounded-xl border-2 border-green-500/20 bg-green-500/5 p-6 text-center"
              >
                <CheckCheck className="h-8 w-8 text-green-500 mx-auto mb-2" />
                <p className="font-semibold text-green-600 dark:text-green-400">Task completed!</p>
                <p className="text-sm text-muted-foreground mt-1">Refreshing recommendations...</p>
              </motion.div>
            ) : (
              <motion.div
                key="task"
                className="rounded-xl border-2 border-primary/20 bg-primary/3 p-6 space-y-4"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={cn("priority-badge", getPriorityBadgeColor(topRecommendation.priorityScore))}>
                        Priority {topRecommendation.priorityScore}
                      </span>
                      {topRecommendation.project && (
                        <span className="text-xs text-muted-foreground">
                          {topRecommendation.project.title}
                        </span>
                      )}
                      {deadlineStatus && (
                        <span className={cn("text-xs font-medium", deadlineStatus.color)}>
                          {deadlineStatus.label}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-semibold leading-tight">{topRecommendation.title}</h2>
                    {topRecommendation.description && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {topRecommendation.description}
                      </p>
                    )}
                  </div>
                  {/* Score ring */}
                  <div className="shrink-0">
                    <ScoreRing score={topRecommendation.priorityScore} />
                  </div>
                </div>

                {/* Metadata row */}
                <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                  {topRecommendation.estimatedMinutes > 0 && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatMinutes(topRecommendation.estimatedMinutes)}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Importance {topRecommendation.importance}/5
                  </span>
                  <span className="flex items-center gap-1">
                    <Target className="h-3.5 w-3.5" />
                    Impact {topRecommendation.impact}/5
                  </span>
                  {topRecommendation.dueDate && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(topRecommendation.dueDate)}
                    </span>
                  )}
                </div>

                {/* AI Explanation */}
                {topExplanation && (
                  <div className="flex items-start gap-2 rounded-md bg-muted/50 px-3 py-2">
                    <Info className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                    <p className="text-xs text-muted-foreground">{topExplanation}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    size="sm"
                    onClick={() => handleStart(topRecommendation.id)}
                    disabled={isPending || topRecommendation.status === 'IN_PROGRESS'}
                    className="gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {topRecommendation.status === 'IN_PROGRESS' ? 'In Progress' : 'Start Focus'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleComplete(topRecommendation.id)}
                    disabled={isPending}
                    className="gap-1.5"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Complete
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/tasks/${topRecommendation.id}`} className="gap-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </Link>
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/tasks/${topRecommendation.id}/edit`} className="gap-1.5">
                      <Edit className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        ) : (
          <EmptyDashboard />
        )}
      </motion.div>

      {/* Quick Create */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <QuickCreateTask />
      </motion.div>

      <Separator />

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={<CheckCheck className="h-4 w-4" />} label="Active Tasks" value={totalActive} />
        <StatCard icon={<AlertTriangle className="h-4 w-4 text-red-500" />} label="At Risk" value={atRiskTasks.length} accent={atRiskTasks.length > 0} />
        <StatCard icon={<Calendar className="h-4 w-4" />} label="Due Today" value={dueTodayTasks.length} />
        <StatCard icon={<Zap className="h-4 w-4 text-yellow-500" />} label="Quick Wins" value={quickWins.length} />
      </div>

      {/* At Risk */}
      {atRiskTasks.length > 0 && (
        <Section
          title="At Risk"
          icon={<AlertTriangle className="h-4 w-4 text-red-500" />}
          href="/tasks?filter=at-risk"
        >
          <div className="space-y-2">
            {atRiskTasks.map(task => (
              <TaskCard key={task.id} task={task} compact onComplete={handleComplete} onStart={handleStart} />
            ))}
          </div>
        </Section>
      )}

      {/* Due Today */}
      {dueTodayTasks.length > 0 && (
        <Section title="Due Today" icon={<Calendar className="h-4 w-4" />} href="/tasks?filter=today">
          <div className="space-y-2">
            {dueTodayTasks.map(task => (
              <TaskCard key={task.id} task={task} compact onComplete={handleComplete} onStart={handleStart} />
            ))}
          </div>
        </Section>
      )}

      {/* Quick Wins */}
      {quickWins.length > 0 && (
        <Section title="Quick Wins" icon={<Zap className="h-4 w-4 text-yellow-500" />} href="/tasks?filter=quick-wins">
          <div className="space-y-2">
            {quickWins.slice(0, 3).map(task => (
              <TaskCard key={task.id} task={task} compact onComplete={handleComplete} onStart={handleStart} />
            ))}
          </div>
        </Section>
      )}

      {/* Upcoming */}
      {upcomingTasks.length > 0 && (
        <Section title="Upcoming" icon={<ChevronRight className="h-4 w-4" />} href="/tasks">
          <div className="space-y-2">
            {upcomingTasks.map(task => (
              <TaskCard key={task.id} task={task} compact onComplete={handleComplete} onStart={handleStart} />
            ))}
          </div>
        </Section>
      )}

      {/* Recently Completed */}
      {recentCompleted.length > 0 && (
        <Section title="Recently Completed" icon={<CheckCheck className="h-4 w-4 text-green-500" />} href="/tasks?filter=completed">
          <div className="space-y-1.5">
            {recentCompleted.map(task => (
              <div key={task.id} className="flex items-center gap-3 py-1.5 opacity-60">
                <CheckCheck className="h-3.5 w-3.5 text-green-500 shrink-0" />
                <span className="text-sm line-through truncate">{task.title}</span>
                {task.completedAt && (
                  <span className="text-xs text-muted-foreground shrink-0 ml-auto">
                    {formatDate(task.completedAt)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? '#ef4444' : score >= 60 ? '#f97316' : score >= 40 ? '#eab308' : '#6366f1'
  const radius = 20
  const circumference = 2 * Math.PI * radius
  const progress = (score / 100) * circumference

  return (
    <div className="relative flex items-center justify-center w-14 h-14">
      <svg className="absolute" width="56" height="56" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="28" cy="28" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
        <circle
          cx="28" cy="28" r={radius} fill="none" stroke={color} strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <span className="text-sm font-bold tabular-nums" style={{ color }}>{score}</span>
    </div>
  )
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent?: boolean }) {
  return (
    <div className={cn(
      "rounded-lg border p-4 space-y-1",
      accent && value > 0 && "border-red-500/20 bg-red-500/5"
    )}>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
    </div>
  )
}

function Section({
  title, icon, href, children,
}: {
  title: string; icon: React.ReactNode; href: string; children: React.ReactNode
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        <Link href={href} className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-0.5">
          View all <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
      {children}
    </section>
  )
}

function EmptyDashboard() {
  return (
    <div className="rounded-xl border-2 border-dashed p-10 text-center space-y-4">
      <div className="flex justify-center">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
          <Sparkles className="h-6 w-6 text-muted-foreground" />
        </div>
      </div>
      <div>
        <h2 className="font-semibold">Nothing is competing for your attention yet.</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Create your first task or load a demo workspace to see PRIORA in action.
        </p>
      </div>
      <div className="flex items-center justify-center gap-3">
        <Button asChild>
          <Link href="/tasks/new">Create First Task</Link>
        </Button>
        <LoadDemoButton />
      </div>
    </div>
  )
}
