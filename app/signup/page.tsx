import { redirect } from "next/navigation"
import { AuthForm } from "@/components/auth/auth-form"
import { getSocialProviderAvailability } from "@/lib/auth-providers"
import { parseSocialProvider, resolveAuthReturnFromSearchParams } from "@/lib/auth-return-path"
import { getAuthSession } from "@/lib/auth"

export const metadata = { title: "Sign up — Eldoria" }

type SignupPageProps = {
  searchParams: Promise<{ next?: string; redirect?: string; social?: string }>
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams
  const providers = getSocialProviderAvailability()
  const returnPath = resolveAuthReturnFromSearchParams(params)
  const session = await getAuthSession()
  if (session?.user) redirect(returnPath)
  return (
    <AuthForm
      mode="signup"
      providers={providers}
      returnPath={returnPath}
      resumeSocial={parseSocialProvider(params.social)}
    />
  )
}