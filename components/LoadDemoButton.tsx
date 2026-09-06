"use client"

import { useState, useTransition } from "react"
import { Database, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { loadDemoWorkspace } from "@/actions/users"
import { useToast } from "@/hooks/use-toast"

export function LoadDemoButton() {
  const [isPending, startTransition] = useTransition()
  const { toast } = useToast()

  const handleLoad = () => {
    startTransition(async () => {
      const result = await loadDemoWorkspace()
      if (result.success) {
        toast({
          title: "Demo workspace loaded!",
          description: "Explore 8 example tasks with priority scoring, projects, and dependencies.",
        })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  return (
    <Button variant="outline" onClick={handleLoad} disabled={isPending}>
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
      Load Demo Workspace
    </Button>
  )
}
