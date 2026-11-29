"use client"

import React from "react"
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Plane,
  Building,
  Car,
  Compass,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { usePlanner, type WizardStepId } from "./planner-context"

function StepIconRenderer({
  id,
  className,
}: {
  id: WizardStepId
  className?: string
}) {
  switch (id) {
    case "setup":
      return <Calendar className={className} aria-hidden="true" />
    case "flights":
      return <Plane className={className} aria-hidden="true" />
    case "hotels":
      return <Building className={className} aria-hidden="true" />
    case "transport":
      return <Car className={className} aria-hidden="true" />
    case "ziyarat":
      return <Compass className={className} aria-hidden="true" />
    case "review":
      return <ShieldCheck className={className} aria-hidden="true" />
  }
}

export function WizardStepperHeader() {
  const { wizardSteps, currentStepIndex, activeStep, goToStep } = usePlanner()

  const totalSteps = wizardSteps.length
  const progressPercent = Math.round(((currentStepIndex + 1) / totalSteps) * 100)

  const stepGridClass =
    totalSteps === 6
      ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
      : totalSteps === 5
        ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
        : totalSteps === 4
          ? "grid grid-cols-2 sm:grid-cols-4"
          : totalSteps === 3
            ? "grid grid-cols-3"
            : totalSteps === 2
              ? "grid grid-cols-2"
              : "flex flex-wrap items-center"

  return (
    <Card className="mb-6 w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
      <CardContent className="p-4 sm:p-5">
        {/* Top Progress Info */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-gold-border bg-secondary px-2.5 py-0.5 text-xs font-semibold text-gold-text"
            >
              <Sparkles className="size-3 text-gold-text" aria-hidden="true" />
              <span>
                Step {currentStepIndex + 1} of {totalSteps}
              </span>
            </Badge>
            <span className="hidden text-xs font-semibold text-foreground sm:inline">
              {activeStep.title}
            </span>
          </div>

          <span className="text-xs font-bold text-primary tabular-nums">
            {progressPercent}% Complete
          </span>
        </div>

        {/* Progress Bar */}
        <Progress
          value={progressPercent}
          aria-label="Custom Umrah itinerary completion progress"
          className="gap-0 *:data-[slot=progress-track]:h-2 *:data-[slot=progress-track]:border *:data-[slot=progress-track]:border-border *:data-[slot=progress-track]:bg-secondary [&_[data-slot=progress-indicator]]:bg-primary [&_[data-slot=progress-indicator]]:motion-reduce:transition-none"
        />

        {/* Clickable Step Pills / Tabs */}
        <div className={cn("mt-4 gap-1.5 pt-0.5 sm:gap-2", stepGridClass)}>
          {wizardSteps.map((step, idx) => {
            const isCompleted = idx < currentStepIndex
            const isActive = idx === currentStepIndex

            return (
              <Button
                key={step.id}
                type="button"
                variant={
                  isActive ? "default" : isCompleted ? "secondary" : "outline"
                }
                size="sm"
                onClick={() => goToStep(step.id)}
                className={cn(
                  "h-auto w-full justify-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors motion-reduce:transition-none sm:gap-1.5 sm:px-2.5",
                  isActive && "border-gold-border bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover",
                  isCompleted &&
                    "border-primary/20 bg-primary/10 text-primary hover:bg-primary/15",
                  !isActive &&
                    !isCompleted &&
                    "border-border bg-background text-muted-foreground hover:border-gold-border hover:text-foreground"
                )}
              >
                {isCompleted ? (
                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-2.5 stroke-[3]" aria-hidden="true" />
                  </span>
                ) : (
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                      isActive
                        ? "bg-gold text-gold-foreground"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    {step.stepNumber}
                  </span>
                )}

                <StepIconRenderer
                  id={step.id}
                  className="size-3.5 shrink-0 opacity-85"
                />
                <span className="tracking-tight whitespace-nowrap">
                  {step.shortTitle}
                </span>
              </Button>
            )
          })}
        </div>

        {/* Active Step Banner */}
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gold-border/60 bg-secondary text-gold-text shadow-2xs">
              <StepIconRenderer id={activeStep.id} className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-primary sm:text-lg">
                {activeStep.title}
              </h3>
              <p className="text-xs leading-snug text-muted-foreground">
                {activeStep.subtitle}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function WizardBottomNav() {
  const {
    wizardSteps,
    currentStepIndex,
    activeStep,
    goToPrevStep,
    goToNextStep,
  } = usePlanner()

  const totalSteps = wizardSteps.length
  const isFirstStep = currentStepIndex === 0
  const isLastStep = currentStepIndex === totalSteps - 1

  const prevStep = isFirstStep ? null : wizardSteps[currentStepIndex - 1]
  const nextStep = isLastStep ? null : wizardSteps[currentStepIndex + 1]

  return (
    <Card className="mt-2 w-full rounded-2xl border border-border bg-secondary py-0 shadow-xs ring-0">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Previous Button */}
          <div>
            {!isFirstStep && prevStep ? (
              <Button
                type="button"
                variant="outline"
                onClick={goToPrevStep}
                className="h-auto rounded-xl border-border bg-card px-3 py-2.5 text-xs font-semibold text-foreground whitespace-nowrap shadow-xs transition-colors hover:border-gold-border hover:bg-background motion-reduce:transition-none sm:px-4 sm:text-sm"
              >
                <ArrowLeft
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Previous:</span>
                <span>{prevStep.shortTitle}</span>
              </Button>
            ) : (
              <div className="hidden pl-1 text-xs font-medium text-muted-foreground italic sm:block">
                Step 1: Initial Setup
              </div>
            )}
          </div>

          {/* Center: Step Indicator */}
          <div className="text-center">
            <span className="text-xs font-semibold text-gold-text tabular-nums">
              Step {currentStepIndex + 1} of {totalSteps}
            </span>
            <p className="hidden text-xs text-muted-foreground md:block">
              {activeStep.shortTitle}
            </p>
          </div>

          {/* Right: Next Step / Action */}
          <div>
            {!isLastStep && nextStep ? (
              <Button
                type="button"
                onClick={goToNextStep}
                className="group h-auto rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground whitespace-nowrap shadow-md shadow-primary/20 transition-colors hover:bg-primary-hover motion-reduce:transition-none sm:px-5 sm:text-sm"
              >
                <span>Continue to {nextStep.shortTitle}</span>
                <ArrowRight
                  className="size-4 text-gold transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Button>
            ) : (
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href="#lead-contact-form" />}
                className="h-auto rounded-xl border-gold-border bg-card px-3 py-2.5 text-xs font-bold text-primary whitespace-nowrap shadow-xs transition-colors hover:bg-background motion-reduce:transition-none sm:px-4 sm:text-sm"
              >
                <Sparkles
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>Fill Details Below</span>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
