/**
 * PRIORA Priority Engine
 * 
 * Deterministic, pure, testable priority scoring system.
 * The engine is the single source of truth for task prioritization.
 * AI may explain scores but NEVER calculate them.
 * 
 * Output: Priority score 0–100
 */

import { differenceInDays, differenceInHours, isPast, isToday } from 'date-fns'

// ─── Types ────────────────────────────────────────────────────────────────────

export type PriorityMode =
  | 'BALANCED'
  | 'DEADLINE_FIRST'
  | 'IMPACT_FIRST'
  | 'QUICK_WINS'
  | 'DEEP_WORK'
  | 'SURVIVAL'

export interface TaskInput {
  id: string
  title: string
  dueDate: Date | null
  estimatedMinutes: number
  importance: number   // 1–5
  impact: number       // 1–5
  status: string
  createdAt: Date
  lastActivityAt: Date
  startedAt: Date | null
  dependsOnIds?: string[]   // tasks this depends on
  dependedOnByIds?: string[] // tasks that depend on this one
  dependedOnByScores?: number[] // priority scores of tasks that depend on this
}

export interface UserContext {
  dailyAvailableMinutes: number
  priorityMode: PriorityMode
  currentTaskLoad?: number  // total estimated minutes of active tasks
}

export interface PriorityFactors {
  deadlineUrgency: number    // 0–100
  importance: number          // 0–100
  impact: number              // 0–100
  effortEfficiency: number    // 0–100
  staleness: number           // 0–100
  dependencyImpact: number    // 0–30 (additive modifier)
  overloadPenalty: number     // 0–20 (subtractive modifier)
  finalScore: number          // 0–100
  mode: PriorityMode
  explanationFactors: ExplanationFactor[]
}

export interface ExplanationFactor {
  factor: string
  value: number
  weight: number
  contribution: number
  description: string
}

// ─── Mode Weights ─────────────────────────────────────────────────────────────

const MODE_WEIGHTS: Record<PriorityMode, {
  deadlineUrgency: number
  importance: number
  impact: number
  effortEfficiency: number
  staleness: number
}> = {
  BALANCED: {
    deadlineUrgency: 0.35,
    importance: 0.25,
    impact: 0.20,
    effortEfficiency: 0.10,
    staleness: 0.10,
  },
  DEADLINE_FIRST: {
    deadlineUrgency: 0.55,
    importance: 0.20,
    impact: 0.15,
    effortEfficiency: 0.05,
    staleness: 0.05,
  },
  IMPACT_FIRST: {
    deadlineUrgency: 0.20,
    importance: 0.20,
    impact: 0.45,
    effortEfficiency: 0.10,
    staleness: 0.05,
  },
  QUICK_WINS: {
    deadlineUrgency: 0.25,
    importance: 0.20,
    impact: 0.20,
    effortEfficiency: 0.30,
    staleness: 0.05,
  },
  DEEP_WORK: {
    deadlineUrgency: 0.20,
    importance: 0.25,
    impact: 0.40,
    effortEfficiency: 0.05, // Penalizes very short tasks
    staleness: 0.10,
  },
  SURVIVAL: {
    deadlineUrgency: 0.60,
    importance: 0.25,
    impact: 0.10,
    effortEfficiency: 0.03,
    staleness: 0.02,
  },
}

// ─── Core Factor Calculators ──────────────────────────────────────────────────

/**
 * Calculate deadline urgency score (0–100)
 * Overdue tasks score very high, no-deadline tasks score 0
 */
export function calculateDeadlineUrgency(dueDate: Date | null): number {
  if (!dueDate) return 10 // Small baseline for no-deadline tasks

  const now = new Date()
  const hoursUntil = differenceInHours(dueDate, now)
  const daysUntil = differenceInDays(dueDate, now)

  // Overdue
  if (hoursUntil < 0) {
    const hoursOverdue = Math.abs(hoursUntil)
    // Cap overdue bonus at 100, scale aggressively
    return Math.min(100, 95 + Math.min(5, hoursOverdue / 24))
  }

  // Due within next 2 hours
  if (hoursUntil < 2) return 93

  // Due today
  if (isToday(dueDate)) return Math.max(75, 90 - hoursUntil * 2)

  // Due tomorrow
  if (daysUntil === 1) return 70

  // Due within 2 days
  if (daysUntil === 2) return 60

  // Due within 3 days
  if (daysUntil === 3) return 50

  // Due within a week
  if (daysUntil <= 7) return Math.max(30, 50 - (daysUntil - 3) * 5)

  // Due within 2 weeks
  if (daysUntil <= 14) return Math.max(15, 30 - (daysUntil - 7) * 2)

  // Due within a month
  if (daysUntil <= 30) return Math.max(5, 15 - (daysUntil - 14))

  // Far future
  return Math.max(0, 5 - Math.floor(daysUntil / 30))
}

