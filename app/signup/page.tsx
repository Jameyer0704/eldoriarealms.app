import { AuthForm } from "@/components/auth/auth-form"
import { getSocialProviderAvailability } from "@/lib/auth-providers"
import { resolveAuthReturnFromSearchParams } from "@/lib/auth-return-path"

export const metadata = { title: "Sign up — Eldoria" }

type SignupPageProps = {
  searchParams: Promise<{ next?: string; redirect?: string }>
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams
  const providers = getSocialProviderAvailability()
  const returnPath = resolveAuthReturnFromSearchParams(params)
  return <AuthForm mode="signup" providers={providers} returnPath={returnPath} />
}