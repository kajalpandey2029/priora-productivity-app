import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { NewTaskClient } from "./NewTaskClient"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "New Task" }

export default async function NewTaskPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const [projects, goals] = await Promise.all([
    prisma.project.findMany({
      where: { userId: session.user.id, status: { not: 'ARCHIVED' } },
      select: { id: true, title: true, color: true },
      orderBy: { title: 'asc' },
    }),
    prisma.goal.findMany({
      where: { userId: session.user.id, status: 'ACTIVE' },
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    }),
  ])

  return <NewTaskClient projects={projects} goals={goals} />
}
