"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import {
  Zap,
  ArrowRight,
  Sparkles,
  Target,
  BarChart3,
  Timer,
  CheckCircle2,
  ChevronRight,
  Layers,
  Compass,
  Play,
  Database,
  BrainCircuit,
  Cpu,
  Server,
  Code2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

export default function LandingClient() {
  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200 overflow-x-hidden font-sans">
      
      {/* Background Gradients & Grid */}
      <div className="fixed inset-0 z-0 pointer-events-none flex justify-center">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay"></div>
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/20 blur-[150px]"></div>
        <div className="absolute top-[20%] right-[-10%] w-[40%] h-[60%] rounded-full bg-violet-900/20 blur-[150px]"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-[60%] h-[50%] rounded-full bg-blue-900/10 blur-[150px]"></div>
        
        {/* CSS Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f12_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f12_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Navigation Header */}
        <header className="sticky top-0 z-50 border-b border-white/5 bg-[#030712]/60 backdrop-blur-xl supports-[backdrop-filter]:bg-[#030712]/40">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3 group">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 group-hover:bg-indigo-500/20 transition-colors">
                <Zap className="h-4 w-4 fill-current" />
              </div>
              <span className="font-bold text-lg tracking-tight text-white">PRIORA</span>
            </div>

            <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#engine" className="hover:text-white transition-colors">Priority Engine</a>
              <a href="#flow" className="hover:text-white transition-colors">Focus Flow</a>
              <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
            </nav>

            <div className="flex items-center gap-4">
              <Link href="/auth/login" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
                Sign In
              </Link>
              <Button size="sm" className="bg-white text-black hover:bg-slate-200 font-semibold rounded-full px-5" asChild>
                <Link href="/auth/register">
                  Get Started
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* Hero Section */}
          <section className="relative pt-32 pb-20 md:pt-40 md:pb-32 px-6">
            <div className="max-w-5xl mx-auto text-center space-y-10">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="flex justify-center"
              >
                <Badge variant="outline" className="px-4 py-1.5 text-xs font-medium rounded-full border-indigo-500/30 bg-indigo-500/10 text-indigo-300 gap-2 backdrop-blur-sm shadow-[0_0_20px_rgba(99,102,241,0.15)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Deterministic AI Productivity
                </Badge>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
                className="space-y-6"
              >
                <h1 className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-tighter leading-[1.05] text-white">
                  Stop managing tasks.<br />
                  <span className="bg-gradient-to-br from-white via-indigo-200 to-indigo-600 bg-clip-text text-transparent">
                    Start knowing what matters.
                  </span>
                </h1>
                
                <p className="max-w-2xl mx-auto text-lg sm:text-xl text-slate-400 leading-relaxed font-light">
                  PRIORA computes a deterministic 0–100 priority score for every task using urgency, impact, effort efficiency, and dependency graphs.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
                className="flex flex-col sm:flex-row items-center justify-center gap-4"
              >
                <Button size="lg" className="h-12 px-8 text-base bg-gradient-to-r from-blue-600 to-purple-600 text-white border-none shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] hover:from-blue-500 hover:to-purple-500 hover:-translate-y-[2px] active:translate-y-0 transition-all duration-200 rounded-full font-semibold" asChild>
                  <Link href="/auth/register">
                    Create Account
                  </Link>
                </Button>
                <Button size="lg" className="h-12 px-8 text-base bg-[#0f172a]/50 text-indigo-50 border border-indigo-500/30 hover:bg-indigo-900/40 hover:text-white hover:border-indigo-500/50 active:bg-indigo-900/60 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all duration-200 rounded-full font-semibold" asChild>
                  <Link href="/auth/login">
                    Launch Demo Workspace
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1, delay: 0.6 }}
                className="flex items-center justify-center gap-8 pt-8 text-sm text-slate-500 font-medium"
              >
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-indigo-500" /> Open Source Core</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-indigo-500" /> Deterministic Engine</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-indigo-500" /> AI Copilot</div>
              </motion.div>
            </div>

            {/* Interactive Hero Dashboard Mockup */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
              className="mt-20 max-w-6xl mx-auto relative"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-transparent to-transparent z-20 pointer-events-none rounded-2xl h-full translate-y-1/4"></div>
              
              <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 backdrop-blur-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row shadow-[0_0_80px_rgba(79,70,229,0.15)] ring-1 ring-white/5">
                
                {/* Dashboard Main Area */}
                <div className="flex-1 p-6 md:p-8 border-r border-white/5">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-xl font-semibold text-white">Focus Queue</h3>
                      <p className="text-sm text-slate-400">Deterministic Priority Order</p>
                    </div>
                    <Badge variant="outline" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
                      Balanced Mode
                    </Badge>
                  </div>

                  <div className="space-y-4">
                    {/* Task 1 */}
                    <div className="group relative p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/5 hover:bg-indigo-500/10 transition-colors flex items-center gap-4">
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 rounded-l-xl"></div>
                      <div className="h-12 w-12 rounded-lg bg-indigo-950 flex flex-col items-center justify-center border border-indigo-800">
                        <span className="text-lg font-bold text-indigo-400">94</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-white font-medium">Design portfolio website</h4>
                        <div className="flex gap-3 text-xs text-slate-400 mt-1.5">
                          <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-amber-500" /> High Impact</span>
                          <span className="flex items-center gap-1"><Timer className="h-3 w-3 text-emerald-500" /> 120m</span>
                          <span className="text-red-400">Due Today</span>
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" className="hidden sm:flex text-indigo-300 hover:text-white hover:bg-indigo-500/20">
                        <Play className="h-4 w-4 mr-2" /> Start
                      </Button>
                    </div>

                    {/* Task 2 */}
                    <div className="p-4 rounded-xl border border-white/5 bg-white/5 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-lg bg-slate-800/50 flex flex-col items-center justify-center border border-white/5">
                        <span className="text-lg font-bold text-slate-300">87</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-slate-200 font-medium">Complete DSA assignment</h4>
                        <div className="flex gap-3 text-xs text-slate-400 mt-1.5">
                          <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-indigo-400" /> High Priority</span>
                          <span>90m</span>
                        </div>
                      </div>
                    </div>

                    {/* Task 3 */}
                    <div className="p-4 rounded-xl border border-white/5 bg-white/5 flex items-center gap-4 opacity-70">
                      <div className="h-12 w-12 rounded-lg bg-slate-800/50 flex flex-col items-center justify-center border border-white/5">
                        <span className="text-lg font-bold text-slate-400">76</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-slate-300 font-medium">Prepare presentation</h4>
                        <div className="flex gap-3 text-xs text-slate-400 mt-1.5">
                          <span>45m</span>
                          <span>Tomorrow</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Copilot Side Panel */}
                <div className="w-full md:w-80 bg-[#0f172a]/95 p-6 md:p-8 flex flex-col relative z-30">
                  <div className="flex items-center gap-2 mb-6">
                    <Sparkles className="h-5 w-5 text-violet-400" />
                    <h3 className="font-semibold text-white">AI Copilot</h3>
                  </div>
                  
                  <div className="space-y-4 flex-1">
                    <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/20 text-sm text-violet-200">
                      <p className="font-medium text-white mb-1">Morning Strategy</p>
                      Your highest-impact task is designing the portfolio website. It has a score of 94 due to the imminent deadline.
                    </div>
                    <div className="p-3 rounded-lg bg-white/5 border border-white/5 text-sm text-slate-300">
                      I suggest a 90-minute deep focus block now to complete the core layout.
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/5">
                    <div className="flex justify-between text-xs text-slate-400 mb-2">
                      <span>Daily Focus Capacity</span>
                      <span className="text-white font-medium">2.5h / 4h</span>
                    </div>
                    <Progress value={65} className="h-2 bg-slate-800" indicatorClassName="bg-gradient-to-r from-indigo-500 to-violet-500" />
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* Features Grid */}
          <section id="features" className="py-24 px-6 relative z-30">
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto space-y-4 mb-20">
                <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white">
                  Engineered for <span className="text-indigo-400">deep work</span>
                </h2>
                <p className="text-slate-400 text-lg">
                  Every tool in PRIORA is designed to eliminate decision fatigue and protect your focus.
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    icon: Target,
                    color: "text-blue-400",
                    bg: "bg-blue-500/10",
                    border: "group-hover:border-blue-500/50",
                    title: "Deterministic Scoring",
                    desc: "Mathematical prioritization based on deadlines, effort, and impact."
                  },
                  {
                    icon: Sparkles,
                    color: "text-violet-400",
                    bg: "bg-violet-500/10",
                    border: "group-hover:border-violet-500/50",
                    title: "AI Natural Language",
                    desc: "Type what's on your mind. The AI parses dates, duration, and metadata instantly."
                  },
                  {
                    icon: Timer,
                    color: "text-emerald-400",
                    bg: "bg-emerald-500/10",
                    border: "group-hover:border-emerald-500/50",
                    title: "Focus Flow Mode",
                    desc: "Integrated Pomodoro sessions tied directly to your highest priority task."
                  },
                  {
                    icon: Layers,
                    color: "text-amber-400",
                    bg: "bg-amber-500/10",
                    border: "group-hover:border-amber-500/50",
                    title: "Dependency Graph",
                    desc: "Tasks that unblock others get an automatic priority booster."
                  },
                  {
                    icon: Compass,
                    color: "text-indigo-400",
                    bg: "bg-indigo-500/10",
                    border: "group-hover:border-indigo-500/50",
                    title: "Smart Daily Planner",
                    desc: "Generates an optimized daily schedule based on your available capacity."
                  },
                  {
                    icon: BarChart3,
                    color: "text-rose-400",
                    bg: "bg-rose-500/10",
                    border: "group-hover:border-rose-500/50",
                    title: "Weekly Review Analytics",
                    desc: "Charts your completion velocity and provides AI-synthesized debriefs."
                  }
                ].map((feature, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1, duration: 0.5 }}
                    className={`group p-8 rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm transition-all duration-300 hover:bg-white/[0.04] ${feature.border}`}
                  >
                    <div className={`h-12 w-12 rounded-xl ${feature.bg} flex items-center justify-center ${feature.color} mb-6 transition-transform group-hover:scale-110`}>
                      <feature.icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                    <p className="text-slate-400 leading-relaxed">
                      {feature.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* Priority Engine Formula Section */}
          <section id="engine" className="py-24 px-6 border-t border-white/5 relative z-30">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-indigo-600/10 blur-[120px] rounded-full pointer-events-none"></div>
            
            <div className="max-w-5xl mx-auto relative z-10">
              <div className="text-center mb-16">
                <Badge variant="outline" className="border-indigo-500/30 text-indigo-400 mb-4 bg-indigo-500/10">Zero Guesswork</Badge>
                <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">The Anatomy of a Priority Score</h2>
              </div>

              <div className="relative p-8 md:p-12 rounded-3xl border border-white/10 bg-[#0f172a]/50 backdrop-blur-xl">
                <div className="flex flex-col md:flex-row items-center justify-between gap-8 md:gap-4">
                  
                  {/* Inputs */}
                  <div className="flex flex-col gap-4 w-full md:w-1/3">
                    <div className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-center gap-3">
                      <Timer className="text-rose-400 h-5 w-5" />
                      <span className="text-slate-200 font-medium">Urgency (Deadlines)</span>
                    </div>
                    <div className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-center gap-3">
                      <Zap className="text-amber-400 h-5 w-5" />
                      <span className="text-slate-200 font-medium">Strategic Impact</span>
                    </div>
                    <div className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-center gap-3">
                      <Target className="text-blue-400 h-5 w-5" />
                      <span className="text-slate-200 font-medium">Effort Efficiency</span>
                    </div>
                    <div className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-center gap-3">
                      <Layers className="text-emerald-400 h-5 w-5" />
                      <span className="text-slate-200 font-medium">Dependency Status</span>
                    </div>
                  </div>

                  {/* Connecting Graphic */}
                  <div className="hidden md:flex flex-col items-center justify-center text-indigo-500/50 w-32 relative">
                     <div className="h-px w-full bg-gradient-to-r from-transparent via-indigo-500 to-indigo-500 absolute top-1/2 -translate-y-1/2 left-0"></div>
                     <ArrowRight className="text-indigo-400 relative z-10 bg-[#0f172a] px-2 h-10 w-10 box-content" />
                  </div>

                  {/* Output */}
                  <div className="w-full md:w-1/3 flex flex-col items-center">
                    <div className="h-32 w-32 rounded-full border-[6px] border-indigo-500 flex flex-col items-center justify-center shadow-[0_0_30px_rgba(79,70,229,0.3)] bg-[#0f172a] relative">
                      <div className="absolute inset-0 rounded-full bg-indigo-500/20 blur-md"></div>
                      <span className="text-5xl font-black text-white tracking-tighter relative z-10">94</span>
                      <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-widest mt-1 relative z-10">Score</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Focus Flow Section */}
          <section id="flow" className="py-24 px-6 border-t border-white/5 bg-white/[0.01] relative z-30">
            <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-16">
              <div className="flex-1 space-y-6">
                <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/10">Deep Work</Badge>
                <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">Protect your flow state.</h2>
                <p className="text-slate-400 text-lg leading-relaxed">
                  The built-in Focus Flow environment pairs you with your #1 priority task. A distraction-free UI, integrated timers, and session analytics keep you anchored to deep work.
                </p>
                <ul className="space-y-4 pt-4">
                  <li className="flex items-center gap-3 text-slate-300">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Auto-selects highest priority task
                  </li>
                  <li className="flex items-center gap-3 text-slate-300">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Customizable Pomodoro intervals
                  </li>
                  <li className="flex items-center gap-3 text-slate-300">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Visual distraction logging
                  </li>
                </ul>
              </div>
              
              <div className="flex-1 w-full relative">
                <div className="absolute inset-0 bg-emerald-500/20 blur-[100px] rounded-full pointer-events-none"></div>
                <div className="p-8 rounded-3xl border border-white/10 bg-[#0f172a]/80 backdrop-blur-xl shadow-2xl relative z-10">
                  <div className="flex flex-col items-center text-center space-y-6">
                    <div className="text-slate-400 font-medium">Focusing on: <span className="text-white">Design portfolio website</span></div>
                    
                    <div className="relative">
                      <svg className="w-48 h-48 transform -rotate-90">
                        <circle cx="96" cy="96" r="88" className="stroke-slate-800" strokeWidth="8" fill="none" />
                        <circle cx="96" cy="96" r="88" className="stroke-emerald-500" strokeWidth="8" fill="none" strokeDasharray="552" strokeDashoffset="150" strokeLinecap="round" />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                         <div className="text-5xl font-bold text-white tabular-nums">24:12</div>
                         <div className="text-emerald-400 text-xs font-medium uppercase tracking-widest mt-1">Focus</div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <Button variant="outline" className="rounded-full border-slate-700 bg-slate-800 text-white hover:bg-slate-700">Pause</Button>
                      <Button className="rounded-full bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20">Stop</Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Architecture Section */}
          <section id="architecture" className="py-24 px-6 border-t border-white/5 relative z-30">
            <div className="max-w-5xl mx-auto text-center">
              <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-6">Built for Production</h2>
              <p className="text-slate-400 text-lg mb-16 max-w-2xl mx-auto">
                A robust modern stack utilizing Edge computing, Server Actions, and an isolated deterministic engine for sub-second calculations.
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
                <div className="p-6 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col items-center transition-colors hover:bg-white/[0.05]">
                  <Code2 className="h-8 w-8 text-slate-300 mb-4" />
                  <span className="font-semibold text-white">Next.js 15</span>
                  <span className="text-xs text-slate-500 mt-1">App Router & RSC</span>
                </div>
                <div className="p-6 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 flex flex-col items-center transition-colors hover:bg-indigo-500/10">
                  <Cpu className="h-8 w-8 text-indigo-400 mb-4" />
                  <span className="font-semibold text-white">Priority Engine</span>
                  <span className="text-xs text-slate-500 mt-1">Deterministic TS</span>
                </div>
                <div className="p-6 rounded-2xl border border-violet-500/20 bg-violet-500/5 flex flex-col items-center transition-colors hover:bg-violet-500/10">
                  <BrainCircuit className="h-8 w-8 text-violet-400 mb-4" />
                  <span className="font-semibold text-white">Gemini AI</span>
                  <span className="text-xs text-slate-500 mt-1">Copilot & Parsing</span>
                </div>
                <div className="p-6 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col items-center transition-colors hover:bg-white/[0.05]">
                  <Database className="h-8 w-8 text-slate-300 mb-4" />
                  <span className="font-semibold text-white">Prisma DB</span>
                  <span className="text-xs text-slate-500 mt-1">Postgres / SQLite</span>
                </div>
              </div>
            </div>
          </section>

          {/* Final CTA */}
          <section className="py-32 px-6 relative z-30">
            <div className="absolute inset-0 bg-indigo-900/10"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-[300px] bg-indigo-600/20 blur-[120px] rounded-full pointer-events-none"></div>
            
            <div className="max-w-3xl mx-auto text-center relative z-10 space-y-8">
              <h2 className="text-4xl md:text-6xl font-bold text-white tracking-tight">
                Know what matters.<br/>Do the work.
              </h2>
              <p className="text-xl text-indigo-200/80">
                Join high-performing engineers, designers, and founders who have eliminated decision fatigue.
              </p>
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button size="lg" className="h-14 px-10 text-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white border-none shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] hover:from-blue-500 hover:to-purple-500 hover:-translate-y-[2px] active:translate-y-0 transition-all duration-200 rounded-full font-semibold" asChild>
                  <Link href="/auth/register">
                    Create Account
                  </Link>
                </Button>
                <Button size="lg" className="h-14 px-10 text-lg bg-[#0f172a]/50 text-indigo-50 border border-indigo-500/30 hover:bg-indigo-900/40 hover:text-white hover:border-indigo-500/50 active:bg-indigo-900/60 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all duration-200 rounded-full font-semibold backdrop-blur-sm" asChild>
                  <Link href="/auth/login">
                    Launch Demo Workspace
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-white/10 bg-[#02040a] py-12 relative z-30">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-indigo-500" />
              <span className="font-bold text-white tracking-tight">PRIORA</span>
            </div>
            <div className="text-sm text-slate-500">
              © {new Date().getFullYear()} PRIORA. All rights reserved. Built with Next.js & Prisma.
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
              <a href="https://github.com" className="hover:text-white transition-colors">GitHub</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
