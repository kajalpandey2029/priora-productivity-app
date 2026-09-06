import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { geminiService } from "@/lib/geminiService"
import { isToday } from "date-fns"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { question } = await request.json()
    if (!question || typeof question !== 'string') {
      return NextResponse.json({ error: "Invalid question" }, { status: 400 })
    }

    const userId = session.user.id

    // Fetch context data
    const [user, tasks] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, dailyAvailableMinutes: true },
      }),
      prisma.task.findMany({
        where: { userId, status: { in: ['TODO', 'IN_PROGRESS'] } },
        orderBy: { priorityScore: 'desc' },
        take: 20,
        select: {
          title: true, status: true, priorityScore: true,
          dueDate: true, estimatedMinutes: true, importance: true, impact: true,
        },
      }),
    ])

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

    const overdueCount = tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date()).length
    const todayCount = tasks.filter(t => t.dueDate && isToday(new Date(t.dueDate))).length

    const answer = await geminiService.askAssistant(question, {
      tasks: tasks.map(t => ({
        ...t,
        dueDate: t.dueDate ? t.dueDate.toISOString() : null,
      })),
      topTask: tasks[0]?.title || null,
      todayTaskCount: todayCount,
      overdueCount,
      availableMinutes: user.dailyAvailableMinutes,
      userName: user.name || 'User',
    })

    // Log the interaction
    await prisma.aIInteraction.create({
      data: {
        userId,
        type: 'ASSISTANT_CHAT',
        input: question,
        output: answer,
      },
    })

    return NextResponse.json({ answer })
  } catch (error) {
    console.error("AI chat error:", error)
    return NextResponse.json({ error: "Failed to get response" }, { status: 500 })
  }
}
