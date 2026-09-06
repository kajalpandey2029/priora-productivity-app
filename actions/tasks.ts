"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { calculatePriority, type PriorityMode } from "@/lib/priorityEngine"
import { z } from "zod"

// ─── Schemas ──────────────────────────────────────────────────────────────────

const TaskCreateSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  estimatedMinutes: z.number().int().min(5).max(480).default(30),
  importance: z.number().int().min(1).max(5).default(3),
  impact: z.number().int().min(1).max(5).default(3),
  category: z.string().default("GENERAL"),
  projectId: z.string().optional().nullable(),
  goalId: z.string().optional().nullable(),
  status: z.string().default("TODO"),
})

const TaskUpdateSchema = TaskCreateSchema.partial().extend({
  id: z.string(),
})

// ─── Helper: Recalculate priority ────────────────────────────────────────────

async function recalculateTaskPriority(taskId: string, userId: string) {
  const [task, user, deps] = await Promise.all([
    prisma.task.findUnique({ where: { id: taskId, userId } }),
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.dependency.findMany({ where: { taskId }, include: { dependsOnTask: true } }),
  ])

  if (!task || !user) return null

  // Get tasks that depend on this task
  const dependedOnBy = await prisma.dependency.findMany({
    where: { dependsOnTaskId: taskId },
    include: { task: true },
  })

  const priorityFactors = calculatePriority(
    {
      id: task.id,
      title: task.title,
      dueDate: task.dueDate,
      estimatedMinutes: task.estimatedMinutes,
      importance: task.importance,
      impact: task.impact,
      status: task.status,
      createdAt: task.createdAt,
      lastActivityAt: task.lastActivityAt,
      startedAt: task.startedAt,
      dependsOnIds: deps.map(d => d.dependsOnTaskId),
      dependedOnByIds: dependedOnBy.map(d => d.taskId),
      dependedOnByScores: dependedOnBy.map(d => d.task.priorityScore),
    },
    {
      dailyAvailableMinutes: user.dailyAvailableMinutes,
      priorityMode: user.preferredPriorityMode as PriorityMode,
    }
  )

  await prisma.task.update({
    where: { id: taskId },
    data: {
      priorityScore: priorityFactors.finalScore,
      priorityFactors: JSON.stringify(priorityFactors),
    },
  })

  return priorityFactors
}

// ─── Actions ──────────────────────────────────────────────────────────────────

export async function createTask(data: z.infer<typeof TaskCreateSchema>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const validated = TaskCreateSchema.safeParse(data)
  if (!validated.success) {
    return { success: false, error: validated.error.errors[0]?.message || "Invalid data" }
  }

  const { title, description, dueDate, estimatedMinutes, importance, impact, category, projectId, goalId, status } = validated.data

  try {
    const task = await prisma.task.create({
      data: {
        userId: session.user.id,
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        estimatedMinutes,
        importance,
        impact,
        category,
        projectId: projectId || null,
        goalId: goalId || null,
        status,
        priorityMode: (await prisma.user.findUnique({ where: { id: session.user.id } }))?.preferredPriorityMode || "BALANCED",
      },
    })

    // Calculate initial priority score
    await recalculateTaskPriority(task.id, session.user.id)

    // Log event
    await prisma.productivityEvent.create({
      data: {
        userId: session.user.id,
        taskId: task.id,
        type: "TASK_CREATED",
      },
    })

    revalidatePath("/")
    revalidatePath("/tasks")
    revalidatePath("/dashboard")
    
    return { success: true, taskId: task.id }
  } catch (error) {
    console.error("createTask error:", error)
    return { success: false, error: "Failed to create task" }
  }
}

export async function updateTask(data: z.infer<typeof TaskUpdateSchema>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const validated = TaskUpdateSchema.safeParse(data)
  if (!validated.success) {
    return { success: false, error: validated.error.errors[0]?.message || "Invalid data" }
  }

  const { id, dueDate, ...rest } = validated.data

  try {
    // Verify ownership
    const existing = await prisma.task.findUnique({ where: { id, userId: session.user.id } })
    if (!existing) return { success: false, error: "Task not found" }

    await prisma.task.update({
      where: { id },
      data: {
        ...rest,
        dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
        lastActivityAt: new Date(),
      },
    })

    await recalculateTaskPriority(id, session.user.id)

    revalidatePath("/")
    revalidatePath("/tasks")
    revalidatePath(`/tasks/${id}`)

    return { success: true }
  } catch (error) {
    console.error("updateTask error:", error)
    return { success: false, error: "Failed to update task" }
  }
}

export async function completeTask(taskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const task = await prisma.task.findUnique({ where: { id: taskId, userId: session.user.id } })
    if (!task) return { success: false, error: "Task not found" }

    await prisma.task.update({
      where: { id: taskId },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        lastActivityAt: new Date(),
        priorityScore: 0,
      },
    })

    await prisma.productivityEvent.create({
      data: {
        userId: session.user.id,
        taskId,
        type: "TASK_COMPLETED",
        metadata: JSON.stringify({ completedAt: new Date().toISOString() }),
      },
    })

    // Update project progress if applicable
    if (task.projectId) {
      await updateProjectProgress(task.projectId)
    }

    revalidatePath("/")
    revalidatePath("/tasks")
    revalidatePath("/dashboard")

    return { success: true }
  } catch (error) {
    console.error("completeTask error:", error)
    return { success: false, error: "Failed to complete task" }
  }
}

