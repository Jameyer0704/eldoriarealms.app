"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { authClient } from "@/lib/auth-client"
import { claimGuestGames } from "@/app/actions/auth-actions"
import { toast } from "sonner"
import { Sparkles } from "lucide-react"

interface AuthFormProps {
  mode: "login" | "signup"
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isSignup = mode === "signup"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    try {
      const result = isSignup
        ? await authClient.signUp.email({ name: name.trim() || email.split("@")[0], email, password })
        : await authClient.signIn.email({ email, password })

      if (result.error) {
        toast.error(result.error.message ?? "Authentication failed")
        return
      }

      // Move any guest-created games onto this account.
      try {
        const { claimed } = await claimGuestGames()
        if (claimed > 0) {
          toast.success(`Welcome! ${claimed} guest ${claimed === 1 ? "game" : "games"} added to your account.`)
        }
      } catch {
        // Claiming is best-effort; the account itself is fine.
      }

      router.push("/")
      router.refresh()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground flex items-center justify-center px-4">
      <Card className="w-full max-w-sm border-primary/20">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Sparkles className="size-4 text-primary" />
            <span className="text-xs font-medium text-primary">Eldoria</span>
          </div>
          <CardTitle className="font-display text-2xl">
            {isSignup ? "Create your account" : "Welcome back"}
          </CardTitle>
          <CardDescription>
            {isSignup
              ? "Your adventures, saved to your account."
              : "Sign in to continue your adventures."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Display name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Thalia the Bold"
                  autoComplete="name"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete={isSignup ? "new-password" : "current-password"}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "One moment..." : isSignup ? "Sign up" : "Log in"}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground text-center mt-4">
            {isSignup ? (
              <>Already have an account? <Link href="/login" className="text-primary hover:underline">Log in</Link></>
            ) : (
              <>New to Eldoria? <Link href="/signup" className="text-primary hover:underline">Sign up</Link></>
            )}
          </p>
          <p className="text-xs text-muted-foreground text-center mt-2">
            <Link href="/" className="hover:underline">Continue as guest</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
