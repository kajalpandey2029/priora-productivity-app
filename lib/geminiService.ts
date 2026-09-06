/**
 * Gemini AI Service
 * Isolated service module — swap the model here without changing app logic.
 * The AI explains; the Priority Engine decides.
 */

import { GoogleGenAI } from "@google/genai"
import { z } from "zod"

// ─── Task Parse Schema ────────────────────────────────────────────────────────

export const ParsedTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  estimatedMinutes: z.number().int().min(5).max(480).optional(),
  importance: z.number().int().min(1).max(5).optional(),
  impact: z.number().int().min(1).max(5).optional(),
  category: z.enum(['GENERAL', 'WORK', 'PERSONAL', 'LEARNING', 'HEALTH', 'CREATIVE']).optional(),
})

export type ParsedTask = z.infer<typeof ParsedTaskSchema>

// ─── AI Service ───────────────────────────────────────────────────────────────

class GeminiService {
  private client: GoogleGenAI | null = null

  private getClient(): GoogleGenAI {
    if (!this.isConfigured()) {
      throw new Error('GEMINI_API_KEY is not configured or is a placeholder')
    }
    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! })
    }
    return this.client
  }

  isConfigured(): boolean {
    const key = process.env.GEMINI_API_KEY
    if (!key) return false
    const lowerKey = key.toLowerCase()
    if (lowerKey.includes('your') || lowerKey.includes('placeholder') || lowerKey.includes('change-me')) {
      return false
    }
    return true
  }

  private sanitizeError(error: unknown): string {
    const message = error instanceof Error ? error.message : String(error)
    const key = process.env.GEMINI_API_KEY
    if (key && message.includes(key)) {
      return message.replaceAll(key, '[REDACTED_API_KEY]')
    }
    return message
  }

  /**
   * Parse natural language task description into structured data.
   * Never trusts the model output blindly — validates with Zod.
   */
  async parseTaskFromText(
    userInput: string,
    currentDate: string
  ): Promise<{ success: true; data: ParsedTask } | { success: false; error: string }> {
    if (!this.isConfigured()) {
      return { success: false, error: 'AI service is not configured' }
    }

    const prompt = `You are a task parser. Parse the following task description and extract structured data.
Current date: ${currentDate}

User input: "${userInput}"

Respond with ONLY a valid JSON object (no markdown, no explanation) with these fields:
{
  "title": "concise task title (required)",
  "description": "optional longer description",
  "dueDate": "ISO 8601 date string or null",
  "estimatedMinutes": estimated minutes as integer (5-480),
  "importance": integer 1-5 (1=very low, 5=critical),
  "impact": integer 1-5 (1=minimal, 5=transformative),
  "category": one of: GENERAL, WORK, PERSONAL, LEARNING, HEALTH, CREATIVE
}

Parse dates relative to current date. If no date mentioned, use null for dueDate.
If effort/time not mentioned, estimate realistically.
If importance/impact not clear, default to 3.`

    try {
      const client = this.getClient()
      const result = await client.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      })
      const text = result.text?.trim() || ""
      
      // Strip markdown code blocks if present
      const cleaned = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
      
      const parsed = JSON.parse(cleaned)
      const validated = ParsedTaskSchema.safeParse(parsed)
      
      if (!validated.success) {
        return { success: false, error: 'AI returned invalid task structure' }
      }
      
      return { success: true, data: validated.data }
    } catch (error) {
      if (error instanceof SyntaxError) {
        return { success: false, error: 'AI returned malformed JSON' }
      }
      const safeMessage = this.sanitizeError(error)
      console.error("[Gemini Parse Error]:", safeMessage)
      if (process.env.NODE_ENV === 'development') {
        return { success: false, error: `Dev Error: ${safeMessage}` }
      }
      return { success: false, error: `AI service error occurred.` }
    }
  }

  /**
   * Generate a natural language explanation for a task's priority score.
   * The deterministic engine provides the structured explanation;
   * Gemini rephrases it naturally.
   */
  async explainPriority(
    taskTitle: string,
    priorityScore: number,
    structuredExplanation: string,
    factors: Record<string, number>
  ): Promise<string> {
    if (!this.isConfigured()) {
      return structuredExplanation
    }

    const prompt = `You are PRIORA, an intelligent productivity assistant. 
Explain in 1-2 sentences why this task has priority score ${priorityScore}/100.

Task: "${taskTitle}"
Structured reason: ${structuredExplanation}
Key factors: ${JSON.stringify(factors)}

Write a natural, concise explanation (max 40 words). Start with the most important reason. Don't mention the score itself.`

    try {
      const client = this.getClient()
      const result = await client.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      })
      return result.text?.trim() || structuredExplanation
    } catch (error) {
      console.error("[Gemini Explain Error]:", this.sanitizeError(error))
      return structuredExplanation
    }
  }

  /**
   * AI Assistant: Answer questions about the user's tasks using real data context.
   */
  async askAssistant(
    question: string,
    context: {
      tasks: Array<{
        title: string
        status: string
        priorityScore: number
        dueDate: string | null
        estimatedMinutes: number
        importance: number
        impact: number
      }>
      topTask: string | null
      todayTaskCount: number
      overdueCount: number
      availableMinutes: number
      userName: string
    }
  ): Promise<string> {
    if (!this.isConfigured()) {
      return "I'm sorry, the AI assistant isn't configured. Please add your GEMINI_API_KEY to get started. The PRIORA priority engine is still working normally — check your dashboard for task recommendations."
    }

    const contextStr = `
User: ${context.userName}
Daily available time: ${context.availableMinutes} minutes
Top priority task: ${context.topTask || 'None'}
Tasks due today: ${context.todayTaskCount}
Overdue tasks: ${context.overdueCount}

Active tasks (top 10 by priority):
${context.tasks.slice(0, 10).map((t, i) => 
  `${i+1}. [Score: ${t.priorityScore}] "${t.title}" — Due: ${t.dueDate || 'No deadline'}, Est: ${t.estimatedMinutes}min, Status: ${t.status}`
).join('\n')}
`

    const prompt = `You are PRIORA, an intelligent productivity assistant. Answer the user's question using ONLY the real data provided. Do not invent tasks or information.

${contextStr}

User question: "${question}"

Instructions:
- Be helpful, direct, and concise
- Reference specific tasks by name when relevant
- If the answer isn't in the data, say so honestly
- Keep response under 150 words
- Don't use markdown formatting`

    try {
      const client = this.getClient()
      const result = await client.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      })
      return result.text?.trim() || ""
    } catch (error) {
      const safeMessage = this.sanitizeError(error)
      console.error("[Gemini Chat Error]:", safeMessage)

      if (process.env.NODE_ENV === 'development') {
        return `Dev Error: ${safeMessage}`
      }

      if (safeMessage.toLowerCase().includes('api key')) {
        return "The AI service isn't properly configured. Please check your GEMINI_API_KEY."
      }
      if (safeMessage.toLowerCase().includes('quota') || safeMessage.toLowerCase().includes('limit')) {
        return "The AI service is temporarily unavailable due to rate limits. Please try again in a moment."
      }
      return "I encountered an error connecting to the AI service. Please try again. The PRIORA dashboard still shows your prioritized tasks."
    }
  }

  /**
   * Generate weekly review insights from real analytics data.
   */
  async generateWeeklyReview(data: {
    completedCount: number
    overdueCount: number
    totalFocusMinutes: number
    topCategory: string
    completionRate: number
    biggestBlocker: string | null
    userName: string
  }): Promise<string> {
    if (!this.isConfigured()) {
      return `You completed ${data.completedCount} tasks this week with a ${Math.round(data.completionRate)}% completion rate. Focus time: ${Math.floor(data.totalFocusMinutes / 60)}h ${data.totalFocusMinutes % 60}m.`
    }

    const prompt = `You are PRIORA. Generate a brief, honest weekly review (2-3 sentences) based on this real data.

User: ${data.userName}
Tasks completed: ${data.completedCount}
Overdue tasks: ${data.overdueCount}
Total focus time: ${data.totalFocusMinutes} minutes
Top category: ${data.topCategory}
Completion rate: ${Math.round(data.completionRate)}%
Biggest blocker: ${data.biggestBlocker || 'None identified'}

Be encouraging but honest. Mention specific patterns. Don't use markdown. Max 60 words.`

    try {
      const client = this.getClient()
      const result = await client.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      })
      return result.text?.trim() || `You completed ${data.completedCount} tasks this week with a ${Math.round(data.completionRate)}% completion rate.`
    } catch (error) {
      console.error("[Gemini Weekly Review Error]:", this.sanitizeError(error))
      return `You completed ${data.completedCount} tasks this week with a ${Math.round(data.completionRate)}% completion rate.`
    }
  }

  /**
   * Generate a daily plan explanation from deterministic schedule.
   */
  async explainDailyPlan(
    plan: Array<{ time: string; task: string; minutes: number }>,
    availableMinutes: number,
    userName: string
  ): Promise<string> {
    if (!this.isConfigured() || plan.length === 0) {
      return plan.length === 0 
        ? "No tasks to plan today. Add some tasks to get started!"
        : `Here's your plan for today with ${plan.length} tasks.`
    }

    const planStr = plan.map(p => `${p.time}: ${p.task} (${p.minutes}min)`).join('\n')
    
    const prompt = `You are PRIORA. Briefly introduce this daily plan in 1-2 sentences.

User: ${userName}
Available time: ${availableMinutes} minutes
Plan:
${planStr}

Mention the first task and why it's prioritized. Keep it under 40 words. Don't use markdown.`

    try {
      const client = this.getClient()
      const result = await client.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      })
      return result.text?.trim() || `Here's your optimized plan for today with ${plan.length} tasks scheduled.`
    } catch (error) {
      console.error("[Gemini Daily Plan Error]:", this.sanitizeError(error))
      return `Here's your optimized plan for today with ${plan.length} tasks scheduled.`
    }
  }
}

export const geminiService = new GeminiService()
