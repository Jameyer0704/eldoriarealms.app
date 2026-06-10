import { toNextJsHandler } from "better-auth/next-js"
import { auth } from "@/lib/auth-server"

// Handles all Better Auth endpoints, including the Stripe webhook at
// /api/auth/stripe/webhook (signature-verified by the plugin).
export const { GET, POST } = toNextJsHandler(auth)
