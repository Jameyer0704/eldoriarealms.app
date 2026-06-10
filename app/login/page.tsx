import { AuthForm } from "@/components/auth/auth-form"

export const metadata = { title: "Log in — Eldoria" }

export default function LoginPage() {
  return <AuthForm mode="login" />
}
