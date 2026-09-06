"use client"

import { useState } from "react"
import { format } from "date-fns"
import { motion } from "framer-motion"
import { CheckCheck, AlertTriangle, Clock, Star, Calendar, Sparkles, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { cn, formatDate, formatMinutes, getCategoryColor, getCategoryIcon } from "@/lib/utils"
import Link from "next/link"

interface WeeklyReviewClientProps {
  userName: string
  completedCount: number
  completedTasks: Array<{ id: string; title: string; category: string; completedAt: string | null }>
  overdueCount: number
  overdueTasks: Array<{ id: string; title: string; dueDate: string }>
  totalFocusMinutes: number
  topCategory: string
  upcomingDeadlines: Array<{ id: string; title: string; dueDate: string; priorityScore: number }>
  weekStart: string
}

export function WeeklyReviewClient({
  userName, completedCount, completedTasks, overdueCount, overdueTasks,
  totalFocusMinutes, topCategory, upcomingDeadlines, weekStart,
}: WeeklyReviewClientProps) {
  const [aiInsight, setAiInsight] = useState("")
  const [isLoadingAI, setIsLoadingAI] = useState(false)

  const handleGetInsights = async () => {
    setIsLoadingAI(true)
    try {
      const response = await fetch('/api/ai/weekly-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completedCount, overdueCount, totalFocusMinutes, topCategory, userName, completionRate: completedCount > 0 ? 75 : 0 }),
      })
      const data = await response.json()
      setAiInsight(data.insight || "")
    } catch {
      setAiInsight("Unable to generate AI insights at this time.")
    } finally {
      setIsLoadingAI(false)
    }
  }

  const weekStr = format(new Date(weekStart), "MMM d, yyyy")

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Weekly Review</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Week of {weekStr}</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-lg border bg-card p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCheck className="h-3.5 w-3.5 text-green-500" />Completed
          </div>
          <p className="text-2xl font-bold">{completedCount}</p>
        </div>
        <div className={cn("rounded-lg border bg-card p-4 space-y-1", overdueCount > 0 && "border-red-500/20 bg-red-500/5")}>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="h-3.5 w-3.5 text-red-500" />Overdue
          </div>
          <p className="text-2xl font-bold">{overdueCount}</p>
        </div>
        <div className="rounded-lg border bg-card p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-purple-500" />Focus Time
          </div>
          <p className="text-2xl font-bold">{formatMinutes(totalFocusMinutes)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Star className="h-3.5 w-3.5 text-yellow-500" />Top Category
          </div>
          <p className="text-sm font-semibold">{topCategory}</p>
        </div>
      </div>

      {/* AI Insights */}
      <div className="rounded-lg border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Insights
          </h2>
          {!aiInsight && (
            <Button size="sm" variant="outline" onClick={handleGetInsights} disabled={isLoadingAI}>
              {isLoadingAI ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate
            </Button>
          )}
        </div>
        {aiInsight ? (
          <p className="text-sm text-muted-foreground">{aiInsight}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {completedCount === 0
              ? "Complete some tasks this week to see personalized insights."
              : "Click Generate to get AI-powered insights about your week."}
          </p>
        )}
      </div>

      {/* Completed Tasks */}
      {completedTasks.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-sm">Completed This Week</h2>
          <div className="space-y-1.5">
            {completedTasks.map(task => (
              <div key={task.id} className="flex items-center gap-3 py-1.5">
                <CheckCheck className="h-4 w-4 text-green-500 shrink-0" />
                <span className="text-sm text-muted-foreground line-through truncate">{task.title}</span>
                <span className={cn("text-xs px-1.5 py-0.5 rounded shrink-0", getCategoryColor(task.category))}>
                  {getCategoryIcon(task.category)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Separator />

      {/* Overdue */}
      {overdueTasks.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-sm text-red-500 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Needs Attention
          </h2>
          <div className="space-y-2">
            {overdueTasks.map(task => (
              <Link key={task.id} href={`/tasks/${task.id}`} className="flex items-center gap-3 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 hover:bg-red-500/10 transition-colors">
                <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                <span className="text-sm flex-1 truncate">{task.title}</span>
                <span className="text-xs text-red-500 shrink-0">Overdue: {formatDate(task.dueDate)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming */}
      {upcomingDeadlines.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-2">
            <Calendar className="h-4 w-4" /> Upcoming Deadlines
          </h2>
          <div className="space-y-2">
            {upcomingDeadlines.map(task => (
              <Link key={task.id} href={`/tasks/${task.id}`} className="flex items-center gap-3 rounded-lg border px-3 py-2 hover:bg-muted/50 transition-colors">
                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm flex-1 truncate">{task.title}</span>
                <span className="text-xs text-muted-foreground shrink-0">{formatDate(task.dueDate)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {completedCount === 0 && overdueCount === 0 && (
        <div className="text-center py-12 space-y-2">
          <Star className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="font-medium">No activity this week yet.</p>
          <p className="text-sm text-muted-foreground">Complete some tasks and record focus sessions to see your weekly review.</p>
        </div>
      )}
    </div>
  )
}
