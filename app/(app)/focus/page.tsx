import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { FocusClient } from "./FocusClient"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Focus Mode" }
export const dynamic = 'force-dynamic'

export default async function FocusPage({
  searchParams,
}: {
  searchParams: Promise<{ task?: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const resolvedParams = await searchParams

  const tasks = await prisma.task.findMany({
    where: { userId: session.user.id, status: { in: ['TODO', 'IN_PROGRESS'] } },
    orderBy: { priorityScore: 'desc' },
    select: { id: true, title: true, description: true, priorityScore: true, estimatedMinutes: true, dueDate: true, status: true },
    take: 20,
  })

  const preselectedTask = resolvedParams?.task
    ? tasks.find(t => t.id === resolvedParams.task) || null
    : null

  return (
    <FocusClient
      tasks={tasks.map(t => ({ ...t, dueDate: t.dueDate?.toISOString() || null }))}
      preselectedTask={preselectedTask ? { ...preselectedTask, dueDate: preselectedTask.dueDate?.toISOString() || null } : null}
    />
  )
}
