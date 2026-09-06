import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "@/components/providers/ThemeProvider"
import { SessionProvider } from "@/components/providers/SessionProvider"
import { auth } from "@/auth"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "PRIORA — Stop managing tasks. Start knowing what matters.",
    template: "%s | PRIORA",
  },
  description: "PRIORA is an intelligent personal productivity platform that answers: What should I work on right now?",
  keywords: ["productivity", "task management", "priority", "AI", "focus"],
  authors: [{ name: "PRIORA" }],
  openGraph: {
    title: "PRIORA",
    description: "Stop managing tasks. Start knowing what matters.",
    type: "website",
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SessionProvider session={session}>
            {children}
            <Toaster />
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
