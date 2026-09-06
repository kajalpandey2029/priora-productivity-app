import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { AnalyticsClient } from "./AnalyticsClient"
import type { Metadata } from "next"
import { startOfWeek, endOfWeek, subDays, format } from "date-fns"

export const metadata: Metadata = { title: "Analytics" }
export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const userId = session.user.id
  const now = new Date()
  const thirtyDaysAgo = subDays(now, 30)
  const sevenDaysAgo = subDays(now, 7)

  const [completedTasks, activeTasks, focusSessions, events] = await Promise.all([
    prisma.task.findMany({
      where: { userId, status: 'COMPLETED', completedAt: { gte: thirtyDaysAgo } },
      select: { id: true, completedAt: true, estimatedMinutes: true, category: true, priorityScore: true, createdAt: true },
      orderBy: { completedAt: 'asc' },
    }),
    prisma.task.findMany({
      where: { userId, status: { in: ['TODO', 'IN_PROGRESS'] } },
      select: { id: true, dueDate: true, status: true, category: true, priorityScore: true },
    }),
    prisma.focusSession.findMany({
      where: { userId, startedAt: { gte: thirtyDaysAgo } },
      select: { startedAt: true, durationMinutes: true, completed: true },
      orderBy: { startedAt: 'asc' },
    }),
    prisma.productivityEvent.findMany({
      where: { userId, createdAt: { gte: sevenDaysAgo } },
      select: { type: true, createdAt: true },
    }),
  ])

  // Completion trend (last 14 days)
  const completionTrend = Array.from({ length: 14 }, (_, i) => {
    const date = subDays(now, 13 - i)
    const dateStr = format(date, 'MMM d')
    const count = completedTasks.filter(t => {
      if (!t.completedAt) return false
      return format(new Date(t.completedAt), 'MMM d') === dateStr
    }).length
    return { date: dateStr, completed: count }
  })

  // Category distribution
  const allTasks = [...completedTasks, ...activeTasks]
  const categoryMap: Record<string, number> = {}
  allTasks.forEach(t => {
    const cat = t.category || 'GENERAL'
    categoryMap[cat] = (categoryMap[cat] || 0) + 1
  })
  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }))

  // Focus time trend
  const focusTrend = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(now, 6 - i)
    const dateStr = format(date, 'MMM d')
    const minutes = focusSessions
      .filter(s => format(new Date(s.startedAt), 'MMM d') === dateStr)
      .reduce((sum, s) => sum + s.durationMinutes, 0)
    return { date: dateStr, minutes }
  })

  const totalCompleted = completedTasks.length
  const totalFocusMinutes = focusSessions.reduce((s, f) => s + f.durationMinutes, 0)
  const overdueCount = activeTasks.filter(t => t.dueDate && new Date(t.dueDate) < now).length
  const completionRate = (completedTasks.length / Math.max(1, completedTasks.length + activeTasks.length)) * 100

  return (
    <AnalyticsClient
      completionTrend={completionTrend}
      categoryData={categoryData}
      focusTrend={focusTrend}
      totalCompleted={totalCompleted}
      totalFocusMinutes={totalFocusMinutes}
      overdueCount={overdueCount}
      completionRate={completionRate}
      totalActive={activeTasks.length}
    />
  )
}
