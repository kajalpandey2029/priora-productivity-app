import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { geminiService } from "@/lib/geminiService"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const data = await request.json()
    const insight = await geminiService.generateWeeklyReview({
      completedCount: data.completedCount || 0,
      overdueCount: data.overdueCount || 0,
      totalFocusMinutes: data.totalFocusMinutes || 0,
      topCategory: data.topCategory || 'GENERAL',
      completionRate: data.completionRate || 0,
      biggestBlocker: data.biggestBlocker || null,
      userName: data.userName || 'User',
    })
    return NextResponse.json({ insight })
  } catch {
    return NextResponse.json({ insight: "" })
  }
}
