"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const ProjectSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  color: z.string().default("#6366f1"),
  goalId: z.string().optional().nullable(),
  targetDate: z.string().optional().nullable(),
  status: z.string().default("ACTIVE"),
})

export async function createProject(data: z.input<typeof ProjectSchema>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const validated = ProjectSchema.safeParse(data)
  if (!validated.success) return { success: false, error: validated.error.errors[0]?.message }

  try {
    const project = await prisma.project.create({
      data: {
        userId: session.user.id,
        title: validated.data.title,
        description: validated.data.description,
        color: validated.data.color,
        goalId: validated.data.goalId || null,
        targetDate: validated.data.targetDate ? new Date(validated.data.targetDate) : null,
        status: validated.data.status,
      },
    })
    revalidatePath("/projects")
    return { success: true, projectId: project.id }
  } catch {
    return { success: false, error: "Failed to create project" }
  }
}

export async function updateProject(id: string, data: Partial<z.infer<typeof ProjectSchema>>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const existing = await prisma.project.findUnique({ where: { id, userId: session.user.id } })
    if (!existing) return { success: false, error: "Project not found" }

    await prisma.project.update({
      where: { id },
      data: {
        ...data,
        targetDate: data.targetDate !== undefined ? (data.targetDate ? new Date(data.targetDate) : null) : undefined,
        goalId: data.goalId !== undefined ? (data.goalId || null) : undefined,
      },
    })

    revalidatePath("/projects")
    revalidatePath(`/projects/${id}`)
    return { success: true }
  } catch {
    return { success: false, error: "Failed to update project" }
  }
}

export async function deleteProject(id: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    await prisma.project.delete({ where: { id, userId: session.user.id } })
    revalidatePath("/projects")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to delete project" }
  }
}

export async function archiveProject(id: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    await prisma.project.update({ where: { id, userId: session.user.id }, data: { status: "ARCHIVED" } })
    revalidatePath("/projects")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to archive project" }
  }
}