/**
 * Normalize importance/impact (1–5 scale) to 0–100
 */
export function normalizeImportance(value: number): number {
  const clamped = Math.max(1, Math.min(5, value))
  return ((clamped - 1) / 4) * 100
}

export function normalizeImpact(value: number): number {
  const clamped = Math.max(1, Math.min(5, value))
  return ((clamped - 1) / 4) * 100
}

/**
 * Calculate effort efficiency (0–100)
 * Rewards tasks with high value/effort ratio
 * Quick Wins mode gives bonus to short tasks
 * Deep Work mode gives bonus to longer tasks
 */
export function calculateEffortEfficiency(
  estimatedMinutes: number,
  importance: number,
  impact: number,
  mode: PriorityMode
): number {
  const value = (importance + impact) / 2 // 1–5

  // Base efficiency: value per hour of work
  const hours = Math.max(0.1, estimatedMinutes / 60)
  const valuePerHour = value / hours

  // Normalize: sweet spot is ~1.5 value per hour (90-min for value=2.25)
  let efficiency = Math.min(100, valuePerHour * 30)

  // Mode-specific adjustments
  if (mode === 'QUICK_WINS') {
    // Bonus for tasks under 30 min
    if (estimatedMinutes <= 15) efficiency = Math.min(100, efficiency * 1.4)
    else if (estimatedMinutes <= 30) efficiency = Math.min(100, efficiency * 1.2)
    else if (estimatedMinutes > 120) efficiency *= 0.7
  } else if (mode === 'DEEP_WORK') {
    // Bonus for tasks over 45 min
    if (estimatedMinutes >= 90) efficiency = Math.min(100, efficiency * 1.3)
    else if (estimatedMinutes >= 45) efficiency = Math.min(100, efficiency * 1.1)
    else if (estimatedMinutes < 20) efficiency *= 0.6
  }

  return Math.max(0, Math.min(100, efficiency))
}

/**
 * Calculate staleness score (0–100)
 * Tasks untouched for longer periods get more attention
 */
export function calculateStaleness(
  createdAt: Date,
  lastActivityAt: Date,
  status: string
): number {
  if (status === 'IN_PROGRESS') return 20 // Already being worked on

  const now = new Date()
  const daysSinceActivity = differenceInDays(now, lastActivityAt)
  const daysSinceCreation = differenceInDays(now, createdAt)

  // Use the more recent of creation and last activity
  const daysInactive = Math.min(daysSinceActivity, daysSinceCreation)

  if (daysInactive === 0) return 5
  if (daysInactive === 1) return 10
  if (daysInactive <= 3) return 20
  if (daysInactive <= 7) return 35
  if (daysInactive <= 14) return 55
  if (daysInactive <= 30) return 70
  if (daysInactive <= 60) return 85
  return Math.min(100, 85 + (daysInactive - 60) / 10)
}

/**
 * Calculate dependency impact modifier (-5 to +30)
 * A task that blocks many important tasks gets a priority boost
 */
export function calculateDependencyImpact(
  dependedOnByIds: string[],
  dependedOnByScores: number[],
  dependsOnIds: string[]
): number {
  // Boost if this task blocks others
  const blockingCount = dependedOnByIds.length
  if (blockingCount === 0) return 0

  // Weight by the priority of tasks that depend on this one
  const avgBlockedScore = dependedOnByScores.length > 0
    ? dependedOnByScores.reduce((a, b) => a + b, 0) / dependedOnByScores.length
    : 50

  // Boost: up to +30 for blocking many high-priority tasks
  const blockingBoost = Math.min(30, blockingCount * 5 + (avgBlockedScore / 100) * 10)

  return Math.min(30, blockingBoost)
}

/**
 * Calculate overload penalty (0–20)
 * If user has too many high-priority tasks, reduce minor ones
 */
export function calculateOverloadPenalty(
  currentTaskLoad: number,
  dailyAvailableMinutes: number,
  taskEstimatedMinutes: number
): number {
  if (currentTaskLoad <= dailyAvailableMinutes) return 0

  // Overloaded: penalize tasks that would exceed capacity
  const overloadRatio = currentTaskLoad / dailyAvailableMinutes
  if (overloadRatio < 1.2) return 5
  if (overloadRatio < 1.5) return 10
  if (overloadRatio < 2.0) return 15
  return 20
}

