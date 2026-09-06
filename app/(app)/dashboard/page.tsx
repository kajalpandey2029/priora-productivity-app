import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { DashboardClient } from "./DashboardClient"
import { getGreeting, safeJsonParse } from "@/lib/utils"
import { getTopRecommendation, getAtRiskTasks, getQuickWins, generateStructuredExplanation, type PriorityFactors } from "@/lib/priorityEngine"
import { isToday } from "date-fns"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your intelligent task dashboard — what should you work on right now?",
}

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const userId = session.user.id

  const [user, tasks, recentCompleted] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        dailyAvailableMinutes: true,
        preferredPriorityMode: true,
      },
    }),
    prisma.task.findMany({
      where: { userId, status: { in: ['TODO', 'IN_PROGRESS'] } },
      orderBy: { priorityScore: 'desc' },
      include: {
        project: { select: { id: true, title: true, color: true } },
        goal: { select: { id: true, title: true } },
        dependedOnBy: { select: { taskId: true } },
      },
      take: 50,
    }),
    prisma.task.findMany({
      where: { userId, status: 'COMPLETED', completedAt: { gte: new Date(Date.now() - 7 * 86400000) } },
      orderBy: { completedAt: 'desc' },
      take: 5,
      select: { id: true, title: true, completedAt: true, priorityScore: true },
    }),
  ])

  if (!user) redirect("/auth/login")

  // Shape tasks for recommendation engine
  const tasksShaped = tasks.map(t => ({
    id: t.id,
    title: t.title,
    priorityScore: t.priorityScore,
    dueDate: t.dueDate,
    estimatedMinutes: t.estimatedMinutes,
    importance: t.importance,
    impact: t.impact,
    status: t.status,
    priorityFactors: safeJsonParse<PriorityFactors | null>(t.priorityFactors, null),
    project: t.project,
    goal: t.goal,
    description: t.description,
    category: t.category,
    dependedOnByCount: t.dependedOnBy.length,
  }))

  const topRecommendation = getTopRecommendation(tasksShaped)
  const atRiskTasks = getAtRiskTasks(tasksShaped).slice(0, 4)
  const quickWins = getQuickWins(tasksShaped)
  const dueTodayTasks = tasksShaped.filter(t => t.dueDate && isToday(new Date(t.dueDate)))
  const upcomingTasks = tasksShaped
    .filter(t => {
      if (!t.dueDate) return false
      const days = Math.ceil((new Date(t.dueDate).getTime() - Date.now()) / 86400000)
      return days > 0 && days <= 7
    })
    .slice(0, 5)

  const topExplanation = topRecommendation
    ? generateStructuredExplanation(topRecommendation, 1)
    : null

  const greeting = getGreeting(user.name)

  return (
    <DashboardClient
      greeting={greeting}
      topRecommendation={topRecommendation ? {
        ...topRecommendation,
        project: (topRecommendation as typeof tasksShaped[0]).project,
        goal: (topRecommendation as typeof tasksShaped[0]).goal,
        description: (topRecommendation as typeof tasksShaped[0]).description,
        category: (topRecommendation as typeof tasksShaped[0]).category,
      } : null}
      topExplanation={topExplanation}
      atRiskTasks={atRiskTasks}
      dueTodayTasks={dueTodayTasks}
      quickWins={quickWins}
      upcomingTasks={upcomingTasks}
      recentCompleted={recentCompleted.map(t => ({
        ...t,
        completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      }))}
      totalActive={tasks.length}
      dailyAvailableMinutes={user.dailyAvailableMinutes}
    />
  )
}
