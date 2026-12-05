// Shared guard for the Stripe setup scripts. They create objects in whatever
// account the secret key points at, so a live key must never be used here.
// Live products, prices, and the production webhook are created in the
// Dashboard. See the pull request checklist.

function isLiveKey(key) {
  return key.startsWith("sk_live_") || key.startsWith("rk_live_") || key.startsWith("rkcs_live_")
}

function isTestKey(key) {
  return key.startsWith("sk_test_") || key.startsWith("rk_test_") || key.startsWith("rkcs_test_")
}

export function assertTestModeKey(key) {
  if (!key) {
    console.error("STRIPE_SECRET_KEY is not set")
    process.exit(1)
  }
  if (isLiveKey(key)) {
    console.error(
      "Refusing to run with a live Stripe key. Create live products, prices, and the webhook in the Dashboard. Nothing was created.",
    )
    process.exit(1)
  }
  if (!isTestKey(key)) {
    console.error("STRIPE_SECRET_KEY must be a test-mode key (sk_test_, rk_test_, or rkcs_test_).")
    process.exit(1)
  }
}