// ─── Main Priority Calculator ─────────────────────────────────────────────────

/**
 * Calculate the final deterministic priority score for a task.
 * This is the core of PRIORA.
 */
export function calculatePriority(
  task: TaskInput,
  userContext: UserContext
): PriorityFactors {
  const mode = userContext.priorityMode
  const weights = MODE_WEIGHTS[mode]

  // Calculate individual factors
  const deadlineUrgency = calculateDeadlineUrgency(task.dueDate)
  const importance = normalizeImportance(task.importance)
  const impact = normalizeImpact(task.impact)
  const effortEfficiency = calculateEffortEfficiency(
    task.estimatedMinutes,
    task.importance,
    task.impact,
    mode
  )
  const staleness = calculateStaleness(task.createdAt, task.lastActivityAt, task.status)

  // Weighted base score
  const baseScore =
    deadlineUrgency * weights.deadlineUrgency +
    importance * weights.importance +
    impact * weights.impact +
    effortEfficiency * weights.effortEfficiency +
    staleness * weights.staleness

  // Dependency and overload modifiers
  const dependencyImpact = calculateDependencyImpact(
    task.dependedOnByIds || [],
    task.dependedOnByScores || [],
    task.dependsOnIds || []
  )

  const overloadPenalty = calculateOverloadPenalty(
    userContext.currentTaskLoad || 0,
    userContext.dailyAvailableMinutes,
    task.estimatedMinutes
  )

  // Final score: base + dependency boost - overload penalty, clamped to 0–100
  const rawFinal = baseScore + dependencyImpact - overloadPenalty
  const finalScore = Math.round(Math.max(0, Math.min(100, rawFinal)))

  // Build explanation factors
  const explanationFactors: ExplanationFactor[] = [
    {
      factor: 'Deadline Urgency',
      value: Math.round(deadlineUrgency),
      weight: weights.deadlineUrgency,
      contribution: Math.round(deadlineUrgency * weights.deadlineUrgency),
      description: getDeadlineDescription(task.dueDate),
    },
    {
      factor: 'Importance',
      value: Math.round(importance),
      weight: weights.importance,
      contribution: Math.round(importance * weights.importance),
      description: getImportanceDescription(task.importance),
    },
    {
      factor: 'Impact',
      value: Math.round(impact),
      weight: weights.impact,
      contribution: Math.round(impact * weights.impact),
      description: getImpactDescription(task.impact),
    },
    {
      factor: 'Effort Efficiency',
      value: Math.round(effortEfficiency),
      weight: weights.effortEfficiency,
      contribution: Math.round(effortEfficiency * weights.effortEfficiency),
      description: getEffortDescription(task.estimatedMinutes, effortEfficiency),
    },
    {
      factor: 'Staleness',
      value: Math.round(staleness),
      weight: weights.staleness,
      contribution: Math.round(staleness * weights.staleness),
      description: getStalenessDescription(task.lastActivityAt),
    },
  ]

  if (dependencyImpact > 0) {
    explanationFactors.push({
      factor: 'Dependency Impact',
      value: Math.round(dependencyImpact),
      weight: 1,
      contribution: Math.round(dependencyImpact),
      description: `Blocks ${task.dependedOnByIds?.length || 0} other task(s)`,
    })
  }

  if (overloadPenalty > 0) {
    explanationFactors.push({
      factor: 'Overload Penalty',
      value: -Math.round(overloadPenalty),
      weight: 1,
      contribution: -Math.round(overloadPenalty),
      description: 'Workload exceeds daily capacity',
    })
  }

  return {
    deadlineUrgency: Math.round(deadlineUrgency),
    importance: Math.round(importance),
    impact: Math.round(impact),
    effortEfficiency: Math.round(effortEfficiency),
    staleness: Math.round(staleness),
    dependencyImpact: Math.round(dependencyImpact),
    overloadPenalty: Math.round(overloadPenalty),
    finalScore,
    mode,
    explanationFactors,
  }
}

// ─── Description Helpers ──────────────────────────────────────────────────────

function getDeadlineDescription(dueDate: Date | null): string {
  if (!dueDate) return 'No deadline set'
  const daysUntil = differenceInDays(dueDate, new Date())
  if (isPast(dueDate) && !isToday(dueDate)) return `Overdue by ${Math.abs(daysUntil)} day(s)`
  if (isToday(dueDate)) return 'Due today'
  if (daysUntil === 1) return 'Due tomorrow'
  if (daysUntil <= 7) return `Due in ${daysUntil} days`
  return `Due ${daysUntil} days from now`
}

