"use client"

import { useEffect, useState } from "react"

export function useCheckoutGeo() {
  const [showWithdrawalWaiver, setShowWithdrawalWaiver] = useState(true)

  useEffect(() => {
    let cancelled = false
    void fetch("/api/billing/checkout-geo")
      .then((res) => res.json() as Promise<{ showWithdrawalWaiver?: boolean }>)
      .then((data) => {
        if (!cancelled && typeof data.showWithdrawalWaiver === "boolean") {
          setShowWithdrawalWaiver(data.showWithdrawalWaiver)
        }
      })
      .catch(() => {
        if (!cancelled) setShowWithdrawalWaiver(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return showWithdrawalWaiver
}