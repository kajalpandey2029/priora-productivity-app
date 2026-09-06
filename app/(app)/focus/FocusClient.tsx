"use client"

import { useState, useEffect, useRef, useCallback, useTransition } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Play, Pause, StopCircle, CheckCheck, Timer, Zap, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { startFocusSession, endFocusSession } from "@/actions/focus"
import { completeTask } from "@/actions/tasks"
import { useToast } from "@/hooks/use-toast"
import { cn, formatDate, getPriorityBadgeColor } from "@/lib/utils"

interface Task {
  id: string; title: string; description: string | null
  priorityScore: number; estimatedMinutes: number; dueDate: string | null; status: string
}

type TimerMode = 'idle' | 'running' | 'paused' | 'completed'
type SessionMode = '25' | '50' | 'custom'

const SESSION_MODES: { label: string; value: SessionMode; minutes: number }[] = [
  { label: '25 min (Pomodoro)', value: '25', minutes: 25 },
  { label: '50 min (Deep Work)', value: '50', minutes: 50 },
  { label: 'Custom', value: 'custom', minutes: 45 },
]

export function FocusClient({ tasks, preselectedTask }: { tasks: Task[]; preselectedTask: Task | null }) {
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [selectedTask, setSelectedTask] = useState<Task | null>(preselectedTask || (tasks[0] || null))
  const [sessionMode, setSessionMode] = useState<SessionMode>('25')
  const [customMinutes, setCustomMinutes] = useState(45)
  const [timerState, setTimerState] = useState<TimerMode>('idle')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [totalSeconds, setTotalSeconds] = useState(25 * 60)
  const [interruptions, setInterruptions] = useState(0)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout>()

  const targetMinutes = sessionMode === '25' ? 25 : sessionMode === '50' ? 50 : customMinutes

  useEffect(() => {
    const secs = targetMinutes * 60
    setSecondsLeft(secs)
    setTotalSeconds(secs)
  }, [targetMinutes])

  const tick = useCallback(() => {
    setSecondsLeft(s => {
      if (s <= 1) {
        clearInterval(intervalRef.current)
        setTimerState('completed')
        return 0
      }
      setElapsedSeconds(e => e + 1)
      return s - 1
    })
  }, [])

  const handleStart = () => {
    startTransition(async () => {
      const result = await startFocusSession(
        selectedTask?.id || null,
        targetMinutes,
        sessionMode === '25' ? 'POMODORO' : 'DEEP'
      )
      if (result.success) {
        setSessionId(result.sessionId!)
        setTimerState('running')
        setElapsedSeconds(0)
        intervalRef.current = setInterval(tick, 1000)
      }
    })
  }

  const handlePause = () => {
    clearInterval(intervalRef.current)
    setTimerState('paused')
    setInterruptions(i => i + 1)
  }

  const handleResume = () => {
    setTimerState('running')
    intervalRef.current = setInterval(tick, 1000)
  }

  const handleStop = () => {
    clearInterval(intervalRef.current)
    if (sessionId) {
      startTransition(async () => {
        await endFocusSession(sessionId, Math.floor(elapsedSeconds / 60), false, interruptions)
      })
    }
    setTimerState('idle')
    setSecondsLeft(totalSeconds)
    setElapsedSeconds(0)
    setSessionId(null)
    setInterruptions(0)
  }

  const handleComplete = () => {
    clearInterval(intervalRef.current)
    if (sessionId) {
      startTransition(async () => {
        await endFocusSession(sessionId, Math.round(elapsedSeconds / 60), true, interruptions)
        if (selectedTask) {
          await completeTask(selectedTask.id)
        }
      })
    }
    setTimerState('idle')
    setSecondsLeft(totalSeconds)
    setElapsedSeconds(0)
    setSessionId(null)
    toast({ title: "Focus session complete! 🎉", description: selectedTask ? "Task marked as completed." : "Great work!" })
  }

  useEffect(() => {
    if (timerState === 'completed' && sessionId) {
      startTransition(async () => {
        await endFocusSession(sessionId, targetMinutes, true, interruptions)
      })
      toast({ title: "Timer complete!", description: "Time to take a break. 🎉" })
    }
    return () => clearInterval(intervalRef.current)
  }, [timerState])

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const progress = ((totalSeconds - secondsLeft) / totalSeconds) * 100

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Focus Mode</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Deep work starts here. Minimize distractions.</p>
      </div>

      {/* Task Selector */}
      {timerState === 'idle' && (
        <div className="space-y-3">
          <label className="text-sm font-medium">Working on</label>
          <Select
            value={selectedTask?.id || 'none'}
            onValueChange={v => setSelectedTask(tasks.find(t => t.id === v) || null)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose a task..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No specific task</SelectItem>
              {tasks.map(t => (
                <SelectItem key={t.id} value={t.id}>
                  [{t.priorityScore}] {t.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedTask && (
            <div className="rounded-lg border p-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge className={cn("text-xs", getPriorityBadgeColor(selectedTask.priorityScore))}>
                  Priority {selectedTask.priorityScore}
                </Badge>
              </div>
              <p className="font-medium text-sm">{selectedTask.title}</p>
              {selectedTask.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">{selectedTask.description}</p>
              )}
              {selectedTask.dueDate && (
                <p className="text-xs text-muted-foreground">Due {formatDate(selectedTask.dueDate)}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Session Mode */}
      {timerState === 'idle' && (
        <div className="space-y-3">
          <label className="text-sm font-medium">Session Length</label>
          <div className="flex gap-2">
            {SESSION_MODES.map(mode => (
              <button
                key={mode.value}
                onClick={() => setSessionMode(mode.value)}
                className={cn(
                  "flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-all",
                  sessionMode === mode.value ? "border-primary bg-primary/5 text-primary" : "text-muted-foreground hover:bg-muted/50"
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>
          {sessionMode === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="range" min={10} max={120} value={customMinutes}
                onChange={e => setCustomMinutes(parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="text-sm font-medium w-16">{customMinutes} min</span>
            </div>
          )}
        </div>
      )}

      {/* Timer Display */}
      <div className="text-center space-y-6">
        <motion.div
          className="relative mx-auto w-48 h-48"
          animate={timerState === 'running' ? { scale: [1, 1.01, 1] } : {}}
          transition={{ repeat: Infinity, duration: 4 }}
        >
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--muted))" strokeWidth="4" />
            <circle
              cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--primary))" strokeWidth="4"
              strokeDasharray={`${2 * Math.PI * 46}`}
              strokeDashoffset={`${2 * Math.PI * 46 * (1 - progress / 100)}`}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.5s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold tabular-nums font-mono">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </span>
            {timerState !== 'idle' && selectedTask && (
              <span className="text-xs text-muted-foreground mt-1 px-4 text-center line-clamp-1">{selectedTask.title}</span>
            )}
          </div>
        </motion.div>

        {interruptions > 0 && (
          <p className="text-xs text-muted-foreground">{interruptions} interruption{interruptions !== 1 ? 's' : ''}</p>
        )}

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          {timerState === 'idle' && (
            <Button size="lg" onClick={handleStart} disabled={isPending} className="gap-2 px-8">
              <Play className="h-5 w-5" />
              Start Focus
            </Button>
          )}
          {timerState === 'running' && (
            <>
              <Button variant="outline" size="lg" onClick={handlePause}>
                <Pause className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="lg" onClick={handleStop}>
                <StopCircle className="h-5 w-5" />
              </Button>
              {selectedTask && (
                <Button size="lg" onClick={handleComplete} className="gap-2">
                  <CheckCheck className="h-5 w-5" />
                  Complete Task
                </Button>
              )}
            </>
          )}
          {timerState === 'paused' && (
            <>
              <Button size="lg" onClick={handleResume} className="gap-2">
                <Play className="h-5 w-5" />
                Resume
              </Button>
              <Button variant="outline" size="lg" onClick={handleStop}>
                <StopCircle className="h-5 w-5" />
              </Button>
            </>
          )}
          {timerState === 'completed' && (
            <div className="space-y-3 text-center">
              <p className="text-lg font-semibold text-green-600 dark:text-green-400">Session complete! 🎉</p>
              <div className="flex gap-2 justify-center">
                {selectedTask && (
                  <Button onClick={handleComplete} className="gap-2">
                    <CheckCheck className="h-4 w-4" />
                    Mark Task Complete
                  </Button>
                )}
                <Button variant="outline" onClick={handleStop}>Start New Session</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
