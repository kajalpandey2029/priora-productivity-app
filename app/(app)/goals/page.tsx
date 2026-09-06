import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { GoalsClient } from "./GoalsClient"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Goals" }
export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const goals = await prisma.goal.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      projects: { select: { id: true, title: true, color: true, status: true } },
      tasks: { select: { status: true } },
    },
  })

  const goalsData = goals.map(g => ({
    id: g.id,
    title: g.title,
    description: g.description,
    status: g.status,
    color: g.color,
    targetDate: g.targetDate ? g.targetDate.toISOString() : null,
    progress: g.progress,
    isDemo: g.isDemo,
    createdAt: g.createdAt.toISOString(),
    projectCount: g.projects.length,
    taskCount: g.tasks.length,
    completedCount: g.tasks.filter(t => t.status === 'COMPLETED').length,
    projects: g.projects.map(p => ({ id: p.id, title: p.title, color: p.color })),
  }))

  return <GoalsClient goals={goalsData} />
}
