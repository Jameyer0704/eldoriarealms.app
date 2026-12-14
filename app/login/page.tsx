import { redirect } from "next/navigation"
import { AuthForm } from "@/components/auth/auth-form"
import { getSocialProviderAvailability } from "@/lib/auth-providers"
import { resolveAuthReturnFromSearchParams } from "@/lib/auth-return-path"
import { getAuthSession } from "@/lib/auth"

export const metadata = { title: "Log in — Eldoria" }

type LoginPageProps = {
  searchParams: Promise<{ next?: string; redirect?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const providers = getSocialProviderAvailability()
  const returnPath = resolveAuthReturnFromSearchParams(params)
  const session = await getAuthSession()
  if (session?.user) redirect(returnPath)
  return <AuthForm mode="login" providers={providers} returnPath={returnPath} />
}