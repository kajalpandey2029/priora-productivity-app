"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const GoalSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  color: z.string().default("#6366f1"),
  targetDate: z.string().optional().nullable(),
  status: z.string().default("ACTIVE"),
})

export async function createGoal(data: z.input<typeof GoalSchema>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const validated = GoalSchema.safeParse(data)
  if (!validated.success) return { success: false, error: validated.error.errors[0]?.message }

  try {
    const goal = await prisma.goal.create({
      data: {
        userId: session.user.id,
        title: validated.data.title,
        description: validated.data.description,
        color: validated.data.color,
        targetDate: validated.data.targetDate ? new Date(validated.data.targetDate) : null,
        status: validated.data.status,
      },
    })
    revalidatePath("/goals")
    return { success: true, goalId: goal.id }
  } catch {
    return { success: false, error: "Failed to create goal" }
  }
}

export async function updateGoal(id: string, data: Partial<z.infer<typeof GoalSchema>>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const existing = await prisma.goal.findUnique({ where: { id, userId: session.user.id } })
    if (!existing) return { success: false, error: "Goal not found" }

    await prisma.goal.update({
      where: { id },
      data: {
        ...data,
        targetDate: data.targetDate !== undefined ? (data.targetDate ? new Date(data.targetDate) : null) : undefined,
      },
    })

    revalidatePath("/goals")
    revalidatePath(`/goals/${id}`)
    return { success: true }
  } catch {
    return { success: false, error: "Failed to update goal" }
  }
}

export async function deleteGoal(id: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    await prisma.goal.delete({ where: { id, userId: session.user.id } })
    revalidatePath("/goals")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to delete goal" }
  }
}

export async function updateGoalProgress(goalId: string) {
  const session = await auth()
  if (!session?.user?.id) return

  const tasks = await prisma.task.findMany({
    where: { goalId, userId: session.user.id },
    select: { status: true },
  })
  
  const total = tasks.length
  const completed = tasks.filter(t => t.status === 'COMPLETED').length
  const progress = total > 0 ? (completed / total) * 100 : 0

  await prisma.goal.update({
    where: { id: goalId },
    data: { progress },
  })
}
