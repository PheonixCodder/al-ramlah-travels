"use client"

import * as React from "react"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export function VoucherPrintButton() {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90"
    >
      <Printer className="size-3.5" />
      <span>Print / Save as PDF</span>
    </Button>
  )
}
