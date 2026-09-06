"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function startFocusSession(taskId: string | null, targetMinutes: number, mode: string) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const focusSession = await prisma.focusSession.create({
      data: {
        userId: session.user.id,
        taskId: taskId || null,
        targetMinutes,
        mode,
        startedAt: new Date(),
      },
    })

    if (taskId) {
      await prisma.task.update({
        where: { id: taskId, userId: session.user.id },
        data: { status: "IN_PROGRESS", startedAt: new Date(), lastActivityAt: new Date() },
      })
      await prisma.productivityEvent.create({
        data: { userId: session.user.id, taskId, type: "FOCUS_STARTED" },
      })
    }

    revalidatePath("/focus")
    return { success: true, sessionId: focusSession.id }
  } catch {
    return { success: false, error: "Failed to start focus session" }
  }
}

export async function endFocusSession(
  sessionId: string,
  durationMinutes: number,
  completed: boolean,
  interruptions: number
) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: "Unauthorized" }

  try {
    const focusSession = await prisma.focusSession.findUnique({
      where: { id: sessionId, userId: session.user.id },
    })
    if (!focusSession) return { success: false, error: "Session not found" }

    await prisma.focusSession.update({
      where: { id: sessionId },
      data: {
        endedAt: new Date(),
        durationMinutes,
        completed,
        interruptions,
      },
    })

    if (focusSession.taskId) {
      await prisma.productivityEvent.create({
        data: {
          userId: session.user.id,
          taskId: focusSession.taskId,
          type: "FOCUS_COMPLETED",
          metadata: JSON.stringify({ durationMinutes, completed, interruptions }),
        },
      })
    }

    revalidatePath("/focus")
    revalidatePath("/analytics")
    return { success: true }
  } catch {
    return { success: false, error: "Failed to end focus session" }
  }
}
