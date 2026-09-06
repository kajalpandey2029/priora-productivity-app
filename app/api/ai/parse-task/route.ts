import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { geminiService } from "@/lib/geminiService"
import { format } from "date-fns"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { input } = await request.json()
    if (!input || typeof input !== 'string') {
      return NextResponse.json({ success: false, error: "Invalid input" }, { status: 400 })
    }

    const currentDate = format(new Date(), "yyyy-MM-dd")
    const result = await geminiService.parseTaskFromText(input, currentDate)

    if (result.success) {
      return NextResponse.json({ success: true, task: result.data })
    } else {
      return NextResponse.json({ success: false, error: result.error })
    }
  } catch {
    return NextResponse.json({ success: false, error: "Failed to parse task" }, { status: 500 })
  }
}
