import { AuthForm } from "@/components/auth/auth-form"
import { getSocialProviderAvailability } from "@/lib/auth-providers"
import { resolveAuthReturnFromSearchParams } from "@/lib/auth-return-path"

export const metadata = { title: "Log in — Eldoria" }

type LoginPageProps = {
  searchParams: Promise<{ next?: string; redirect?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const providers = getSocialProviderAvailability()
  const returnPath = resolveAuthReturnFromSearchParams(params)
  return <AuthForm mode="login" providers={providers} returnPath={returnPath} />
}