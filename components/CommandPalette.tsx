"use client"

import { useState, useEffect, useRef, useTransition } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search, LayoutDashboard, CheckSquare, FolderKanban, Target,
  Calendar, Focus, BarChart3, Star, MessageSquare, Settings, Plus, Zap,
} from "lucide-react"
import { cn } from "@/lib/utils"

const commands = [
  { id: 'dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, href: '/dashboard', category: 'Navigate' },
  { id: 'tasks', label: 'Go to Tasks', icon: CheckSquare, href: '/tasks', category: 'Navigate' },
  { id: 'new-task', label: 'Create New Task', icon: Plus, href: '/tasks/new', category: 'Create' },
  { id: 'projects', label: 'Go to Projects', icon: FolderKanban, href: '/projects', category: 'Navigate' },
  { id: 'goals', label: 'Go to Goals', icon: Target, href: '/goals', category: 'Navigate' },
  { id: 'planner', label: 'Go to Daily Planner', icon: Calendar, href: '/planner', category: 'Navigate' },
  { id: 'focus', label: 'Start Focus Session', icon: Focus, href: '/focus', category: 'Actions' },
  { id: 'analytics', label: 'View Analytics', icon: BarChart3, href: '/analytics', category: 'Navigate' },
  { id: 'weekly-review', label: 'Weekly Review', icon: Star, href: '/weekly-review', category: 'Navigate' },
  { id: 'assistant', label: 'AI Assistant', icon: MessageSquare, href: '/assistant', category: 'Navigate' },
  { id: 'settings', label: 'Settings', icon: Settings, href: '/settings', category: 'Navigate' },
]

export function CommandPalette() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(o => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 10)
      setQuery("")
      setSelected(0)
    }
  }, [open])

  const filtered = query
    ? commands.filter(c =>
        c.label.toLowerCase().includes(query.toLowerCase()) ||
        c.category.toLowerCase().includes(query.toLowerCase())
      )
    : commands

  useEffect(() => { setSelected(0) }, [query])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, filtered.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)) }
    if (e.key === 'Enter' && filtered[selected]) {
      router.push(filtered[selected].href)
      setOpen(false)
    }
  }

  const execute = (href: string) => {
    router.push(href)
    setOpen(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[20vh]"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.97, opacity: 0, y: -8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="bg-background rounded-xl border shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Search Input */}
            <div className="flex items-center gap-2 px-4 py-3 border-b">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a command or search..."
                className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
              />
              <kbd className="text-xs bg-muted px-1.5 py-0.5 rounded border font-mono text-muted-foreground">ESC</kbd>
            </div>

            {/* Commands */}
            <div className="max-h-72 overflow-y-auto py-1">
              {filtered.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No commands found</p>
              ) : (
                filtered.map((cmd, i) => (
                  <button
                    key={cmd.id}
                    onClick={() => execute(cmd.href)}
                    onMouseEnter={() => setSelected(i)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors",
                      selected === i ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"
                    )}
                  >
                    <cmd.icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{cmd.label}</span>
                    <span className="text-xs text-muted-foreground">{cmd.category}</span>
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="border-t px-4 py-2 flex items-center gap-3 text-xs text-muted-foreground">
              <span><kbd className="font-mono">↑↓</kbd> navigate</span>
              <span><kbd className="font-mono">↵</kbd> select</span>
              <span className="ml-auto flex items-center gap-1">
                <Zap className="h-3 w-3" /> PRIORA
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
