"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { z } from "zod"

const OnboardingSchema = z.object({
  name: z.string().min(1).max(100),
  dailyAvailableMinutes: z.number().int().min(30).max(600).default(240),
  preferredWorkStyle: z.string().default("BALANCED"),
  preferredPriorityMode: z.string().default("BALANCED"),
  firstGoalTitle: z.string().optional(),
})

export async function completeOnboarding(data: z.infer<typeof OnboardingSchema>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const validated = OnboardingSchema.safeParse(data)
  if (!validated.success) return { success: false, error: validated.error.errors[0]?.message }

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: validated.data.name,
        dailyAvailableMinutes: validated.data.dailyAvailableMinutes,
        preferredWorkStyle: validated.data.preferredWorkStyle,
        preferredPriorityMode: validated.data.preferredPriorityMode,
        onboardingCompleted: true,
      },
    })

    if (validated.data.firstGoalTitle) {
      await prisma.goal.create({
        data: {
          userId: session.user.id,
          title: validated.data.firstGoalTitle,
          status: "ACTIVE",
        },
      })
    }

    revalidatePath("/")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to save onboarding data" }
  }
}

const RegisterSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

export async function registerUser(data: z.infer<typeof RegisterSchema>) {
  const validated = RegisterSchema.safeParse(data)
  if (!validated.success) return { success: false, error: validated.error.errors[0]?.message }

  const { name, email, password } = validated.data

  try {
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return { success: false, error: "An account with this email already exists" }

    const hashedPassword = await bcrypt.hash(password, 12)

    await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    })

    return { success: true }
  } catch {
    return { success: false, error: "Failed to create account" }
  }
}

export async function updateUserSettings(data: {
  name?: string
  dailyAvailableMinutes?: number
  preferredWorkStyle?: string
  preferredPriorityMode?: string
  timezone?: string
}) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data,
    })

    revalidatePath("/settings")
    revalidatePath("/")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to update settings" }
  }
}

export async function loadDemoWorkspace() {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const userId = session.user.id

  try {
    // Clean up any existing demo data
    await prisma.task.deleteMany({ where: { userId, isDemo: true } })
    await prisma.project.deleteMany({ where: { userId, isDemo: true } })
    await prisma.goal.deleteMany({ where: { userId, isDemo: true } })

    const now = new Date()
    const dayMs = 86400000

    // Create demo goal
    const goal = await prisma.goal.create({
      data: {
        userId,
        title: "Launch Personal Portfolio",
        description: "Build and launch a professional portfolio website showcasing my projects",
        targetDate: new Date(now.getTime() + 30 * dayMs),
        status: "ACTIVE",
        color: "#6366f1",
        isDemo: true,
      },
    })

    // Create demo projects
    const project1 = await prisma.project.create({
      data: {
        userId,
        goalId: goal.id,
        title: "Portfolio Website",
        description: "Design and develop the portfolio website",
        color: "#6366f1",
        targetDate: new Date(now.getTime() + 25 * dayMs),
        status: "ACTIVE",
        isDemo: true,
      },
    })

    const project2 = await prisma.project.create({
      data: {
        userId,
        title: "ML Course Project",
        description: "Complete the machine learning course final project",
        color: "#f59e0b",
        targetDate: new Date(now.getTime() + 7 * dayMs),
        status: "ACTIVE",
        isDemo: true,
      },
    })

    // Create demo tasks
    const tasks = await Promise.all([
      prisma.task.create({ data: { userId, projectId: project2.id, title: "Complete ML Assignment", description: "Finish the neural network classification task", dueDate: new Date(now.getTime() + 1 * dayMs), estimatedMinutes: 120, importance: 5, impact: 4, category: "LEARNING", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 2 * dayMs) } }),
      prisma.task.create({ data: { userId, projectId: project2.id, title: "Write ML Project Report", description: "Document the methodology and results", dueDate: new Date(now.getTime() + 3 * dayMs), estimatedMinutes: 90, importance: 4, impact: 4, category: "LEARNING", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 1 * dayMs) } }),
      prisma.task.create({ data: { userId, projectId: project1.id, title: "Design Portfolio Layout", description: "Create wireframes and choose color scheme", dueDate: new Date(now.getTime() + 5 * dayMs), estimatedMinutes: 60, importance: 4, impact: 5, category: "CREATIVE", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 5 * dayMs) } }),
      prisma.task.create({ data: { userId, projectId: project1.id, title: "Write About Me Section", description: "Craft compelling bio and skills summary", dueDate: new Date(now.getTime() + 8 * dayMs), estimatedMinutes: 45, importance: 3, impact: 4, category: "CREATIVE", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 3 * dayMs) } }),
      prisma.task.create({ data: { userId, title: "Review DSA Chapter 5", description: "Complete practice problems on dynamic programming", dueDate: new Date(now.getTime() - 1 * dayMs), estimatedMinutes: 60, importance: 4, impact: 3, category: "LEARNING", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 4 * dayMs) } }),
      prisma.task.create({ data: { userId, title: "Email Professor About Extension", description: "Ask for deadline extension on the research paper", dueDate: new Date(), estimatedMinutes: 15, importance: 5, impact: 5, category: "WORK", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 1 * dayMs) } }),
      prisma.task.create({ data: { userId, title: "30-min Morning Run", description: "Maintain exercise routine", estimatedMinutes: 30, importance: 3, impact: 4, category: "HEALTH", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 6 * dayMs) } }),
      prisma.task.create({ data: { userId, projectId: project1.id, title: "Deploy Portfolio to Vercel", description: "Set up hosting and deploy final website", dueDate: new Date(now.getTime() + 20 * dayMs), estimatedMinutes: 60, importance: 4, impact: 5, category: "WORK", status: "TODO", isDemo: true, lastActivityAt: new Date(now.getTime() - 7 * dayMs) } }),
    ])

    // Add dependency: Write Report depends on Complete Assignment
    await prisma.dependency.create({
      data: { taskId: tasks[1].id, dependsOnTaskId: tasks[0].id },
    })

    // Add dependency: Deploy depends on Design Layout
    await prisma.dependency.create({
      data: { taskId: tasks[7].id, dependsOnTaskId: tasks[2].id },
    })

    // Calculate priority scores for all demo tasks
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (user) {
      for (const task of tasks) {
        const { calculatePriority } = await import('@/lib/priorityEngine')
        const factors = calculatePriority(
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
          },
          {
            dailyAvailableMinutes: user.dailyAvailableMinutes,
            priorityMode: user.preferredPriorityMode as import('@/lib/priorityEngine').PriorityMode,
          }
        )
        await prisma.task.update({
          where: { id: task.id },
          data: { priorityScore: factors.finalScore, priorityFactors: JSON.stringify(factors) },
        })
      }
    }

    revalidatePath("/")
    revalidatePath("/dashboard")
    revalidatePath("/tasks")
    return { success: true }
  } catch (error) {
    console.error("Demo workspace error:", error)
    return { success: false, error: "Failed to load demo workspace" }
  }
}

