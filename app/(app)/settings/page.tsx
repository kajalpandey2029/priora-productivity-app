import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { SettingsClient } from "./SettingsClient"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Settings" }
export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth/login")

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      dailyAvailableMinutes: true,
      preferredPriorityMode: true,
      preferredWorkStyle: true,
      timezone: true,
    },
  })

  if (!user) redirect("/auth/login")
  return (
    <SettingsClient
      user={{
        ...user,
        weekStartsOn: 1,
        notificationsEnabled: true,
        focusRemindersEnabled: true,
      }}
    />
  )
}
