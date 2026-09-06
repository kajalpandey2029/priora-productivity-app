"use client"

import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts"
import { CheckCheck, Clock, AlertTriangle, TrendingUp, BarChart3 } from "lucide-react"
import { cn, formatMinutes } from "@/lib/utils"

interface AnalyticsClientProps {
  completionTrend: Array<{ date: string; completed: number }>
  categoryData: Array<{ name: string; value: number }>
  focusTrend: Array<{ date: string; minutes: number }>
  totalCompleted: number
  totalFocusMinutes: number
  overdueCount: number
  completionRate: number
  totalActive: number
}

const CATEGORY_COLORS: Record<string, string> = {
  WORK: '#6366f1', PERSONAL: '#22c55e', LEARNING: '#8b5cf6',
  HEALTH: '#ec4899', CREATIVE: '#f59e0b', GENERAL: '#94a3b8',
}

export function AnalyticsClient({
  completionTrend, categoryData, focusTrend,
  totalCompleted, totalFocusMinutes, overdueCount, completionRate, totalActive,
}: AnalyticsClientProps) {
  const hasData = totalCompleted > 0 || totalFocusMinutes > 0

  if (!hasData) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Your productivity patterns</p>
        </div>
        <div className="text-center py-24 space-y-3">
          <BarChart3 className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-medium">Complete a few tasks and PRIORA will start learning your patterns.</p>
          <p className="text-sm text-muted-foreground">Analytics appear after you complete tasks and record focus sessions.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Last 30 days</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={<CheckCheck className="h-4 w-4 text-green-500" />} label="Completed" value={totalCompleted} />
        <StatCard icon={<TrendingUp className="h-4 w-4 text-blue-500" />} label="Completion Rate" value={`${Math.round(completionRate)}%`} />
        <StatCard icon={<Clock className="h-4 w-4 text-purple-500" />} label="Focus Time" value={formatMinutes(totalFocusMinutes)} />
        <StatCard icon={<AlertTriangle className="h-4 w-4 text-red-500" />} label="Overdue" value={overdueCount} accent={overdueCount > 0} />
      </div>

      {/* Completion Trend */}
      <div className="rounded-lg border bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">Task Completion (14 days)</h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={completionTrend} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '6px', fontSize: 12 }}
              labelStyle={{ color: 'hsl(var(--foreground))' }}
            />
            <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {/* Focus Time */}
        <div className="rounded-lg border bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold">Daily Focus Time (7 days)</h2>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={focusTrend} margin={{ top: 0, right: 10, left: -30, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '6px', fontSize: 12 }}
                formatter={(v: number) => [`${v} min`, 'Focus']}
              />
              <Line type="monotone" dataKey="minutes" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category Distribution */}
        {categoryData.length > 0 && (
          <div className="rounded-lg border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold">Task Categories</h2>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2} dataKey="value">
                  {categoryData.map((entry, index) => (
                    <Cell key={index} fill={CATEGORY_COLORS[entry.name] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '6px', fontSize: 12 }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={cn("rounded-lg border bg-card p-4 space-y-1", accent && "border-red-500/20 bg-red-500/5")}>
      <div className="flex items-center gap-1.5 text-muted-foreground">{icon}<span className="text-xs">{label}</span></div>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
    </div>
  )
}