export async function clearDemoWorkspace() {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const userId = session.user.id

  try {
    await prisma.task.deleteMany({ where: { userId, isDemo: true } })
    await prisma.project.deleteMany({ where: { userId, isDemo: true } })
    await prisma.goal.deleteMany({ where: { userId, isDemo: true } })

    revalidatePath("/")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to clear demo data" }
  }
}

export async function exportUserData() {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const userId = session.user.id

  const [user, tasks, projects, goals, focusSessions] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true, createdAt: true, dailyAvailableMinutes: true, preferredPriorityMode: true, preferredWorkStyle: true } }),
    prisma.task.findMany({ where: { userId }, select: { title: true, description: true, status: true, dueDate: true, estimatedMinutes: true, importance: true, impact: true, category: true, priorityScore: true, createdAt: true, completedAt: true } }),
    prisma.project.findMany({ where: { userId }, select: { title: true, description: true, status: true, color: true, targetDate: true, createdAt: true } }),
    prisma.goal.findMany({ where: { userId }, select: { title: true, description: true, status: true, progress: true, targetDate: true, createdAt: true } }),
    prisma.focusSession.findMany({ where: { userId }, select: { startedAt: true, endedAt: true, durationMinutes: true, completed: true, mode: true } }),
  ])

  return {
    success: true,
    data: {
      exportedAt: new Date().toISOString(),
      user,
      tasks,
      projects,
      goals,
      focusSessions,
    },
  }
}

export async function deleteAccount() {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  const userId = session.user.id

  try {
    await prisma.notification.deleteMany({ where: { userId } })
    await prisma.productivityEvent.deleteMany({ where: { userId } })
    await prisma.focusSession.deleteMany({ where: { userId } })
    await prisma.task.deleteMany({ where: { userId } })
    await prisma.project.deleteMany({ where: { userId } })
    await prisma.goal.deleteMany({ where: { userId } })
    await prisma.aIInteraction.deleteMany({ where: { userId } })
    await prisma.session.deleteMany({ where: { userId } })
    await prisma.account.deleteMany({ where: { userId } })
    await prisma.user.delete({ where: { id: userId } })

    return { success: true }
  } catch (error) {
    console.error("Failed to delete account:", error)
    return { success: false, error: "Failed to delete account" }
  }
}

