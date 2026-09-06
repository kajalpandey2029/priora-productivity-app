import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { WeeklyReviewClient } from "./WeeklyReviewClient"
import type { Metadata } from "next"
import { startOfWeek, endOfWeek, subWeeks, format } from "date-fns"

export const metadata: Metadata = { title: "Weekly Review" }
export const dynamic = 'force-dynamic'

export default async function WeeklyReviewPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const userId = session.user.id
  const now = new Date()
  const weekStart = startOfWeek(now, { weekStartsOn: 1 })
  const lastWeekStart = subWeeks(weekStart, 1)

  const [user, completedThisWeek, overdueNow, focusSessions, upcomingDeadlines] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, dailyAvailableMinutes: true } }),
    prisma.task.findMany({
      where: { userId, status: 'COMPLETED', completedAt: { gte: weekStart } },
      select: { id: true, title: true, category: true, priorityScore: true, completedAt: true },
    }),
    prisma.task.findMany({
      where: { userId, status: { in: ['TODO', 'IN_PROGRESS'] }, dueDate: { lt: now } },
      select: { id: true, title: true, dueDate: true, priorityScore: true },
      orderBy: { priorityScore: 'desc' },
      take: 5,
    }),
    prisma.focusSession.findMany({
      where: { userId, startedAt: { gte: weekStart } },
      select: { durationMinutes: true, completed: true },
    }),
    prisma.task.findMany({
      where: { userId, status: { in: ['TODO', 'IN_PROGRESS'] }, dueDate: { gte: now, lte: new Date(now.getTime() + 7 * 86400000) } },
      select: { id: true, title: true, dueDate: true, priorityScore: true },
      orderBy: { dueDate: 'asc' },
      take: 5,
    }),
  ])

  const totalFocusMinutes = focusSessions.reduce((s, f) => s + f.durationMinutes, 0)

  const categoryMap: Record<string, number> = {}
  completedThisWeek.forEach(t => {
    const cat = t.category || 'GENERAL'
    categoryMap[cat] = (categoryMap[cat] || 0) + 1
  })
  const topCategory = Object.entries(categoryMap).sort(([, a], [, b]) => b - a)[0]?.[0] || 'GENERAL'

  return (
    <WeeklyReviewClient
      userName={user?.name || 'User'}
      completedCount={completedThisWeek.length}
      completedTasks={completedThisWeek.map(t => ({
        ...t, completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      }))}
      overdueCount={overdueNow.length}
      overdueTasks={overdueNow.map(t => ({ ...t, dueDate: t.dueDate!.toISOString() }))}
      totalFocusMinutes={totalFocusMinutes}
      topCategory={topCategory}
      upcomingDeadlines={upcomingDeadlines.map(t => ({ ...t, dueDate: t.dueDate!.toISOString() }))}
      weekStart={weekStart.toISOString()}
    />
  )
}
