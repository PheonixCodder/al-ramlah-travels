"use client"

import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export function VoucherPrintButton() {
  return (
    <Button
      type="button"
      onClick={() => {
        if (typeof window !== "undefined") {
          window.print()
        }
      }}
      className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 print:hidden"
    >
      <Printer className="size-4 text-gold" aria-hidden="true" />
      <span>Print / Save PDF Voucher</span>
    </Button>
  )
}
