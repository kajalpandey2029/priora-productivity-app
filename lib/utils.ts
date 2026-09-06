import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, formatDistanceToNow, isToday, isTomorrow, isPast, differenceInDays } from "date-fns"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return 'No date'
  const d = new Date(date)
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  return format(d, 'MMM d, yyyy')
}

export function formatDateRelative(date: Date | string | null | undefined): string {
  if (!date) return 'No date'
  const d = new Date(date)
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  if (isPast(d)) return `${formatDistanceToNow(d)} ago`
  return `in ${formatDistanceToNow(d)}`
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
}

export function getDeadlineStatus(dueDate: Date | string | null | undefined): {
  label: string
  color: string
  urgent: boolean
} {
  if (!dueDate) return { label: 'No deadline', color: 'text-muted-foreground', urgent: false }
  const d = new Date(dueDate)
  const daysUntil = differenceInDays(d, new Date())
  
  if (isPast(d) && !isToday(d)) return { label: 'Overdue', color: 'text-red-500', urgent: true }
  if (isToday(d)) return { label: 'Due today', color: 'text-orange-500', urgent: true }
  if (isTomorrow(d)) return { label: 'Due tomorrow', color: 'text-yellow-500', urgent: true }
  if (daysUntil <= 3) return { label: `Due in ${daysUntil} days`, color: 'text-yellow-400', urgent: false }
  return { label: formatDate(d), color: 'text-muted-foreground', urgent: false }
}

export function getPriorityColor(score: number): string {
  if (score >= 80) return 'text-red-500'
  if (score >= 60) return 'text-orange-500'
  if (score >= 40) return 'text-yellow-500'
  return 'text-muted-foreground'
}

export function getPriorityBadgeColor(score: number): string {
  if (score >= 80) return 'bg-red-500/10 text-red-500 border-red-500/20'
  if (score >= 60) return 'bg-orange-500/10 text-orange-500 border-orange-500/20'
  if (score >= 40) return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
  return 'bg-muted text-muted-foreground border-border'
}

export function getImportanceLabel(value: number): string {
  const labels = ['', 'Very Low', 'Low', 'Medium', 'High', 'Critical']
  return labels[value] || 'Unknown'
}

export function getImpactLabel(value: number): string {
  const labels = ['', 'Minimal', 'Low', 'Moderate', 'High', 'Transformative']
  return labels[value] || 'Unknown'
}

export function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    WORK: 'bg-blue-500/10 text-blue-500',
    PERSONAL: 'bg-green-500/10 text-green-500',
    LEARNING: 'bg-purple-500/10 text-purple-500',
    HEALTH: 'bg-pink-500/10 text-pink-500',
    CREATIVE: 'bg-yellow-500/10 text-yellow-500',
    GENERAL: 'bg-gray-500/10 text-gray-500',
  }
  return colors[category] || colors.GENERAL
}

export function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    WORK: '💼',
    PERSONAL: '🏠',
    LEARNING: '📚',
    HEALTH: '💪',
    CREATIVE: '🎨',
    GENERAL: '📋',
  }
  return icons[category] || icons.GENERAL
}

export function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback
  try {
    return JSON.parse(str) as T
  } catch {
    return fallback
  }
}

export function getGreeting(name: string | null | undefined): string {
  const hour = new Date().getHours()
  const firstName = name?.split(' ')[0] || 'there'
  if (hour < 12) return `Good morning, ${firstName}.`
  if (hour < 17) return `Good afternoon, ${firstName}.`
  return `Good evening, ${firstName}.`
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9)
}
