import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { geminiService } from "@/lib/geminiService"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const { plan, availableMinutes, userName } = await request.json()
    const explanation = await geminiService.explainDailyPlan(plan, availableMinutes, userName)
    return NextResponse.json({ explanation })
  } catch {
    return NextResponse.json({ explanation: "" })
  }
}
