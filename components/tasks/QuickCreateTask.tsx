"use client"

import { useState, useTransition } from "react"
import { Plus, Sparkles, Loader2, Check } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { createTask } from "@/actions/tasks"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

export function QuickCreateTask() {
  const [value, setValue] = useState("")
  const [isPending, startTransition] = useTransition()
  const [success, setSuccess] = useState(false)
  const { toast } = useToast()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return

    startTransition(async () => {
      const result = await createTask({
        title: value.trim(),
        estimatedMinutes: 30,
        importance: 3,
        impact: 3,
        category: "GENERAL",
        status: "TODO",
      })

      if (result.success) {
        setSuccess(true)
        setValue("")
        toast({ title: "Task created", description: "Priority score calculated automatically." })
        setTimeout(() => setSuccess(false), 2000)
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <Input
          id="quick-create-task"
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="Quick add task... (or use AI with /ai prefix)"
          className="pr-8"
          disabled={isPending}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2">
          <Sparkles className="h-3.5 w-3.5 text-muted-foreground/50" />
        </div>
      </div>
      <Button type="submit" size="sm" disabled={isPending || !value.trim()}>
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : success ? (
          <Check className="h-4 w-4" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
        <span className="sr-only">Add task</span>
      </Button>
    </form>
  )
}
