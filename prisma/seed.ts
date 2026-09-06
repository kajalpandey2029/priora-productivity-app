import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding database...")

  // Clean existing demo data
  await prisma.notification.deleteMany()
  await prisma.productivityEvent.deleteMany()
  await prisma.focusSession.deleteMany()
  await prisma.dependency.deleteMany()
  await prisma.task.deleteMany()
  await prisma.project.deleteMany()
  await prisma.goal.deleteMany()
  await prisma.session.deleteMany()
  await prisma.account.deleteMany()
  await prisma.user.deleteMany({ where: { email: "demo@priora.app" } })

  const hashedPassword = await bcrypt.hash("password123", 10)

  // 1. Create Demo User
  const demoUser = await prisma.user.create({
    data: {
      name: "Alex Vance",
      email: "demo@priora.app",
      password: hashedPassword,
      image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=128&h=128&fit=crop&crop=face",
      timezone: "America/New_York",
      preferredWorkStyle: "BALANCED",
      preferredPriorityMode: "BALANCED",
      dailyAvailableMinutes: 240,
      onboardingCompleted: true,
      isDemo: true,
    },
  })

  console.log(`Created demo user: ${demoUser.email} (id: ${demoUser.id})`)

  // 2. Create Goals
  const goal1 = await prisma.goal.create({
    data: {
      userId: demoUser.id,
      title: "Launch PRIORA 1.0 to Market",
      description: "Ship the autonomous AI productivity copilot and onboard 500 active beta users.",
      targetDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // in 14 days
      status: "ACTIVE",
      progress: 65,
      color: "#6366f1",
      isDemo: true,
    },
  })

  const goal2 = await prisma.goal.create({
    data: {
      userId: demoUser.id,
      title: "Optimize Peak Deep Work Performance",
      description: "Sustain 4 hours of uninterrupted flow state daily with zero burnout.",
      targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: "ACTIVE",
      progress: 45,
      color: "#10b981",
      isDemo: true,
    },
  })

  const goal3 = await prisma.goal.create({
    data: {
      userId: demoUser.id,
      title: "Secure Enterprise Design Partners",
      description: "Close 3 pilot agreements with mid-market tech engineering teams.",
      targetDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      status: "ACTIVE",
      progress: 25,
      color: "#f59e0b",
      isDemo: true,
    },
  })

  // 3. Create Projects
  const proj1 = await prisma.project.create({
    data: {
      userId: demoUser.id,
      goalId: goal1.id,
      title: "Core Architecture & Deterministic Engine",
      description: "Priority scoring calculation, database migrations, and sub-second query performance.",
      status: "ACTIVE",
      color: "#6366f1",
      targetDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      isDemo: true,
    },
  })

  const proj2 = await prisma.project.create({
    data: {
      userId: demoUser.id,
      goalId: goal1.id,
      title: "Product Hunt & Launch Marketing",
      description: "Assets, high-converting interactive playground, and community announcements.",
      status: "ACTIVE",
      color: "#8b5cf6",
      targetDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
      isDemo: true,
    },
  })

  const proj3 = await prisma.project.create({
    data: {
      userId: demoUser.id,
      goalId: goal2.id,
      title: "Circadian Rhythm & Flow State Protocols",
      description: "Structured morning routines, micro-recovery sessions, and digital distraction blockers.",
      status: "ACTIVE",
      color: "#10b981",
      targetDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      isDemo: true,
    },
  })

  // 4. Create Tasks
  const task1 = await prisma.task.create({
    data: {
      userId: demoUser.id,
      projectId: proj1.id,
      goalId: goal1.id,
      title: "Refine priority score edge weighting algorithm",
      description: "Audit scoring weights when due dates are within 24 hours vs 72 hours under DEADLINE mode.",
      status: "IN_PROGRESS",
      dueDate: new Date(Date.now() + 12 * 60 * 60 * 1000), // today / in 12h
      estimatedMinutes: 45,
      importance: 5,
      impact: 5,
      category: "WORK",
      priorityScore: 94.5,
      priorityMode: "DEADLINE",
      isDemo: true,
    },
  })

  const task2 = await prisma.task.create({
    data: {
      userId: demoUser.id,
      projectId: proj1.id,
      goalId: goal1.id,
      title: "Benchmark SQLite database indexing for sub-10ms response",
      description: "Verify index usage on composite queries for (userId, status, priorityScore).",
      status: "TODO",
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
      estimatedMinutes: 60,
      importance: 4,
      impact: 5,
      category: "WORK",
      priorityScore: 88.2,
      priorityMode: "BALANCED",
      isDemo: true,
    },
  })

  const task3 = await prisma.task.create({
    data: {
      userId: demoUser.id,
      projectId: proj2.id,
      goalId: goal1.id,
      title: "Record 60-second PRIORA interactive feature walk-through",
      description: "Highlight the intelligent Priority Engine, Command Palette (Ctrl+K), and Focus Mode.",
      status: "TODO",
      dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000),
      estimatedMinutes: 90,
      importance: 4,
      impact: 4,
      category: "CREATIVE",
      priorityScore: 78.4,
      priorityMode: "BALANCED",
      isDemo: true,
    },
  })

  const task4 = await prisma.task.create({
    data: {
      userId: demoUser.id,
      projectId: proj3.id,
      goalId: goal2.id,
      title: "25-minute sunlight exposure and hydration protocol",
      description: "Kickstart circadian cortisol awakening response before first deep work block.",
      status: "COMPLETED",
      dueDate: new Date(Date.now() - 4 * 60 * 60 * 1000),
      estimatedMinutes: 25,
      importance: 4,
      impact: 3,
      category: "HEALTH",
      priorityScore: 65.0,
      priorityMode: "ENERGY",
      completedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      isDemo: true,
    },
  })

  const task5 = await prisma.task.create({
    data: {
      userId: demoUser.id,
      projectId: proj1.id,
      goalId: goal1.id,
      title: "Implement end-to-end Vitest suite for priority calculations",
      description: "Ensure test coverage over DEADLINE, IMPACT, QUICK_WINS, and BALANCED algorithms.",
      status: "COMPLETED",
      dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
      estimatedMinutes: 40,
      importance: 5,
      impact: 4,
      category: "WORK",
      priorityScore: 91.0,
      priorityMode: "BALANCED",
      completedAt: new Date(Date.now() - 20 * 60 * 60 * 1000),
      isDemo: true,
    },
  })

  const task6 = await prisma.task.create({
    data: {
      userId: demoUser.id,
      projectId: proj2.id,
      goalId: goal3.id,
      title: "Draft executive summary slide deck for design partner pilots",
      description: "Structure ROI metrics: 32% reduction in context switching and 4.2 hours saved per engineer/week.",
      status: "TODO",
      dueDate: new Date(Date.now() + 72 * 60 * 60 * 1000),
      estimatedMinutes: 60,
      importance: 5,
      impact: 5,
      category: "WORK",
      priorityScore: 84.0,
      priorityMode: "IMPACT",
      isDemo: true,
    },
  })

  // 5. Create Focus Sessions
  const now = new Date()
  await prisma.focusSession.createMany({
    data: [
      {
        userId: demoUser.id,
        taskId: task5.id,
        startedAt: new Date(now.getTime() - 22 * 60 * 60 * 1000),
        endedAt: new Date(now.getTime() - 21 * 60 * 60 * 1000 - 35 * 60 * 1000),
        durationMinutes: 25,
        targetMinutes: 25,
        completed: true,
        interruptions: 0,
        mode: "POMODORO",
      },
      {
        userId: demoUser.id,
        taskId: task1.id,
        startedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        endedAt: new Date(now.getTime() - 1 * 60 * 60 * 1000 - 15 * 60 * 1000),
        durationMinutes: 45,
        targetMinutes: 50,
        completed: true,
        interruptions: 1,
        mode: "DEEP",
      },
      {
        userId: demoUser.id,
        taskId: null,
        startedAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
        endedAt: new Date(now.getTime() - 47 * 60 * 60 * 1000 - 30 * 60 * 1000),
        durationMinutes: 30,
        targetMinutes: 30,
        completed: true,
        interruptions: 0,
        mode: "POMODORO",
      },
    ],
  })

  // 6. Productivity Events for Analytics
  await prisma.productivityEvent.createMany({
    data: [
      {
        userId: demoUser.id,
        taskId: task5.id,
        type: "TASK_COMPLETED",
        metadata: JSON.stringify({ priorityScore: 91.0, duration: 40 }),
        createdAt: new Date(now.getTime() - 20 * 60 * 60 * 1000),
      },
      {
        userId: demoUser.id,
        taskId: task4.id,
        type: "TASK_COMPLETED",
        metadata: JSON.stringify({ priorityScore: 65.0, duration: 25 }),
        createdAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      },
      {
        userId: demoUser.id,
        taskId: task1.id,
        type: "TASK_STARTED",
        metadata: JSON.stringify({ priorityScore: 94.5 }),
        createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      },
    ],
  })

  // 7. Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: demoUser.id,
        title: "High Priority Task Due Today",
        body: "'Refine priority score edge weighting algorithm' is due in less than 12 hours.",
        type: "URGENT",
        read: false,
        actionUrl: "/tasks",
      },
      {
        userId: demoUser.id,
        title: "Deep Work Session Recorded",
        body: "Great job! You maintained high focus for 45 minutes with only 1 interruption.",
        type: "SUCCESS",
        read: true,
        actionUrl: "/focus",
      },
      {
        userId: demoUser.id,
        title: "Weekly Review Ready",
        body: "Your weekly productivity synthesis and recommendations are ready for review.",
        type: "INFO",
        read: false,
        actionUrl: "/weekly-review",
      },
    ],
  })

  console.log("Seeding successfully completed!")
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
