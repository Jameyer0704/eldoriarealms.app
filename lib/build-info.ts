export function getBuildId(): string {
  return (
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ??
    process.env.VERCEL_DEPLOYMENT_ID ??
    process.env.BUILD_ID ??
    "dev"
  )
}