import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { TasksClient } from "./TasksClient"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Tasks" }
export const dynamic = 'force-dynamic'

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; sort?: string; project?: string; status?: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const resolvedParams = await searchParams

  const userId = session.user.id
  const filter = resolvedParams?.filter
  const sort = resolvedParams?.sort || 'priority'
  const projectFilter = resolvedParams?.project
  const statusFilter = resolvedParams?.status

  const where: Record<string, unknown> = { userId }

  if (statusFilter) {
    where.status = statusFilter
  } else if (filter === 'completed') {
    where.status = 'COMPLETED'
  } else if (filter === 'at-risk') {
    where.status = { in: ['TODO', 'IN_PROGRESS'] }
  } else if (filter !== 'all') {
    where.status = { in: ['TODO', 'IN_PROGRESS'] }
  }

  if (projectFilter) where.projectId = projectFilter

  const orderBy: Record<string, string>[] = []
  if (sort === 'priority') orderBy.push({ priorityScore: 'desc' })
  else if (sort === 'due') orderBy.push({ dueDate: 'asc' })
  else if (sort === 'importance') orderBy.push({ importance: 'desc' })
  else if (sort === 'impact') orderBy.push({ impact: 'desc' })
  else if (sort === 'created') orderBy.push({ createdAt: 'desc' })
  else if (sort === 'effort') orderBy.push({ estimatedMinutes: 'asc' })

  const [tasks, projects, goals] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy,
      include: {
        project: { select: { id: true, title: true, color: true } },
        goal: { select: { id: true, title: true } },
        dependsOn: { include: { dependsOnTask: { select: { id: true, title: true, status: true } } } },
        dependedOnBy: { select: { taskId: true } },
      },
    }),
    prisma.project.findMany({
      where: { userId, status: { not: 'ARCHIVED' } },
      select: { id: true, title: true, color: true },
      orderBy: { title: 'asc' },
    }),
    prisma.goal.findMany({
      where: { userId, status: 'ACTIVE' },
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    }),
  ])

  const tasksData = tasks.map(t => ({
    ...t,
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    startedAt: t.startedAt ? t.startedAt.toISOString() : null,
    lastActivityAt: t.lastActivityAt.toISOString(),
  }))

  return (
    <TasksClient
      tasks={tasksData}
      projects={projects}
      goals={goals}
      currentFilter={filter || 'active'}
      currentSort={sort}
    />
  )
}
