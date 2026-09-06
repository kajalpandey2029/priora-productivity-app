import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { ProjectsClient } from "./ProjectsClient"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Projects" }
export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const projects = await prisma.project.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      goal: { select: { id: true, title: true } },
      tasks: {
        select: { status: true, priorityScore: true },
      },
    },
  })

  const goals = await prisma.goal.findMany({
    where: { userId: session.user.id, status: 'ACTIVE' },
    select: { id: true, title: true },
    orderBy: { title: 'asc' },
  })

  const projectsData = projects.map(p => ({
    id: p.id,
    title: p.title,
    description: p.description,
    status: p.status,
    color: p.color,
    targetDate: p.targetDate ? p.targetDate.toISOString() : null,
    goal: p.goal,
    isDemo: p.isDemo,
    createdAt: p.createdAt.toISOString(),
    taskCount: p.tasks.length,
    completedCount: p.tasks.filter(t => t.status === 'COMPLETED').length,
    avgPriority: p.tasks.length > 0
      ? Math.round(p.tasks.filter(t => t.status !== 'COMPLETED').reduce((s, t) => s + t.priorityScore, 0) / p.tasks.filter(t => t.status !== 'COMPLETED').length || 0)
      : 0,
  }))

  return <ProjectsClient projects={projectsData} goals={goals} />
}
