import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import Sidebar from "@/components/layout/Sidebar"
import { CommandPalette } from "@/components/CommandPalette"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  
  if (!session?.user?.id) {
    redirect("/auth/login")
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      onboardingCompleted: true,
      preferredPriorityMode: true,
      dailyAvailableMinutes: true,
    },
  })

  if (!user) {
    redirect("/auth/login")
  }

  if (!user.onboardingCompleted) {
    redirect("/onboarding")
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar user={user} />
      <main className="flex-1 overflow-y-auto">
        <div className="min-h-full">
          {children}
        </div>
      </main>
      <CommandPalette />
    </div>
  )
}
