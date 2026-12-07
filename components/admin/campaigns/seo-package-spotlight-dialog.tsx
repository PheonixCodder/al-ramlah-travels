"use client"

import * as React from "react"
import {
  AlertTriangle,
  Building2,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Film,
  Globe,
  ListChecks,
  Loader2,
  MapPin,
  MessageSquare,
  Play,
  RefreshCw,
  Search,
  Send,
  Share2,
} from "lucide-react"

import { getSeoSocialSpotlightCandidatesAction } from "@/app/actions/seo-social-spotlight"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import {
  SOCIAL_KNOWLEDGE_GRAPH_CHECKLIST,
  type SeoSpotlightCandidate,
  type SeoSpotlightPresetId,
  type SocialKnowledgeGraphChecklistItem,
} from "@/lib/social/seo-social-spotlight"
import type { SocialProviderId } from "@/lib/social/types"
import { cn } from "@/lib/utils"

export interface SeoSpotlightComposerPayload {
  title: string
  campaignTag: string
  globalCaption: string
  firstComment: string
  platformCaptions: Partial<
    Record<SocialProviderId, { caption?: string; firstComment?: string }>
  >
  gmbCallToActionType: "BOOK" | "LEARN_MORE"
  gmbCallToActionUrl: string
  presetLabel: string
}

export interface SeoPackageSpotlightDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onApplyToComposer: (payload: SeoSpotlightComposerPayload) => void
  initialCandidates?: SeoSpotlightCandidate[]
  checklist?: readonly SocialKnowledgeGraphChecklistItem[]
}

const PLATFORM_TABS: Array<{
  id: SocialProviderId
  label: string
  icon: React.ComponentType<{
    className?: string
    "aria-hidden"?: boolean | "true" | "false"
  }>
}> = [
  { id: "gmb", label: "Google Business", icon: MapPin },
  { id: "instagram", label: "Instagram", icon: Camera },
  { id: "facebook", label: "Facebook", icon: Share2 },
  { id: "youtube", label: "YouTube", icon: Play },
  { id: "tiktok", label: "TikTok", icon: Film },
]

