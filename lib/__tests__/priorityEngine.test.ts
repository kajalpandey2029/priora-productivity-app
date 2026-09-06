import { describe, it, expect } from 'vitest'
import {
  calculatePriority,
  calculateDeadlineUrgency,
  normalizeImportance,
  normalizeImpact,
  calculateEffortEfficiency,
  calculateStaleness,
  calculateDependencyImpact,
  calculateOverloadPenalty,
  TaskInput,
  UserContext,
} from '../priorityEngine'

describe('Priority Engine - Unit Tests', () => {
  const baseTask: TaskInput = {
    id: 'task-1',
    title: 'Test Core Feature',
    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
    estimatedMinutes: 60,
    importance: 4,
    impact: 4,
    status: 'TODO',
    createdAt: new Date(),
    lastActivityAt: new Date(),
    startedAt: null,
  }

  const baseUserContext: UserContext = {
    dailyAvailableMinutes: 240,
    priorityMode: 'BALANCED',
    currentTaskLoad: 120,
  }

  describe('calculateDeadlineUrgency', () => {
    it('returns low urgency (10) for tasks with no deadline', () => {
      expect(calculateDeadlineUrgency(null)).toBe(10)
    })

    it('returns high urgency (>=90) for overdue tasks', () => {
      const overdueDate = new Date(Date.now() - 48 * 60 * 60 * 1000)
      expect(calculateDeadlineUrgency(overdueDate)).toBeGreaterThanOrEqual(95)
    })

    it('scales urgency based on proximity to deadline', () => {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
      const nextMonth = new Date(Date.now() + 25 * 24 * 60 * 60 * 1000)
      expect(calculateDeadlineUrgency(tomorrow)).toBeGreaterThan(calculateDeadlineUrgency(nextMonth))
    })
  })

  describe('normalizeImportance & normalizeImpact', () => {
    it('normalizes 1 to 0 and 5 to 100', () => {
      expect(normalizeImportance(1)).toBe(0)
      expect(normalizeImportance(5)).toBe(100)
      expect(normalizeImpact(3)).toBe(50)
    })

    it('clamps inputs outside 1-5 range', () => {
      expect(normalizeImportance(0)).toBe(0)
      expect(normalizeImportance(10)).toBe(100)
    })
  })

  describe('calculateEffortEfficiency', () => {
    it('gives bonus to short tasks in QUICK_WINS mode', () => {
      const shortEff = calculateEffortEfficiency(15, 3, 3, 'QUICK_WINS')
      const longEff = calculateEffortEfficiency(120, 3, 3, 'QUICK_WINS')
      expect(shortEff).toBeGreaterThan(longEff)
    })

    it('gives bonus to long focus blocks in DEEP_WORK mode', () => {
      const deepEff = calculateEffortEfficiency(90, 4, 4, 'DEEP_WORK')
      const quickEff = calculateEffortEfficiency(10, 4, 4, 'DEEP_WORK')
      expect(deepEff).toBeGreaterThan(quickEff)
    })
  })

  describe('calculateStaleness', () => {
    it('returns low score for newly created tasks', () => {
      const now = new Date()
      expect(calculateStaleness(now, now, 'TODO')).toBeLessThanOrEqual(10)
    })

    it('returns higher score for tasks untouched for weeks', () => {
      const threeWeeksAgo = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000)
      expect(calculateStaleness(threeWeeksAgo, threeWeeksAgo, 'TODO')).toBeGreaterThan(50)
    })
  })

  describe('calculateDependencyImpact', () => {
    it('returns 0 when task blocks nothing', () => {
      expect(calculateDependencyImpact([], [], [])).toBe(0)
    })

    it('boosts priority for tasks blocking others', () => {
      const boost = calculateDependencyImpact(['task-2', 'task-3'], [80, 90], [])
      expect(boost).toBeGreaterThan(15)
    })
  })

  describe('calculateOverloadPenalty', () => {
    it('returns 0 when current task load is within available capacity', () => {
      expect(calculateOverloadPenalty(180, 240, 30)).toBe(0)
    })

    it('returns penalty when overloaded beyond 1.5x capacity', () => {
      expect(calculateOverloadPenalty(400, 240, 60)).toBeGreaterThanOrEqual(10)
    })
  })

  describe('calculatePriority - Full Engine Integration', () => {
    it('calculates deterministic finalScore between 0 and 100', () => {
      const result = calculatePriority(baseTask, baseUserContext)
      expect(result.finalScore).toBeGreaterThanOrEqual(0)
      expect(result.finalScore).toBeLessThanOrEqual(100)
      expect(result.mode).toBe('BALANCED')
      expect(result.explanationFactors.length).toBeGreaterThan(0)
    })

    it('DEADLINE_FIRST mode weighs upcoming deadlines higher than BALANCED mode', () => {
      const urgentTask: TaskInput = {
        ...baseTask,
        dueDate: new Date(Date.now() + 4 * 60 * 60 * 1000), // in 4 hours
        importance: 2,
        impact: 2,
      }
      const balanced = calculatePriority(urgentTask, { ...baseUserContext, priorityMode: 'BALANCED' })
      const deadline = calculatePriority(urgentTask, { ...baseUserContext, priorityMode: 'DEADLINE_FIRST' })

      expect(deadline.finalScore).toBeGreaterThan(balanced.finalScore)
    })

    it('IMPACT_FIRST mode weighs high impact task higher', () => {
      const highImpactTask: TaskInput = {
        ...baseTask,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        importance: 5,
        impact: 5,
      }
      const balanced = calculatePriority(highImpactTask, { ...baseUserContext, priorityMode: 'BALANCED' })
      const impactFirst = calculatePriority(highImpactTask, { ...baseUserContext, priorityMode: 'IMPACT_FIRST' })

      expect(impactFirst.finalScore).toBeGreaterThanOrEqual(balanced.finalScore)
    })
  })
})
