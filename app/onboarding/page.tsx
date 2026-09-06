"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Zap, ArrowRight, Check, Clock, Target, Zap as Lightning } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { completeOnboarding } from "@/actions/users"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { useSession } from "next-auth/react"

const workStyles = [
  { value: "DEEP_WORK", label: "Deep Work", description: "Long focused sessions on high-impact work", icon: Target },
  { value: "BALANCED", label: "Balanced", description: "Mix of focused work and quick tasks", icon: Zap },
  { value: "QUICK_WINS", label: "Quick Wins", description: "Short tasks with high value", icon: Lightning },
]

const priorityModes = [
  { value: "BALANCED", label: "Balanced", description: "Deadline, importance, and impact equally weighted" },
  { value: "DEADLINE_FIRST", label: "Deadline First", description: "Most urgent tasks always come first" },
  { value: "IMPACT_FIRST", label: "Impact First", description: "Highest impact work takes priority" },
  { value: "SURVIVAL", label: "Survival Mode", description: "Only what's critical — for overwhelming weeks" },
]

export default function OnboardingPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    name: session?.user?.name || "",
    firstGoalTitle: "",
    dailyAvailableMinutes: 240,
    preferredWorkStyle: "BALANCED",
    preferredPriorityMode: "BALANCED",
  })

  const steps = [
    { title: "What should we call you?", subtitle: "We'll personalize your experience." },
    { title: "What's your main goal?", subtitle: "Optional — helps PRIORA organize your work." },
    { title: "How much focus time do you have?", subtitle: "Helps us prevent task overload." },
    { title: "How do you prefer to work?", subtitle: "Choose your default working style." },
    { title: "How should PRIORA prioritize?", subtitle: "You can change this anytime." },
  ]

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(s => s + 1)
    } else {
      handleComplete()
    }
  }

  const handleComplete = () => {
    startTransition(async () => {
      const result = await completeOnboarding(form)
      if (result.success) {
        router.push("/dashboard")
        router.refresh()
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    })
  }

  const canProceed = () => {
    if (step === 0) return form.name.trim().length > 0
    return true
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        {/* Progress */}
        <div className="flex gap-1 mb-8">
          {steps.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-300",
                i <= step ? "bg-primary" : "bg-muted"
              )}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight">{steps[step].title}</h1>
              <p className="text-muted-foreground text-sm">{steps[step].subtitle}</p>
            </div>

            {/* Step 0: Name */}
            {step === 0 && (
              <div className="space-y-2">
                <Label htmlFor="onboard-name">Your name</Label>
                <Input
                  id="onboard-name"
                  placeholder="e.g., Kajal"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  autoFocus
                  onKeyDown={e => e.key === 'Enter' && canProceed() && handleNext()}
                />
              </div>
            )}

            {/* Step 1: Goal */}
            {step === 1 && (
              <div className="space-y-2">
                <Label htmlFor="onboard-goal">Main goal (optional)</Label>
                <Input
                  id="onboard-goal"
                  placeholder="e.g., Graduate with distinction, Launch my startup..."
                  value={form.firstGoalTitle}
                  onChange={e => setForm(f => ({ ...f, firstGoalTitle: e.target.value }))}
                  autoFocus
                  onKeyDown={e => e.key === 'Enter' && handleNext()}
                />
              </div>
            )}

            {/* Step 2: Available time */}
            {step === 2 && (
              <div className="space-y-4">
                {[
                  { label: "1–2 hours", value: 90, desc: "Limited time, focused priorities" },
                  { label: "2–4 hours", value: 180, desc: "Balanced daily workload" },
                  { label: "4–6 hours", value: 300, desc: "Full productive day" },
                  { label: "6+ hours", value: 420, desc: "Extended focused work sessions" },
                ].map(option => (
                  <button
                    key={option.value}
                    onClick={() => setForm(f => ({ ...f, dailyAvailableMinutes: option.value }))}
                    className={cn(
                      "w-full text-left rounded-lg border p-3.5 transition-all",
                      form.dailyAvailableMinutes === option.value
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{option.label}</p>
                        <p className="text-xs text-muted-foreground">{option.desc}</p>
                      </div>
                      {form.dailyAvailableMinutes === option.value && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Step 3: Work style */}
            {step === 3 && (
              <div className="space-y-3">
                {workStyles.map(style => (
                  <button
                    key={style.value}
                    onClick={() => setForm(f => ({ ...f, preferredWorkStyle: style.value }))}
                    className={cn(
                      "w-full text-left rounded-lg border p-3.5 transition-all",
                      form.preferredWorkStyle === style.value
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <style.icon className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="font-medium text-sm">{style.label}</p>
                        <p className="text-xs text-muted-foreground">{style.description}</p>
                      </div>
                      {form.preferredWorkStyle === style.value && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Step 4: Priority mode */}
            {step === 4 && (
              <div className="space-y-3">
                {priorityModes.map(mode => (
                  <button
                    key={mode.value}
                    onClick={() => setForm(f => ({ ...f, preferredPriorityMode: mode.value }))}
                    className={cn(
                      "w-full text-left rounded-lg border p-3.5 transition-all",
                      form.preferredPriorityMode === mode.value
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{mode.label}</p>
                        <p className="text-xs text-muted-foreground">{mode.description}</p>
                      </div>
                      {form.preferredPriorityMode === mode.value && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              {step > 0 ? (
                <Button variant="ghost" size="sm" onClick={() => setStep(s => s - 1)}>
                  Back
                </Button>
              ) : <div />}
              <Button
                onClick={handleNext}
                disabled={!canProceed() || isPending}
                className="gap-1.5"
              >
                {step === steps.length - 1 ? (isPending ? "Setting up..." : "Get Started") : "Continue"}
                {step < steps.length - 1 && <ArrowRight className="h-4 w-4" />}
              </Button>
            </div>

            {/* Skip for optional steps */}
            {step === 1 && (
              <button
                onClick={handleNext}
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Skip for now
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
