"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Calendar, Clock, RefreshCw, Sparkles, Play, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn, formatMinutes, getPriorityBadgeColor } from "@/lib/utils"
import Link from "next/link"

interface Task {
  id: string; title: string; estimatedMinutes: number; priorityScore: number
  dueDate: string | null; importance: number; impact: number; category: string
}

interface ScheduledItem {
  taskId: string; title: string; startTime: string; endTime: string
  minutes: number; priorityScore: number; isBreak: boolean
}

function buildDailyPlan(tasks: Task[], availableMinutes: number, startHour = 9): ScheduledItem[] {
  const plan: ScheduledItem[] = []
  let current = startHour * 60 // minutes from midnight
  let remaining = availableMinutes

  const toTimeStr = (mins: number) => {
    const h = Math.floor(mins / 60)
    const m = mins % 60
    const ampm = h >= 12 ? 'PM' : 'AM'
    const hour = h > 12 ? h - 12 : h === 0 ? 12 : h
    return `${hour}:${String(m).padStart(2, '0')} ${ampm}`
  }

  // Sort by priority descending
  const sorted = [...tasks].sort((a, b) => b.priorityScore - a.priorityScore)

  for (const task of sorted) {
    if (remaining <= 0) break
    const mins = Math.min(task.estimatedMinutes, remaining)
    plan.push({
      taskId: task.id,
      title: task.title,
      startTime: toTimeStr(current),
      endTime: toTimeStr(current + mins),
      minutes: mins,
      priorityScore: task.priorityScore,
      isBreak: false,
    })
    current += mins
    remaining -= mins

    // Add break after 90 min of work if enough time
    const totalWork = plan.filter(p => !p.isBreak).reduce((s, p) => s + p.minutes, 0)
    if (totalWork % 90 === 0 && remaining > 15) {
      plan.push({ taskId: '', title: 'Break', startTime: toTimeStr(current), endTime: toTimeStr(current + 15), minutes: 15, priorityScore: 0, isBreak: true })
      current += 15
    }
  }

  return plan
}

export function PlannerClient({ tasks, dailyAvailableMinutes, userName }: {
  tasks: Task[]; dailyAvailableMinutes: number; userName: string
}) {
  const [availableMinutes, setAvailableMinutes] = useState(dailyAvailableMinutes)
  const [startHour, setStartHour] = useState(9)
  const [plan, setPlan] = useState<ScheduledItem[]>([])
  const [generated, setGenerated] = useState(false)
  const [aiExplanation, setAiExplanation] = useState("")
  const [isLoadingAI, setIsLoadingAI] = useState(false)

  const generatePlan = async () => {
    const newPlan = buildDailyPlan(tasks, availableMinutes, startHour)
    setPlan(newPlan)
    setGenerated(true)

    // Get AI explanation
    setIsLoadingAI(true)
    try {
      const planItems = newPlan.filter(p => !p.isBreak).map(p => ({
        time: p.startTime, task: p.title, minutes: p.minutes,
      }))
      const response = await fetch('/api/ai/explain-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planItems, availableMinutes, userName }),
      })
      const data = await response.json()
      setAiExplanation(data.explanation || "")
    } catch { setAiExplanation("") }
    finally { setIsLoadingAI(false) }
  }

  const totalWorkMinutes = plan.filter(p => !p.isBreak).reduce((s, p) => s + p.minutes, 0)

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Daily Planner</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Build a realistic schedule based on your priorities</p>
      </div>

      {/* Controls */}
      <div className="rounded-lg border bg-card p-4 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Available Time (minutes)</Label>
            <Input
              type="number" min={30} max={600} value={availableMinutes}
              onChange={e => setAvailableMinutes(parseInt(e.target.value) || 240)}
            />
            <p className="text-xs text-muted-foreground">{formatMinutes(availableMinutes)} available</p>
          </div>
          <div className="space-y-1.5">
            <Label>Start Time</Label>
            <Input
              type="time"
              value={`${String(startHour).padStart(2, '0')}:00`}
              onChange={e => setStartHour(parseInt(e.target.value.split(':')[0]))}
            />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''} available to schedule
          </p>
          <Button onClick={generatePlan} className="gap-2">
            {generated ? <RefreshCw className="h-4 w-4" /> : <Calendar className="h-4 w-4" />}
            {generated ? "Regenerate Plan" : "Generate Plan"}
          </Button>
        </div>
      </div>

      {/* Generated Plan */}
      {generated && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {/* AI Explanation */}
          {(aiExplanation || isLoadingAI) && (
            <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/3 px-4 py-3">
              <Sparkles className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <p className="text-sm text-muted-foreground">
                {isLoadingAI ? "Generating insights..." : aiExplanation}
              </p>
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatMinutes(totalWorkMinutes)} of work scheduled
            </span>
            <span>{plan.filter(p => !p.isBreak).length} tasks</span>
          </div>

          {/* Schedule */}
          <div className="space-y-2">
            {plan.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={cn(
                  "flex items-center gap-4 rounded-lg p-3",
                  item.isBreak
                    ? "bg-muted/30 text-muted-foreground"
                    : "border bg-card"
                )}
              >
                <div className="text-xs font-mono text-muted-foreground w-28 shrink-0">
                  {item.startTime} – {item.endTime}
                </div>
                {item.isBreak ? (
                  <span className="text-sm text-muted-foreground">☕ Break</span>
                ) : (
                  <>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">{item.minutes}m</span>
                      <span className={cn("priority-badge text-xs", getPriorityBadgeColor(item.priorityScore))}>
                        {item.priorityScore}
                      </span>
                      <Button size="icon" variant="ghost" className="h-6 w-6" asChild>
                        <Link href={`/focus?task=${item.taskId}`}>
                          <Play className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {tasks.length === 0 && (
        <div className="text-center py-12 space-y-2">
          <Calendar className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="font-medium">No tasks to schedule</p>
          <p className="text-sm text-muted-foreground">Add some tasks first, then generate your daily plan.</p>
          <Button asChild className="mt-2"><Link href="/tasks/new">Create Task</Link></Button>
        </div>
      )}
    </div>
  )
}