export function SeoPackageSpotlightDialog({
  open,
  onOpenChange,
  onApplyToComposer,
  initialCandidates,
  checklist = SOCIAL_KNOWLEDGE_GRAPH_CHECKLIST,
}: SeoPackageSpotlightDialogProps) {
  const [candidates, setCandidates] = React.useState<SeoSpotlightCandidate[]>(
    () => initialCandidates ?? []
  )
  const [checklistItems, setChecklistItems] = React.useState<
    readonly SocialKnowledgeGraphChecklistItem[]
  >(() => checklist)
  const [hasFetchedLive, setHasFetchedLive] = React.useState(() =>
    Boolean(initialCandidates && initialCandidates.length > 0)
  )
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const [selectedPresetId, setSelectedPresetId] =
    React.useState<SeoSpotlightPresetId>("lahore_15_days")
  const [activeMainTab, setActiveMainTab] = React.useState<
    "spotlight" | "checklist"
  >("spotlight")
  const [activePlatform, setActivePlatform] =
    React.useState<SocialProviderId>("gmb")
  const [captionEdits, setCaptionEdits] = React.useState<
    Record<string, string>
  >({})
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)

  const copyResetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  )

  React.useEffect(() => {
    return () => {
      if (copyResetTimerRef.current) {
        clearTimeout(copyResetTimerRef.current)
      }
    }
  }, [])

  React.useEffect(() => {
    if (!open || hasFetchedLive) return
    let cancelled = false

    void getSeoSocialSpotlightCandidatesAction({})
      .then((res) => {
        if (cancelled) return
        if (res.success && res.candidates && res.candidates.length > 0) {
          setCandidates(res.candidates)
          if (res.checklist && res.checklist.length > 0) {
            setChecklistItems(res.checklist)
          }
          setLoadError(null)
        } else {
          setLoadError(
            res.error || "Unable to load live SEO Spotlight candidates."
          )
        }
        setHasFetchedLive(true)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load live SEO Spotlight candidates."
        )
        setHasFetchedLive(true)
      })

    return () => {
      cancelled = true
    }
  }, [open, hasFetchedLive])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    setLoadError(null)
    try {
      const res = await getSeoSocialSpotlightCandidatesAction({})
      if (res.success && res.candidates && res.candidates.length > 0) {
        setCandidates(res.candidates)
        if (res.checklist && res.checklist.length > 0) {
          setChecklistItems(res.checklist)
        }
        setHasFetchedLive(true)
        toast.add({
          title: "Live SEO catalog refreshed",
          description: `Loaded retail PKR rates across ${res.candidates.length} spotlight presets.`,
          type: "success",
        })
      } else {
        setLoadError(
          res.error || "Unable to refresh live SEO Spotlight candidates."
        )
      }
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Unable to refresh live SEO Spotlight candidates."
      )
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleCopyText = async (key: string, value: string, label: string) => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
      }
      setCopiedKey(key)
      if (copyResetTimerRef.current) {
        clearTimeout(copyResetTimerRef.current)
      }
      copyResetTimerRef.current = setTimeout(() => {
        setCopiedKey(null)
      }, 2000)
      toast.add({
        title: `${label} copied`,
        description: "Ready to paste directly into your social or GBP profile.",
        type: "success",
      })
    } catch {
      toast.add({
        title: "Copy failed",
        description: "Please select the text and copy manually.",
        type: "error",
      })
    }
  }

  const activeCandidate = React.useMemo(() => {
    if (candidates.length === 0) return null
    return (
      candidates.find((c) => c.presetId === selectedPresetId) ?? candidates[0]!
    )
  }, [candidates, selectedPresetId])

  const resolvePlatformCaption = React.useCallback(
    (candidate: SeoSpotlightCandidate, provider: SocialProviderId): string => {
      const editKey = `${candidate.presetId}:${provider}`
      return captionEdits[editKey] ?? candidate.platforms[provider].caption
    },
    [captionEdits]
  )

  const handleApplyToComposer = () => {
    if (!activeCandidate) return

    const gmbCaption = resolvePlatformCaption(activeCandidate, "gmb")
    const igCaption = resolvePlatformCaption(activeCandidate, "instagram")
    const fbCaption = resolvePlatformCaption(activeCandidate, "facebook")
    const ytCaption = resolvePlatformCaption(activeCandidate, "youtube")
    const ttCaption = resolvePlatformCaption(activeCandidate, "tiktok")

    onApplyToComposer({
      title: activeCandidate.campaignTitle.slice(0, 100),
      campaignTag: activeCandidate.campaignTag,
      globalCaption: fbCaption,
      firstComment: activeCandidate.globalFirstComment,
      platformCaptions: {
        instagram: {
          caption: igCaption,
          firstComment: activeCandidate.platforms.instagram.firstComment,
        },
        facebook: {
          caption: fbCaption,
          firstComment: activeCandidate.platforms.facebook.firstComment,
        },
        tiktok: {
          caption: ttCaption,
          firstComment: activeCandidate.platforms.tiktok.firstComment,
        },
        youtube: {
          caption: ytCaption,
          firstComment: activeCandidate.platforms.youtube.firstComment,
        },
        gmb: {
          caption: gmbCaption,
        },
      },
      gmbCallToActionType:
        activeCandidate.platforms.gmb.gmbCallToActionType ?? "BOOK",
      gmbCallToActionUrl: activeCandidate.platforms.gmb.utmUrl,
      presetLabel: activeCandidate.label,
    })

    onOpenChange(false)
  }

  const isLoading =
    isRefreshing ||
    (open && !hasFetchedLive && candidates.length === 0 && !loadError)

  const activePlatformCopy = activeCandidate
    ? activeCandidate.platforms[activePlatform]
    : null
  const activeCaptionText =
    activeCandidate && activePlatformCopy
      ? resolvePlatformCaption(activeCandidate, activePlatform)
      : ""

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto p-5 sm:p-6">
        <DialogHeader>
          <div className="flex flex-col gap-3 pr-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
                <Search
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>SEO Package Spotlight &amp; GBP Generator</span>
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                Build Google-Search-indexed Local Pack Updates and Core 5 social
                captions directly from live retail PKR catalog inventory.
              </DialogDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={handleRefresh}
              className="h-8 shrink-0 cursor-pointer border-gold-border text-xs font-semibold text-primary transition-colors hover:bg-accent active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
              <RefreshCw
                className={cn(
                  "size-3.5 text-gold-text motion-reduce:animate-none",
                  isLoading && "animate-spin"
                )}
                data-icon="inline-start"
                aria-hidden="true"
              />
              <span>Refresh Live Rates</span>
            </Button>
          </div>
        </DialogHeader>

        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleRefresh}
              className="cursor-pointer border-status-danger-border bg-background text-status-danger active:opacity-90 disabled:opacity-50"
            >
              Retry
            </Button>
          </div>
        )}

        <Tabs
          value={activeMainTab}
          onValueChange={(v) =>
            setActiveMainTab(v as "spotlight" | "checklist")
          }
          className="flex flex-col gap-4"
        >
          <TabsList className="h-auto w-fit rounded-lg border border-border bg-secondary p-0.5">
            <TabsTrigger
              value="spotlight"
              className="h-auto flex-none cursor-pointer gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs"
            >
              <Globe className="size-3.5" aria-hidden="true" />
              <span>5-Channel Spotlight Copy</span>
            </TabsTrigger>
            <TabsTrigger
              value="checklist"
              className="h-auto flex-none cursor-pointer gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs"
            >
              <ListChecks className="size-3.5" aria-hidden="true" />
              <span>Google &amp; Social Ranking Checklist</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="spotlight" className="flex flex-col gap-4">
            {isLoading && candidates.length === 0 ? (
              <div
                role="status"
                aria-busy="true"
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-secondary/40 p-10 text-xs font-medium text-muted-foreground"
              >
                <Loader2
                  className="size-4 animate-spin text-gold-text motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>
                  Querying active Umrah packages and generating SEO spotlight
                  copy…
                </span>
              </div>
            ) : activeCandidate && activePlatformCopy ? (
              <>
                {/* 6 High-Intent SEO Presets */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {candidates.map((preset) => {
                    const isSelected =
                      preset.presetId === activeCandidate.presetId
                    return (
                      <button
                        key={preset.presetId}
                        type="button"
                        onClick={() => setSelectedPresetId(preset.presetId)}
                        className={cn(
                          "flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                          isSelected
                            ? "border-primary bg-primary/10 ring-1 ring-primary"
                            : "border-border bg-card hover:border-gold-border hover:bg-secondary/40"
                        )}
                      >
                        <span className="text-xs font-bold text-foreground">
                          {preset.label}
                        </span>
                        <span className="text-[11px] font-semibold text-primary tabular-nums">
                          {preset.priceAnchorLabel}
                        </span>
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                          {preset.summary.activePackagesCount > 0
                            ? `${preset.summary.activePackagesCount} live pkg${preset.summary.activePackagesCount === 1 ? "" : "s"}`
                            : "Custom inquiry"}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Live Retail Catalog Anchor Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-border bg-accent/35 px-4 py-3 text-xs">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className="border-gold-border bg-card text-[11px] font-semibold text-primary"
                      >
                        {activeCandidate.badge}
                      </Badge>
                      <span className="font-bold text-foreground">
                        {activeCandidate.primaryKeyword}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                      <span>
                        Carrier:{" "}
                        <strong className="text-foreground">
                          {activeCandidate.summary.sampleAirlineName ||
                            "Saudia, PIA & Gulf Carriers"}
                        </strong>
                      </span>
                      <span>
                        Haram proximity:{" "}
                        <strong className="text-foreground tabular-nums">
                          {activeCandidate.summary.closestMakkahMeters !== null
                            ? `${activeCandidate.summary.closestMakkahMeters}m`
                            : "Verified"}
                        </strong>
                      </span>
                      <a
                        href={activeCandidate.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="truncate">
                          {activeCandidate.canonicalUrl}
                        </span>
                        <ExternalLink
                          className="size-3 shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </div>

                  <Badge className="bg-primary text-xs font-bold text-primary-foreground tabular-nums">
                    {activeCandidate.priceAnchorLabel}
                  </Badge>
                </div>

                {/* 5 Core Platform Tabs */}
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <Tabs
                      value={activePlatform}
                      onValueChange={(v) =>
                        setActivePlatform(v as SocialProviderId)
                      }
                    >
                      <TabsList
                        variant="line"
                        className="flex h-auto w-full flex-wrap justify-start gap-1 border-b border-border pb-1"
                      >
                        {PLATFORM_TABS.map((tab) => {
                          const TabIcon = tab.icon
                          return (
                            <TabsTrigger
                              key={tab.id}
                              value={tab.id}
                              className="flex h-auto flex-none cursor-pointer items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:after:opacity-0"
                            >
                              <TabIcon
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{tab.label}</span>
                            </TabsTrigger>
                          )
                        })}
                      </TabsList>
                    </Tabs>

                    <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                      <span className="font-mono">
                        {activeCaptionText.length.toLocaleString("en-US")} /{" "}
                        {activePlatformCopy.maxCharacters.toLocaleString(
                          "en-US"
                        )}
                      </span>{" "}
                      chars
                    </span>
                  </div>

                  {/* YouTube <=100c Title Bar */}
                  {activePlatform === "youtube" &&
                    activePlatformCopy.youtubeTitle && (
                      <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-secondary/40 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">
                            YouTube Shorts Title (
                            <span className="font-mono tabular-nums">
                              {activePlatformCopy.youtubeTitle.length}
                            </span>{" "}
                            / 100 chars)
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() =>
                              handleCopyText(
                                `${activeCandidate.presetId}:ytTitle`,
                                activePlatformCopy.youtubeTitle!,
                                "YouTube title"
                              )
                            }
                            className="h-6 cursor-pointer border-border text-[11px] font-semibold active:opacity-90 disabled:opacity-50"
                          >
                            {copiedKey ===
                            `${activeCandidate.presetId}:ytTitle` ? (
                              <Check
                                className="size-3 text-status-success"
                                data-icon="inline-start"
                                aria-hidden="true"
                              />
                            ) : (
                              <Copy
                                className="size-3"
                                data-icon="inline-start"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {copiedKey ===
                              `${activeCandidate.presetId}:ytTitle`
                                ? "Copied"
                                : "Copy Title"}
                            </span>
                          </Button>
                        </div>
                        <p className="text-xs font-semibold text-foreground">
                          {activePlatformCopy.youtubeTitle}
                        </p>
                      </div>
                    )}

                  {/* Main Platform Caption / GBP Update */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="seo-spotlight-caption-textarea"
                        className="text-xs font-bold text-foreground"
                      >
                        {activePlatform === "gmb"
                          ? "Google Business Profile Update Copy (Keyword + PKR in first 90 chars)"
                          : `${activePlatformCopy.providerLabel} Caption & Search Hashtags`}
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() =>
                          handleCopyText(
                            `${activeCandidate.presetId}:${activePlatform}:caption`,
                            activeCaptionText,
                            `${activePlatformCopy.providerLabel} caption`
                          )
                        }
                        className="h-7 cursor-pointer border-gold-border text-xs font-semibold text-primary active:opacity-90 disabled:opacity-50"
                      >
                        {copiedKey ===
                        `${activeCandidate.presetId}:${activePlatform}:caption` ? (
                          <Check
                            className="size-3 text-status-success"
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy
                            className="size-3 text-gold-text"
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {copiedKey ===
                          `${activeCandidate.presetId}:${activePlatform}:caption`
                            ? "Copied"
                            : "Copy Caption"}
                        </span>
                      </Button>
                    </div>
                    <Textarea
                      id="seo-spotlight-caption-textarea"
                      rows={8}
                      value={activeCaptionText}
                      onChange={(e) => {
                        const val = e.target.value
                        setCaptionEdits((prev) => ({
                          ...prev,
                          [`${activeCandidate.presetId}:${activePlatform}`]:
                            val,
                        }))
                      }}
                      className="bg-background font-sans text-xs leading-relaxed"
                    />
                  </div>

                  {/* Canonical UTM Link Bar */}
                  <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-secondary/45 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {activePlatform === "gmb"
                          ? "Google Business Profile CTA Link (Book Button URL)"
                          : "Canonical Spoke UTM Link"}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() =>
                          handleCopyText(
                            `${activeCandidate.presetId}:${activePlatform}:utm`,
                            activePlatformCopy.utmUrl,
                            "UTM link"
                          )
                        }
                        className="h-6 cursor-pointer border-border text-[11px] font-semibold active:opacity-90 disabled:opacity-50"
                      >
                        {copiedKey ===
                        `${activeCandidate.presetId}:${activePlatform}:utm` ? (
                          <Check
                            className="size-3 text-status-success"
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy
                            className="size-3"
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {copiedKey ===
                          `${activeCandidate.presetId}:${activePlatform}:utm`
                            ? "Copied"
                            : "Copy UTM Link"}
                        </span>
                      </Button>
                    </div>
                    <code className="block break-all font-mono text-[11px] text-primary">
                      {activePlatformCopy.utmUrl}
                    </code>
                  </div>

                  {/* First Comment Plug */}
                  {activePlatform !== "gmb" && (
                    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-secondary/35 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                          <MessageSquare
                            className="size-3.5 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>First Comment UTM &amp; WhatsApp Plug</span>
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            handleCopyText(
                              `${activeCandidate.presetId}:${activePlatform}:comment`,
                              activePlatformCopy.firstComment,
                              "First comment"
                            )
                          }
                          className="h-6 cursor-pointer border-border text-[11px] font-semibold active:opacity-90 disabled:opacity-50"
                        >
                          {copiedKey ===
                          `${activeCandidate.presetId}:${activePlatform}:comment` ? (
                            <Check
                              className="size-3 text-status-success"
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy
                              className="size-3"
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {copiedKey ===
                            `${activeCandidate.presetId}:${activePlatform}:comment`
                              ? "Copied"
                              : "Copy Comment"}
                          </span>
                        </Button>
                      </div>
                      <p className="whitespace-pre-line text-xs text-muted-foreground">
                        {activePlatformCopy.firstComment}
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </TabsContent>

          <TabsContent value="checklist" className="flex flex-col gap-3">
            <div className="rounded-xl border border-gold-border bg-accent/35 p-4 text-xs text-foreground">
              <div className="flex items-center gap-2 font-bold text-primary">
                <Building2
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>
                  Social and Google Business Profile Knowledge Graph Loop
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Complete these 5 actions so Google Search connects Al Ramlah
                Travels Lahore Cantt with every official social handle and Local
                Pack update.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {checklistItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground tabular-nums">
                      {item.stepNumber}
                    </span>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-foreground">
                          {item.title}
                        </span>
                        <Badge
                          variant="outline"
                          className="border-border text-[11px] font-medium text-muted-foreground"
                        >
                          {item.channel}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {item.actionSummary}
                      </p>
                      <code className="break-all font-mono text-[11px] text-primary">
                        {item.verificationTarget}
                      </code>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() =>
                      handleCopyText(
                        `chk:${item.id}`,
                        item.verificationTarget,
                        "Checklist target"
                      )
                    }
                    className="h-7 shrink-0 cursor-pointer border-border text-[11px] font-semibold active:opacity-90 disabled:opacity-50"
                  >
                    {copiedKey === `chk:${item.id}` ? (
                      <Check
                        className="size-3 text-status-success"
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy
                        className="size-3"
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {copiedKey === `chk:${item.id}` ? "Copied" : "Copy"}
                    </span>
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-muted-foreground">
            Copy any caption right away, or load all 5 tailored platform drafts
            into the Social Composer.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer active:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!activeCandidate || isLoading}
              onClick={handleApplyToComposer}
              className="cursor-pointer bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90 active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <Send
                className="size-3.5 text-gold"
                data-icon="inline-start"
                aria-hidden="true"
              />
              <span>Load into Composer</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
