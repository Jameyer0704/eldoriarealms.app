import { redirect } from "next/navigation"
import { AuthForm } from "@/components/auth/auth-form"
import { getSocialProviderAvailability } from "@/lib/auth-providers"
import {
  parseSocialProvider,
  resolveAuthReturnFromSearchParams,
  SOCIAL_SIGNUP_AGE_ERROR,
  signupSocialResumeHref,
} from "@/lib/auth-return-path"
import { getAuthSession } from "@/lib/auth"

export const metadata = { title: "Log in — Eldoria" }

type LoginPageProps = {
  searchParams: Promise<{ next?: string; redirect?: string; error?: string; social?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const providers = getSocialProviderAvailability()
  const returnPath = resolveAuthReturnFromSearchParams(params)
  const session = await getAuthSession()
  if (session?.user) redirect(returnPath)
  const social = parseSocialProvider(params.social)
  if (params.error === SOCIAL_SIGNUP_AGE_ERROR && social) {
    redirect(signupSocialResumeHref(returnPath, social))
  }
  return <AuthForm mode="login" providers={providers} returnPath={returnPath} />
}