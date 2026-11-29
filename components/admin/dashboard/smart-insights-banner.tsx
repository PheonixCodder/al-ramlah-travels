import * as React from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Sparkles,
  TrendingUp,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface SmartInsightItem {
  type: "warning" | "opportunity" | "info"
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
}

export function SmartInsightsBanner({
  insights,
}: {
  insights: SmartInsightItem[]
}) {
  if (insights.length === 0) return null

  return (
    <Card className="border-gold-border/60 bg-card shadow-xs">
      <CardHeader className="border-b border-border/80 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-gold-text">
              <Sparkles className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="font-display text-base font-bold text-foreground">
                Executive Smart Insights &amp; Operational Alerts
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Real-time intelligence synthesized from pilgrim inquiries and
                inventory allocations
              </CardDescription>
            </div>
          </div>
          <Badge
            variant="outline"
            className="hidden border-gold-border/60 bg-accent/50 text-xs text-gold-text tabular-nums sm:inline-flex"
          >
            <span className="font-mono font-semibold">{insights.length}</span>{" "}
            Active
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {insights.map((item, idx) => {
            const isWarning = item.type === "warning"
            const isOpportunity = item.type === "opportunity"

            return (
              <Alert
                key={`${item.type}-${idx}`}
                variant={isWarning ? "destructive" : "default"}
                className={cn(
                  "flex flex-col justify-between gap-3 p-3.5",
                  isWarning
                    ? "border-status-danger-border bg-status-danger-bg text-status-danger"
                    : isOpportunity
                      ? "border-status-success-border bg-status-success-bg text-status-success"
                      : "border-border bg-secondary/40 text-foreground"
                )}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <AlertTitle className="flex items-center gap-1.5 text-xs font-semibold">
                      {isWarning ? (
                        <AlertTriangle
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      ) : isOpportunity ? (
                        <TrendingUp
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Building2
                          className="size-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.title}</span>
                    </AlertTitle>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] font-semibold",
                        isWarning
                          ? "border-status-danger-border bg-card text-status-danger"
                          : isOpportunity
                            ? "border-status-success-border bg-card text-status-success"
                            : "border-border bg-card text-muted-foreground"
                      )}
                    >
                      {isWarning
                        ? "Alert"
                        : isOpportunity
                          ? "Capacity"
                          : "Desk"}
                    </Badge>
                  </div>
                  <AlertDescription
                    className={cn(
                      "text-xs leading-relaxed",
                      isWarning
                        ? "text-status-danger/90"
                        : isOpportunity
                          ? "text-status-success/90"
                          : "text-muted-foreground"
                    )}
                  >
                    {item.description}
                  </AlertDescription>
                </div>

                {item.actionLabel && item.actionHref && (
                  <div className="border-t border-border/50 pt-2">
                    <Button
                      variant="link"
                      size="xs"
                      className="h-auto px-0 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      render={<Link href={item.actionHref} />}
                      nativeButton={false}
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight data-icon="inline-end" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </Alert>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
