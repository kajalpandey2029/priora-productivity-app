import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { PlannerClient } from "./PlannerClient"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Daily Planner" }
export const dynamic = 'force-dynamic'

export default async function PlannerPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const [user, tasks] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, dailyAvailableMinutes: true, preferredWorkStyle: true },
    }),
    prisma.task.findMany({
      where: { userId: session.user.id, status: { in: ['TODO', 'IN_PROGRESS'] } },
      orderBy: { priorityScore: 'desc' },
      select: {
        id: true, title: true, estimatedMinutes: true, priorityScore: true,
        dueDate: true, importance: true, impact: true, category: true,
      },
      take: 20,
    }),
  ])

  if (!user) redirect("/auth/login")

  return (
    <PlannerClient
      tasks={tasks.map(t => ({ ...t, dueDate: t.dueDate?.toISOString() || null }))}
      dailyAvailableMinutes={user.dailyAvailableMinutes}
      userName={user.name || 'User'}
    />
  )
}