function getImportanceDescription(importance: number): string {
  const labels = ['', 'Very low', 'Low', 'Medium', 'High', 'Critical']
  return `Importance: ${labels[importance] || 'Unknown'}`
}

function getImpactDescription(impact: number): string {
  const labels = ['', 'Minimal', 'Low', 'Moderate', 'High', 'Transformative']
  return `Impact: ${labels[impact] || 'Unknown'}`
}

function getEffortDescription(minutes: number, score: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  const timeStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
  if (score >= 70) return `High efficiency — ${timeStr} estimated`
  if (score >= 40) return `Moderate efficiency — ${timeStr} estimated`
  return `Lower efficiency — ${timeStr} estimated`
}

function getStalenessDescription(lastActivityAt: Date): string {
  const days = differenceInDays(new Date(), lastActivityAt)
  if (days === 0) return 'Active today'
  if (days === 1) return 'Last touched yesterday'
  if (days <= 7) return `Inactive for ${days} days`
  if (days <= 30) return `Ignored for ${days} days — needs attention`
  return `Long neglected — ${days} days without activity`
}

// ─── Recommendation Engine ────────────────────────────────────────────────────

export interface TaskWithScore {
  id: string
  title: string
  priorityScore: number
  dueDate: Date | null
  estimatedMinutes: number
  importance: number
  impact: number
  status: string
  priorityFactors: PriorityFactors | null
}

/**
 * Given a list of scored tasks, recommend the best next action.
 */
export function getTopRecommendation(tasks: TaskWithScore[]): TaskWithScore | null {
  const eligible = tasks.filter(t => 
    t.status !== 'COMPLETED' && 
    t.status !== 'CANCELLED'
  )
  if (eligible.length === 0) return null
  return eligible.sort((a, b) => b.priorityScore - a.priorityScore)[0]
}

/**
 * Get tasks that are at risk (overdue, due soon, blocked, or very stale).
 */
export function getAtRiskTasks(tasks: TaskWithScore[]): TaskWithScore[] {
  const now = new Date()
  return tasks
    .filter(t => {
      if (t.status === 'COMPLETED' || t.status === 'CANCELLED') return false
      if (!t.dueDate) return false
      const daysUntil = differenceInDays(new Date(t.dueDate), now)
      return isPast(new Date(t.dueDate)) || daysUntil <= 2
    })
    .sort((a, b) => b.priorityScore - a.priorityScore)
}

/**
 * Get quick wins: high value, short duration tasks.
 */
export function getQuickWins(tasks: TaskWithScore[], maxMinutes = 30): TaskWithScore[] {
  return tasks
    .filter(t => 
      t.status !== 'COMPLETED' && 
      t.status !== 'CANCELLED' &&
      t.estimatedMinutes <= maxMinutes
    )
    .sort((a, b) => {
      // Score: high value, low effort
      const scoreA = (a.importance + a.impact) / 2 / (a.estimatedMinutes / 30)
      const scoreB = (b.importance + b.impact) / 2 / (b.estimatedMinutes / 30)
      return scoreB - scoreA
    })
    .slice(0, 5)
}

/**
 * Generate a simple text explanation for why a task is ranked #N.
 * This is the structured explanation — AI can optionally rephrase it.
 */
export function generateStructuredExplanation(
  task: TaskWithScore,
  rank: number
): string {
  if (!task.priorityFactors) return `Ranked #${rank} by priority score.`

  const { deadlineUrgency, importance, impact, dependencyImpact } = task.priorityFactors
  const parts: string[] = []

  if (deadlineUrgency >= 90) parts.push('overdue')
  else if (deadlineUrgency >= 75) parts.push('due today')
  else if (deadlineUrgency >= 65) parts.push('due very soon')
  else if (deadlineUrgency >= 50) parts.push('approaching deadline')

  if (importance >= 75) parts.push('high importance')
  if (impact >= 75) parts.push('high impact')
  if (dependencyImpact >= 10) parts.push('blocks other tasks')
  if (task.priorityFactors.staleness >= 70) parts.push('long neglected')
  if (task.priorityFactors.effortEfficiency >= 70) parts.push('great effort/value ratio')

  if (parts.length === 0) return `Ranked #${rank} by combined priority factors.`

  const joined = parts.length === 1
    ? parts[0]
    : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]

  return `Ranked #${rank} because it is ${joined}.`
}