export async function startTask(taskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const task = await prisma.task.findUnique({ where: { id: taskId, userId: session.user.id } })
    if (!task) return { success: false, error: "Task not found" }

    await prisma.task.update({
      where: { id: taskId },
      data: {
        status: "IN_PROGRESS",
        startedAt: task.startedAt || new Date(),
        lastActivityAt: new Date(),
      },
    })

    await prisma.productivityEvent.create({
      data: {
        userId: session.user.id,
        taskId,
        type: "TASK_STARTED",
      },
    })

    revalidatePath("/")
    revalidatePath("/tasks")

    return { success: true }
  } catch (error) {
    return { success: false, error: "Failed to start task" }
  }
}

export async function deleteTask(taskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const task = await prisma.task.findUnique({ where: { id: taskId, userId: session.user.id } })
    if (!task) return { success: false, error: "Task not found" }

    await prisma.task.delete({ where: { id: taskId } })

    revalidatePath("/")
    revalidatePath("/tasks")

    return { success: true }
  } catch (error) {
    return { success: false, error: "Failed to delete task" }
  }
}

export async function reopenTask(taskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const task = await prisma.task.findUnique({ where: { id: taskId, userId: session.user.id } })
    if (!task) return { success: false, error: "Task not found" }

    await prisma.task.update({
      where: { id: taskId },
      data: {
        status: "TODO",
        completedAt: null,
        lastActivityAt: new Date(),
      },
    })

    await recalculateTaskPriority(taskId, session.user.id)

    revalidatePath("/")
    revalidatePath("/tasks")

    return { success: true }
  } catch (error) {
    return { success: false, error: "Failed to reopen task" }
  }
}

export async function cancelTask(taskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    await prisma.task.update({
      where: { id: taskId, userId: session.user.id },
      data: { status: "CANCELLED", lastActivityAt: new Date() },
    })

    await prisma.productivityEvent.create({
      data: {
        userId: session.user.id,
        taskId,
        type: "TASK_CANCELLED",
      },
    })

    revalidatePath("/tasks")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to cancel task" }
  }
}

export async function addDependency(taskId: string, dependsOnTaskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  if (taskId === dependsOnTaskId) {
    return { success: false, error: "A task cannot depend on itself" }
  }

  try {
    // Check both tasks belong to user
    const [task, dep] = await Promise.all([
      prisma.task.findUnique({ where: { id: taskId, userId: session.user.id } }),
      prisma.task.findUnique({ where: { id: dependsOnTaskId, userId: session.user.id } }),
    ])
    
    if (!task || !dep) return { success: false, error: "Task not found" }

    // Circular dependency check: would adding this dependency create a cycle?
    const wouldCreateCycle = await checkCircularDependency(taskId, dependsOnTaskId)
    if (wouldCreateCycle) {
      return { success: false, error: "This would create a circular dependency" }
    }

    await prisma.dependency.create({
      data: { taskId, dependsOnTaskId },
    })

    // Recalculate priority for the blocking task
    await recalculateTaskPriority(dependsOnTaskId, session.user.id)

    revalidatePath("/tasks")
    revalidatePath(`/tasks/${taskId}`)

    return { success: true }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : ''
    if (msg.includes('Unique constraint')) {
      return { success: false, error: "This dependency already exists" }
    }
    return { success: false, error: "Failed to add dependency" }
  }
}

export async function removeDependency(taskId: string, dependsOnTaskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    await prisma.dependency.deleteMany({
      where: { taskId, dependsOnTaskId },
    })

    revalidatePath("/tasks")
    revalidatePath(`/tasks/${taskId}`)

    return { success: true }
  } catch {
    return { success: false, error: "Failed to remove dependency" }
  }
}

/**
 * Check if adding taskId → dependsOnId would create a cycle.
 * BFS through dependency graph.
 */
async function checkCircularDependency(taskId: string, potentialDepId: string): Promise<boolean> {
  const visited = new Set<string>()
  const queue = [potentialDepId]

  while (queue.length > 0) {
    const current = queue.shift()!
    if (current === taskId) return true
    if (visited.has(current)) continue
    visited.add(current)

    const deps = await prisma.dependency.findMany({
      where: { dependsOnTaskId: current },
      select: { taskId: true },
    })
    queue.push(...deps.map(d => d.taskId))
  }

  return false
}

async function updateProjectProgress(projectId: string) {
  const tasks = await prisma.task.findMany({
    where: { projectId },
    select: { status: true },
  })
  
  const total = tasks.length
  const completed = tasks.filter(t => t.status === 'COMPLETED').length
  const progress = total > 0 ? (completed / total) * 100 : 0

  await prisma.project.update({
    where: { id: projectId },
    data: {
      status: progress === 100 ? 'COMPLETED' : 'ACTIVE',
    },
  })
}

// ─── Bulk recalculate all tasks for a user ───────────────────────────────────

export async function recalculateAllPriorities() {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const userId = session.user.id

  const tasks = await prisma.task.findMany({
    where: { userId, status: { in: ['TODO', 'IN_PROGRESS'] } },
    select: { id: true },
  })

  await Promise.all(tasks.map(t => recalculateTaskPriority(t.id, userId)))

  revalidatePath("/")
  revalidatePath("/tasks")

  return { success: true, count: tasks.length }
}
