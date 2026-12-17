"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Globe,
  Heart,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  MessageSquare,
  MousePointerClick,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  UploadCloud,
  X,
} from "lucide-react"

import {
  cancelScheduledPostAction,
  createScheduledSocialPostAction,
  generateArtFirstCommentAction,
  generateSocialCaptionsCopilotAction,
  getNextFreeSocialSlotAction,
  getTikTokCreatorInfoAction,
  retryFailedPostTargetAction,
  syncAllPublishedPostsAnalyticsAction,
  syncSocialPostAnalyticsAction,
  type SafeSocialIntegration,
} from "@/app/actions/social-scheduler"
import { CampaignRealtimeStatus } from "@/components/admin/campaigns/campaign-realtime-status"
import {
  SeoPackageSpotlightDialog,
  type SeoSpotlightComposerPayload,
} from "@/components/admin/campaigns/seo-package-spotlight-dialog"
import { SocialCalendarView } from "@/components/admin/campaigns/social-calendar-view"
import { SocialPlatformPreview } from "@/components/admin/campaigns/social-platform-preview"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { toast } from "@/components/ui/toast"
import type { SocialPostAnalyticsData } from "@/db/schema/social-scheduler"
import { DEFAULT_OFFICE_ADDRESS } from "@/lib/company-info"
import {
  aggregateCampaignAnalytics,
  computeEngagementRate,
  type PostTargetAnalyticsSnapshot,
} from "@/lib/social/analytics-aggregate"
import { buildArtFirstCommentPlug } from "@/lib/social/first-comment"
import {
  formatPktDateTimeLocal,
  parsePktDateTimeLocal,
  parsePktSlotToUtc,
} from "@/lib/social/time-slots"
import type {
  EngagementPlugConfig,
  PlatformCaptionsMap,
  SocialPostFormat,
  SocialProviderId,
  TikTokCreatorInfo,
  TikTokPrivacyLevel,
} from "@/lib/social/types"
import { cn } from "@/lib/utils"

// ==========================================
// 1. DATA CONTRACTS & PURE HELPERS
// ==========================================

export type { SafeSocialIntegration }

export interface CampaignsSummaryCounts {
  totalScheduledPosts: number
  postsPage: number
  postsPageSize: number
}

export interface CampaignsCompanyInfo {
  officeAddress: string
  primaryWhatsapp: string
  normalizedWhatsapp: string
  hotlineDisplay: string
}

export type CampaignsTabKey = "social"

export function normalizeCampaignsTab(
  _raw?: string | null | undefined
): CampaignsTabKey {
  void _raw
  return "social"
}

/**
 * Validates composer media URLs on the client before submitting, rejecting
 * ephemeral browser `blob:` URLs, `data:`/`file:` URIs, and non-HTTPS links (`T-070`).
 */
export function isValidSocialComposerMediaUrl(rawUrl: string): {
  valid: boolean
  error?: string
} {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { valid: false, error: "Media URL cannot be empty." }
  }
  if (/^blob:/i.test(trimmed)) {
    return {
      valid: false,
      error:
        "Temporary browser blob: URLs cannot be saved. Please upload media to Cloudflare R2 first.",
    }
  }
  if (/^(file|data|javascript|vbscript):/i.test(trimmed)) {
    return {
      valid: false,
      error:
        "Local file: and data: URIs are not permitted for social publishing.",
    }
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "https:") {
      return {
        valid: false,
        error: "Social media URLs must use HTTPS (Cloudflare R2).",
      }
    }
    return { valid: true }
  } catch {
    return {
      valid: false,
      error: "Media URL must be a valid absolute HTTPS URL.",
    }
  }
}

export interface ScheduledPostTargetItem {
  id: string
  scheduledPostId: string
  integrationId: string
  status: "pending" | "publishing" | "published" | "failed" | "skipped"
  publishedUrl: string | null
  externalPostId: string | null
  firstCommentExternalId?: string | null
  firstCommentPostedAt?: Date | string | null
  analyticsData?: SocialPostAnalyticsData | null
  idempotencyKey: string
  errorMessage: string | null
  publishedAt: Date | null
  attemptCount: number
  integration: {
    id: string
    name: string
    provider: "instagram" | "facebook" | "tiktok" | "youtube" | "gmb"
    handle: string | null
    avatarUrl: string | null
  }
}

export interface ScheduledPostItem {
  id: string
  postAssetId?: string | null
  caption: string
  postType: "single_image" | "carousel" | "video" | "story" | "offer"
  postFormat?: SocialPostFormat
  firstComment?: string | null
  platformCaptions?: PlatformCaptionsMap
  engagementPlugConfig?: EngagementPlugConfig | null
  mediaUrls: string[]
  socialJpegUrls: string[]
  campaignStage: "step_1_spotlight_hook" | "step_2_all_packages" | "standalone"
  pairedFollowUpPostId: string | null
  twoStepDelayMinutes: number
  status:
    | "draft"
    | "scheduled"
    | "publishing"
    | "completed"
    | "partially_failed"
    | "failed"
    | "cancelled"
  scheduledFor: Date
  triggerRunId: string | null
  createdAt: Date
  targets: ScheduledPostTargetItem[]
  postAsset?: {
    id: string
    postCode: string
    title: string
    imageUrl: string
    kind: string
  } | null
}

export interface CampaignsHubClientProps {
  initialNowMs?: number
  userRole?: "super_admin" | "staff"
  companyInfo?: CampaignsCompanyInfo
  tiktokDirectPostApproved?: boolean
  gbpApiApproved?: boolean
  summaryCounts?: CampaignsSummaryCounts
  degradedWarnings?: string[]
  socialIntegrations: SafeSocialIntegration[]
  scheduledPosts: ScheduledPostItem[]
}

const CORE_5_PLATFORMS: Array<{
  id: SocialProviderId
  name: string
  badge: string
  color: string
}> = [
  {
    id: "instagram",
    name: "Instagram Business",
    badge: "IG",
    color: "bg-accent text-accent-foreground border-gold-border",
  },
  {
    id: "facebook",
    name: "Facebook Pages",
    badge: "FB",
    color: "bg-status-info-bg text-status-info border-status-info-border",
  },
  {
    id: "tiktok",
    name: "TikTok Business",
    badge: "TikTok",
    color: "bg-secondary text-foreground border-border",
  },
  {
    id: "youtube",
    name: "YouTube Channel",
    badge: "YT",
    color: "bg-status-danger-bg text-status-danger border-status-danger-border",
  },
  {
    id: "gmb",
    name: "Google Business Profile",
    badge: "GMB",
    color:
      "bg-status-success-bg text-status-success border-status-success-border",
  },
]

const PLATFORM_DISPLAY_NAMES: Record<SocialProviderId, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  gmb: "Google Business",
}

const FORMAT_DISPLAY_NAMES: Record<SocialPostFormat, string> = {
  FEED: "Feed",
  REEL: "Reel",
  STORY: "Story",
}

function getRenderableImagePreviewUrl(
  url: string | null | undefined
): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!trimmed) return null
  const pathPart = trimmed.split(/[?#]/)[0]?.toLowerCase() || ""
  if (
    pathPart.endsWith(".mp4") ||
    pathPart.endsWith(".mov") ||
    pathPart.endsWith(".webm") ||
    pathPart.endsWith(".m4v") ||
    pathPart.endsWith(".pdf")
  ) {
    return null
  }
  return trimmed
}

function isPdfAssetUrl(url: string): boolean {
  const pathPart = url.trim().split(/[?#]/)[0]?.toLowerCase() || ""
  return pathPart.endsWith(".pdf")
}

function hasVideoMediaUrl(urls: string[]): boolean {
  return urls.some((url) => {
    const pathPart = url.trim().split(/[?#]/)[0]?.toLowerCase() || ""
    return (
      pathPart.endsWith(".mp4") ||
      pathPart.endsWith(".mov") ||
      pathPart.endsWith(".webm") ||
      pathPart.endsWith(".m4v")
    )
  })
}

function formatDateSafe(val: Date | string | null | undefined): string {
  if (!val) return "-"
  const d = typeof val === "string" ? new Date(val) : val
  if (isNaN(d.getTime())) return "-"
  return d.toLocaleDateString("en-PK", {
    timeZone: "Asia/Karachi",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function isRealTriggerRunId(runId: string | null | undefined): runId is string {
  return Boolean(
    runId && runId.trim().length > 0 && !runId.startsWith("inline_")
  )
}

function sanitizePlatformCaptionsForSubmit(
  raw: Partial<
    Record<SocialProviderId, { caption?: string; firstComment?: string }>
  >
):
  | Partial<
      Record<SocialProviderId, { caption?: string; firstComment?: string }>
    >
  | undefined {
  const cleaned: Partial<
    Record<SocialProviderId, { caption?: string; firstComment?: string }>
  > = {}
  for (const provider of [
    "instagram",
    "facebook",
    "tiktok",
    "youtube",
    "gmb",
  ] as const) {
    const item = raw[provider]
    if (!item) continue
    const cap = item.caption?.trim()
    const cmt = item.firstComment?.trim()
    if (cap || cmt) {
      cleaned[provider] = {
        ...(cap ? { caption: cap } : {}),
        ...(cmt ? { firstComment: cmt } : {}),
      }
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined
}

// ==========================================
// 2. PURE CORE 5 SOCIAL HUB CLIENT
// ==========================================

export function CampaignsHubClient({
  initialNowMs,
  userRole = "staff",
  companyInfo,
  tiktokDirectPostApproved = false,
  gbpApiApproved = false,
  summaryCounts,
  degradedWarnings = [],
  socialIntegrations,
  scheduledPosts,
}: CampaignsHubClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const officeLocationLabel =
    companyInfo?.officeAddress || DEFAULT_OFFICE_ADDRESS
  const primaryWhatsappDigits =
    companyInfo?.normalizedWhatsapp || "923274029701"

  const activeIntegrations = React.useMemo(
    () => socialIntegrations.filter((i) => i.isActive),
    [socialIntegrations]
  )

  const scheduledCount = React.useMemo(
    () =>
      scheduledPosts.filter(
        (p) => p.status === "scheduled" || p.status === "publishing"
      ).length,
    [scheduledPosts]
  )
  const totalScheduledPosts =
    summaryCounts?.totalScheduledPosts ?? scheduledPosts.length
  const postsPage = summaryCounts?.postsPage ?? 1
  const postsPageSize = summaryCounts?.postsPageSize ?? 100
  const totalPostsPages = Math.max(
    1,
    Math.ceil(totalScheduledPosts / postsPageSize)
  )

  const handlePostsPageChange = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("postsPage", String(Math.max(1, nextPage)))
    router.push(`${pathname}?${params.toString()}`)
  }

  // Composer State (Standalone R2 Media + Optional Campaign Title / Reference Tag)
  const [postTitle, setPostTitle] = React.useState("")
  const [campaignTag, setCampaignTag] = React.useState("ART-UMRAH-01")
  const [caption, setCaption] = React.useState("")
  const [customMediaInput, setCustomMediaInput] = React.useState("")
  const [mediaUrls, setMediaUrls] = React.useState<string[]>([])
  const [isUploadingR2, setIsUploadingR2] = React.useState(false)

  const isVideoMedia = React.useMemo(
    () => hasVideoMediaUrl(mediaUrls),
    [mediaUrls]
  )

  const [selectedTargetIds, setSelectedTargetIds] = React.useState<string[]>(
    () =>
      activeIntegrations
        .filter((i) => {
          if (i.provider === "youtube") return false
          if (i.provider === "gmb" && !gbpApiApproved) return false
          return true
        })
        .map((i) => i.id)
  )

  const effectiveSelectedTargetIds = React.useMemo(
    () =>
      selectedTargetIds.filter((id) => {
        const integration = activeIntegrations.find((i) => i.id === id)
        if (!integration) return false
        if (integration.provider === "youtube" && !isVideoMedia) {
          return false
        }
        if (integration.provider === "gmb" && !gbpApiApproved) {
          return false
        }
        return true
      }),
    [selectedTargetIds, activeIntegrations, isVideoMedia, gbpApiApproved]
  )

  const toggleTargetIntegration = (id: string) => {
    const integration = activeIntegrations.find((i) => i.id === id)
    if (!integration) return
    if (integration.provider === "youtube" && !isVideoMedia) return
    if (integration.provider === "gmb" && !gbpApiApproved) return

    setSelectedTargetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  // TikTok Audit UX Controls State (`T-070`, `OD-11`)
  const selectedTikTokIntegration = React.useMemo(
    () =>
      activeIntegrations.find(
        (i) =>
          i.provider === "tiktok" && effectiveSelectedTargetIds.includes(i.id)
      ) || null,
    [activeIntegrations, effectiveSelectedTargetIds]
  )

  const [tiktokCreatorInfo, setTiktokCreatorInfo] =
    React.useState<TikTokCreatorInfo | null>(null)
  const [tiktokPrivacyLevel, setTiktokPrivacyLevel] = React.useState<
    TikTokPrivacyLevel | ""
  >(() => (tiktokDirectPostApproved ? "" : "SELF_ONLY"))
  const [tiktokAllowComment, setTiktokAllowComment] = React.useState(false)
  const [tiktokAllowDuet, setTiktokAllowDuet] = React.useState(false)
  const [tiktokAllowStitch, setTiktokAllowStitch] = React.useState(false)
  const [tiktokCommercialToggle, setTiktokCommercialToggle] =
    React.useState(false)
  const [tiktokBrandOrganic, setTiktokBrandOrganic] = React.useState(false)
  const [tiktokBrandContent, setTiktokBrandContent] = React.useState(false)

  React.useEffect(() => {
    if (!selectedTikTokIntegration) return
    let cancelled = false
    void getTikTokCreatorInfoAction({
      integrationId: selectedTikTokIntegration.id,
    }).then((res) => {
      if (cancelled || !res.success || !res.creatorInfo) return
      setTiktokCreatorInfo(res.creatorInfo)
      if (!tiktokDirectPostApproved) {
        setTiktokPrivacyLevel("SELF_ONLY")
      }
    })
    return () => {
      cancelled = true
    }
  }, [selectedTikTokIntegration, tiktokDirectPostApproved])

  // GMB Call-To-Action Controls (`T-070`)
  const hasSelectedGmb = React.useMemo(
    () =>
      activeIntegrations.some(
        (i) => i.provider === "gmb" && effectiveSelectedTargetIds.includes(i.id)
      ),
    [activeIntegrations, effectiveSelectedTargetIds]
  )
  const [gmbCallToActionType, setGmbCallToActionType] = React.useState<
    "BOOK" | "LEARN_MORE"
  >("BOOK")
  const [gmbCallToActionUrl, setGmbCallToActionUrl] = React.useState("")

  const [postFormat, setPostFormat] = React.useState<SocialPostFormat>("FEED")
  const [firstComment, setFirstComment] = React.useState("")
  const [isGeneratingFirstComment, setIsGeneratingFirstComment] =
    React.useState(false)

  // PKT-anchored `datetime-local` state (`T-089`)
  const [publishNow, setPublishNow] = React.useState(true)
  const [scheduledDateTime, setScheduledDateTime] = React.useState<string>(() =>
    formatPktDateTimeLocal(
      new Date((initialNowMs ?? Date.now()) + 2 * 60 * 60 * 1000)
    )
  )

  // 2-Step Follow-up Funnel State (Direct copy & media attachments)
  const [isTwoStepEnabled, setIsTwoStepEnabled] = React.useState(false)
  const [twoStepDelayMinutes, setTwoStepDelayMinutes] = React.useState(180)
  const [followUpTitle, setFollowUpTitle] = React.useState("")
  const [followUpCaption, setFollowUpCaption] = React.useState("")
  const [followUpMediaUrl, setFollowUpMediaUrl] = React.useState("")

  // Engagement Auto-Plug State
  const [isEngagementPlugEnabled, setIsEngagementPlugEnabled] =
    React.useState(false)
  const [engagementMinLikes, setEngagementMinLikes] = React.useState(25)
  const [engagementMinViews, setEngagementMinViews] = React.useState(500)
  const [engagementPlugText, setEngagementPlugText] = React.useState(
    () =>
      `Urgent Update: Limited seats remaining for this departure! WhatsApp our Lahore pilgrims desk directly: https://wa.me/${primaryWhatsappDigits}?text=Salam%20Al%20Ramlah%20Travels!%20Inquiring%20about%20booking.`
  )

  // Platform Caption Overrides
  const [platformCaptions, setPlatformCaptions] = React.useState<
    Partial<
      Record<SocialProviderId, { caption?: string; firstComment?: string }>
    >
  >({})
  const [activeCaptionTab, setActiveCaptionTab] = React.useState<
    "global" | SocialProviderId
  >("global")

  const [isGeneratingAiCaptions, setIsGeneratingAiCaptions] =
    React.useState(false)
  const [isQueueingNextSlot, setIsQueueingNextSlot] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [composerNotice, setComposerNotice] = React.useState<{
    type: "success" | "error"
    message: string
  } | null>(null)
  const [activeSocialRunId, setActiveSocialRunId] = React.useState<
    string | null
  >(null)

  const [busyActionId, setBusyActionId] = React.useState<string | null>(null)
  const [syncingAnalyticsPostId, setSyncingAnalyticsPostId] = React.useState<
    string | null
  >(null)
  const [isSyncingAllAnalytics, setIsSyncingAllAnalytics] =
    React.useState(false)
  const [queueFilter, setQueueFilter] = React.useState("all")
  const [previewModalPost, setPreviewModalPost] =
    React.useState<ScheduledPostItem | null>(null)
  const [isComposerModalOpen, setIsComposerModalOpen] = React.useState(false)
  const [isSeoSpotlightOpen, setIsSeoSpotlightOpen] = React.useState(false)
  const [expandedBreakdownPostIds, setExpandedBreakdownPostIds] =
    React.useState<string[]>([])
  const [activeSocialSubView, setActiveSocialSubView] = React.useState<
    "calendar" | "queue"
  >("calendar")

  const toggleBreakdownExpand = (postId: string) => {
    setExpandedBreakdownPostIds((prev) =>
      prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId]
    )
  }

  const selectedProvidersForPreview = React.useMemo<SocialProviderId[]>(() => {
    const chosen = Array.from(
      new Set(
        activeIntegrations
          .filter((i) => effectiveSelectedTargetIds.includes(i.id))
          .map((i) => i.provider)
      )
    )
    return chosen.length > 0
      ? chosen
      : ["instagram", "facebook", "tiktok", "youtube", "gmb"]
  }, [activeIntegrations, effectiveSelectedTargetIds])

  // Honest Cross-Channel Analytics Rollup (`T-036`)
  const campaignAnalyticsOverview = React.useMemo(() => {
    const snapshots: PostTargetAnalyticsSnapshot[] = []
    for (const post of scheduledPosts) {
      for (const target of post.targets) {
        if (target.status === "published" || target.analyticsData) {
          const data = target.analyticsData as
            | (NonNullable<typeof target.analyticsData> & {
                syncStatus?: "live" | "unavailable" | "error"
                isLiveVerified?: boolean
              })
            | null
          const hasLive =
            data?.isLiveVerified ??
            (data?.syncStatus ? data.syncStatus === "live" : Boolean(data))
          snapshots.push({
            targetId: target.id,
            postId: post.id,
            postCode: post.postAsset?.postCode || null,
            caption: post.caption,
            provider: target.integration.provider,
            accountName: target.integration.name,
            views: data?.impressions ?? 0,
            impressions: data?.impressions ?? 0,
            likes: data?.likes ?? 0,
            comments: data?.comments ?? 0,
            shares: data?.shares ?? 0,
            clicks: data?.clicks ?? 0,
            publishedUrl: target.publishedUrl,
            lastSyncedAt: data?.lastSyncedAt ?? null,
            syncStatus: data?.syncStatus ?? (hasLive ? "live" : "unavailable"),
            isLiveVerified: hasLive,
          })
        }
      }
    }
    return aggregateCampaignAnalytics(snapshots)
  }, [scheduledPosts])

  const handleSyncAllAnalytics = async () => {
    setIsSyncingAllAnalytics(true)
    try {
      const res = await syncAllPublishedPostsAnalyticsAction({ limit: 25 })
      if (res.success) {
        const unavailNote =
          res.unavailableTargetsCount && res.unavailableTargetsCount > 0
            ? ` (${res.unavailableTargetsCount} target(s) unavailable without live API metrics)`
            : ""
        setComposerNotice({
          type: "success",
          message: `Synced live analytics across ${res.syncedTargetsCount ?? 0} channel target(s)${unavailNote}.`,
        })
        router.refresh()
      } else {
        setComposerNotice({
          type: "error",
          message: res.error || "Failed to sync published post analytics.",
        })
      }
    } finally {
      setIsSyncingAllAnalytics(false)
    }
  }

  const handleGenerateFirstComment = async () => {
    setIsGeneratingFirstComment(true)
    try {
      const tag = campaignTag.trim() || "ART-UMRAH-01"
      const res = await generateArtFirstCommentAction({
        postCode: tag,
        title: postTitle.trim() || undefined,
      })
      if (res.success && res.firstComment) {
        setFirstComment(res.firstComment)
        return
      }

      const fallbackComment = buildArtFirstCommentPlug({
        postCode: tag,
        title: postTitle.trim() || undefined,
        whatsappNumber: primaryWhatsappDigits,
      })
      setFirstComment(fallbackComment)
    } finally {
      setIsGeneratingFirstComment(false)
    }
  }

  const handleSyncPostAnalytics = async (postId: string) => {
    setSyncingAnalyticsPostId(postId)
    try {
      const res = await syncSocialPostAnalyticsAction({
        scheduledPostId: postId,
      })
      if (res.success) {
        router.refresh()
      } else {
        setComposerNotice({
          type: "error",
          message: res.error || "Failed to sync social post metrics.",
        })
      }
    } finally {
      setSyncingAnalyticsPostId(null)
    }
  }

  const currentTabCaption = React.useMemo(() => {
    if (activeCaptionTab === "global") return caption
    return platformCaptions[activeCaptionTab]?.caption || caption
  }, [activeCaptionTab, caption, platformCaptions])

  const currentTabFirstComment = React.useMemo(() => {
    if (activeCaptionTab === "global") return firstComment
    return platformCaptions[activeCaptionTab]?.firstComment !== undefined
      ? platformCaptions[activeCaptionTab]?.firstComment || ""
      : firstComment
  }, [activeCaptionTab, firstComment, platformCaptions])

  const handleGenerateAiCaptions = async () => {
    setIsGeneratingAiCaptions(true)
    setComposerNotice(null)
    try {
      const res = await generateSocialCaptionsCopilotAction({
        postCode: campaignTag.trim() || undefined,
        title: postTitle.trim() || undefined,
        campaignStage: isTwoStepEnabled
          ? "step_1_spotlight_hook"
          : "standalone",
        postFormat,
        customNotes: caption.trim() || undefined,
      })

      if (res.success && res.result) {
        setCaption(res.result.globalDefault)
        setFirstComment(res.result.suggestedFirstComment)
        setPlatformCaptions({
          instagram: {
            caption: res.result.captions.instagram.caption,
            firstComment: res.result.captions.instagram.firstComment,
          },
          facebook: {
            caption: res.result.captions.facebook.caption,
            firstComment: res.result.captions.facebook.firstComment,
          },
          tiktok: {
            caption: res.result.captions.tiktok.caption,
            firstComment: res.result.captions.tiktok.firstComment,
          },
          youtube: {
            caption: res.result.captions.youtube.caption,
            firstComment: res.result.captions.youtube.firstComment,
          },
          gmb: {
            caption: res.result.captions.gmb.caption,
          },
        })
        const msg = `AI generated 5 platform-optimized captions & hooks (${res.result.modelUsed}).`
        setComposerNotice({ type: "success", message: msg })
        toast.add({ title: "AI captions generated", description: msg, type: "success" })
      } else {
        const msg = res.error || "Failed to generate AI captions."
        setComposerNotice({ type: "error", message: msg })
        toast.add({ title: "Generation failed", description: msg, type: "error" })
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "AI caption generation failed."
      setComposerNotice({ type: "error", message: msg })
      toast.add({ title: "Generation failed", description: msg, type: "error" })
    } finally {
      setIsGeneratingAiCaptions(false)
    }
  }

  const handleApplySeoSpotlight = React.useCallback(
    (payload: SeoSpotlightComposerPayload) => {
      setPostTitle(payload.title)
      setCampaignTag(payload.campaignTag)
      setCaption(payload.globalCaption)
      setFirstComment(payload.firstComment)
      setPlatformCaptions(payload.platformCaptions)
      setGmbCallToActionType(payload.gmbCallToActionType)
      setGmbCallToActionUrl(payload.gmbCallToActionUrl)
      setActiveCaptionTab("global")

      const msg = `Loaded "${payload.presetLabel}" SEO Spotlight across all 5 Core channels with UTM CTA tracking.`
      setComposerNotice({ type: "success", message: msg })
      toast.add({
        title: "SEO Spotlight loaded into Composer",
        description: msg,
        type: "success",
      })
    },
    []
  )

  const handleQueueNextFreeSlot = async () => {
    setIsQueueingNextSlot(true)
    try {
      const res = await getNextFreeSocialSlotAction()
      if (res.success && res.nextSlotUtc) {
        setPublishNow(false)
        setScheduledDateTime(formatPktDateTimeLocal(new Date(res.nextSlotUtc)))
        const msg = `Queued in next open PKT peak window: ${res.pktLabel}`
        setComposerNotice({ type: "success", message: msg })
        toast.add({ title: "PKT slot queued", description: msg, type: "success" })
      } else {
        const msg = res.error || "Failed to calculate next free slot."
        setComposerNotice({ type: "error", message: msg })
        toast.add({ title: "Queue failed", description: msg, type: "error" })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to calculate slot."
      setComposerNotice({ type: "error", message: msg })
      toast.add({ title: "Queue failed", description: msg, type: "error" })
    } finally {
      setIsQueueingNextSlot(false)
    }
  }

  // Direct R2 media upload — strictly rejects blob:/file: (`T-070`)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploadingR2(true)
    setComposerNotice(null)
    try {
      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "image/jpeg",
          folder: "social-media",
          sizeBytes: file.size,
        }),
      })

      if (presignRes.ok) {
        const presignData = (await presignRes.json()) as {
          uploadUrl?: string
          publicUrl?: string
        }
        if (presignData.uploadUrl && presignData.publicUrl) {
          const uploadRes = await fetch(presignData.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type || "image/jpeg" },
            body: file,
          })
          if (uploadRes.ok) {
            const check = isValidSocialComposerMediaUrl(presignData.publicUrl)
            if (check.valid) {
              setMediaUrls((prev) => [...prev, presignData.publicUrl!])
              return
            }
          }
        }
      }

      setComposerNotice({
        type: "error",
        message:
          "Cloudflare R2 media upload failed. Verify R2 storage configuration and retry; local browser blob: URLs are blocked.",
      })
    } catch (uploadErr: unknown) {
      setComposerNotice({
        type: "error",
        message:
          uploadErr instanceof Error
            ? `Cloudflare R2 upload failed: ${uploadErr.message}`
            : "Cloudflare R2 upload failed. Local blob: URLs cannot be saved.",
      })
    } finally {
      setIsUploadingR2(false)
      if (e.target) e.target.value = ""
    }
  }

  const handleAddCustomMediaUrl = () => {
    const candidate = customMediaInput.trim()
    if (!candidate) return
    const check = isValidSocialComposerMediaUrl(candidate)
    if (!check.valid) {
      setComposerNotice({
        type: "error",
        message: check.error || "Invalid media URL.",
      })
      return
    }
    setMediaUrls((prev) => [...prev, candidate])
    setCustomMediaInput("")
    setComposerNotice(null)
  }

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (effectiveSelectedTargetIds.length === 0) {
      setComposerNotice({
        type: "error",
        message: "Please select at least one connected social channel target.",
      })
      return
    }
    if (!caption.trim()) {
      setComposerNotice({
        type: "error",
        message: "Post caption cannot be empty.",
      })
      return
    }
    if (postFormat === "REEL" && !isVideoMedia) {
      setComposerNotice({
        type: "error",
        message:
          "REEL format requires an MP4/MOV video URL in Attached Media URLs.",
      })
      return
    }

    const finalMediaUrls = mediaUrls.map((u) => u.trim()).filter(Boolean)
    for (const url of finalMediaUrls) {
      const check = isValidSocialComposerMediaUrl(url)
      if (!check.valid) {
        setComposerNotice({
          type: "error",
          message: check.error || `Invalid media URL: ${url}`,
        })
        return
      }
    }

    const finalFollowUpMediaUrls = followUpMediaUrl.trim()
      ? [followUpMediaUrl.trim()]
      : finalMediaUrls.slice(0, 1)

    if (isTwoStepEnabled) {
      if (!followUpCaption.trim()) {
        setComposerNotice({
          type: "error",
          message: "Step 2 follow-up caption is required when 2-Step Funnel is enabled.",
        })
        return
      }
      for (const fUrl of finalFollowUpMediaUrls) {
        const check = isValidSocialComposerMediaUrl(fUrl)
        if (!check.valid) {
          setComposerNotice({
            type: "error",
            message: check.error || `Invalid Step 2 media URL: ${fUrl}`,
          })
          return
        }
      }
    }

    if (selectedTikTokIntegration) {
      if (!tiktokPrivacyLevel) {
        setComposerNotice({
          type: "error",
          message:
            "TikTok Audit Compliance requires selecting a Privacy Level explicitly before publishing.",
        })
        return
      }
      if (
        tiktokCommercialToggle &&
        !tiktokBrandOrganic &&
        !tiktokBrandContent
      ) {
        setComposerNotice({
          type: "error",
          message:
            "When TikTok Commercial Content Disclosure is enabled, select 'Your Brand' and/or 'Branded Content'.",
        })
        return
      }
      if (
        tiktokCommercialToggle &&
        tiktokBrandContent &&
        tiktokPrivacyLevel === "SELF_ONLY"
      ) {
        setComposerNotice({
          type: "error",
          message:
            "TikTok Branded Content cannot be published with Private (SELF_ONLY) visibility.",
        })
        return
      }
    }

    setIsSubmitting(true)
    setComposerNotice(null)

    try {
      const scheduledDate = publishNow
        ? new Date()
        : parsePktDateTimeLocal(scheduledDateTime)

      const derivedPostType =
        postFormat === "REEL"
          ? ("video" as const)
          : postFormat === "STORY"
            ? ("story" as const)
            : isVideoMedia
              ? ("video" as const)
              : finalMediaUrls.length > 1
                ? ("carousel" as const)
                : ("single_image" as const)

      const sanitizedOverrides = sanitizePlatformCaptionsForSubmit(
        platformCaptions
      )

      const res = await createScheduledSocialPostAction({
        caption: caption.trim(),
        postType: derivedPostType,
        postFormat,
        firstComment: firstComment.trim() ? firstComment.trim() : null,
        platformCaptions: sanitizedOverrides,
        engagementPlugConfig: isEngagementPlugEnabled
          ? {
              enabled: true,
              minLikes: engagementMinLikes,
              minViews: engagementMinViews,
              plugText: engagementPlugText.trim(),
            }
          : null,
        mediaUrls: finalMediaUrls,
        campaignStage: isTwoStepEnabled
          ? ("step_1_spotlight_hook" as const)
          : ("standalone" as const),
        scheduledFor: scheduledDate,
        scheduledForPktLocal: publishNow ? undefined : scheduledDateTime,
        targetIntegrationIds: effectiveSelectedTargetIds,
        twoStepDelayMinutes: isTwoStepEnabled ? twoStepDelayMinutes : 180,
        publishNow,
        title: postTitle.trim() || undefined,
        callToActionType: hasSelectedGmb ? gmbCallToActionType : undefined,
        callToActionUrl:
          hasSelectedGmb && gmbCallToActionUrl.trim()
            ? gmbCallToActionUrl.trim()
            : undefined,
        tiktokSettings: selectedTikTokIntegration
          ? {
              privacyLevel: tiktokPrivacyLevel || "SELF_ONLY",
              disableComment: !tiktokAllowComment,
              disableDuet: !tiktokAllowDuet,
              disableStitch: !tiktokAllowStitch,
              commercialDisclosure: tiktokCommercialToggle,
              brandOrganicToggle: tiktokBrandOrganic,
              brandedContentToggle: tiktokBrandContent,
            }
          : undefined,
        followUpPost:
          isTwoStepEnabled && followUpCaption.trim()
            ? {
                caption: followUpCaption.trim(),
                mediaUrls: finalFollowUpMediaUrls,
                postType:
                  finalFollowUpMediaUrls.length > 1
                    ? ("carousel" as const)
                    : ("single_image" as const),
                postFormat: "FEED" as const,
                firstComment: firstComment.trim() ? firstComment.trim() : null,
                title:
                  followUpTitle.trim() || postTitle.trim() || undefined,
              }
            : undefined,
      })

      if (res.success) {
        if (isRealTriggerRunId(res.triggerRunId)) {
          setActiveSocialRunId(res.triggerRunId)
        } else {
          setActiveSocialRunId(null)
        }
        const msg = publishNow
          ? `Post (${postFormat}) processed across ${effectiveSelectedTargetIds.length} channel target(s).`
          : `Post (${postFormat}) scheduled for ${formatDateSafe(scheduledDate)} (PKT) across ${effectiveSelectedTargetIds.length} channel(s).`
        setComposerNotice({ type: "success", message: msg })
        toast.add({
          title: publishNow ? "Post published" : "Post scheduled",
          description: msg,
          type: "success",
        })
        router.refresh()
      } else {
        const msg = res.error || "Failed to schedule social media post."
        setComposerNotice({ type: "error", message: msg })
        toast.add({ title: "Schedule failed", description: msg, type: "error" })
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while scheduling post."
      setComposerNotice({ type: "error", message: msg })
      toast.add({ title: "Schedule failed", description: msg, type: "error" })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelPost = async (postId: string) => {
    setBusyActionId(postId)
    try {
      const res = await cancelScheduledPostAction({ postId })
      if (res.success) {
        toast.add({ title: "Scheduled post cancelled", type: "info" })
        router.refresh()
      } else {
        const msg = res.error || "Failed to cancel post."
        setComposerNotice({ type: "error", message: msg })
        toast.add({ title: "Cancel failed", description: msg, type: "error" })
      }
    } finally {
      setBusyActionId(null)
    }
  }

  const handleRetryTarget = async (targetId: string) => {
    setBusyActionId(targetId)
    try {
      const res = await retryFailedPostTargetAction({ targetId })
      if (res.success) {
        toast.add({ title: "Target retry dispatched", type: "success" })
        router.refresh()
      } else {
        const msg = res.error || "Target retry failed."
        setComposerNotice({ type: "error", message: msg })
        toast.add({ title: "Retry failed", description: msg, type: "error" })
      }
    } finally {
      setBusyActionId(null)
    }
  }

  const filteredPosts = React.useMemo(() => {
    if (queueFilter === "all") return scheduledPosts
    return scheduledPosts.filter((p) => p.status === queueFilter)
  }, [scheduledPosts, queueFilter])

  const livePublishingPost = React.useMemo(() => {
    return scheduledPosts.find(
      (p) => p.status === "publishing" && isRealTriggerRunId(p.triggerRunId)
    )
  }, [scheduledPosts])

  const effectiveSocialRunId = isRealTriggerRunId(
    livePublishingPost?.triggerRunId
  )
    ? livePublishingPost!.triggerRunId
    : activeSocialRunId

  const currentTabCaptionLabel =
    activeCaptionTab === "global"
      ? "Global Default"
      : PLATFORM_DISPLAY_NAMES[activeCaptionTab]

  return (
    <div className="flex flex-col gap-6">
      {degradedWarnings.length > 0 && (
        <Alert className="border-status-warning-border bg-status-warning-bg px-4 py-3 text-xs text-status-warning">
          <AlertTriangle
            className="size-4 text-status-warning"
            aria-hidden="true"
          />
          <AlertTitle className="text-xs font-bold text-status-warning">
            Some social scheduler datasets loaded in degraded mode:
          </AlertTitle>
          <AlertDescription className="text-[11px] text-status-warning">
            <ul className="list-disc pl-4">
              {degradedWarnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Hub Header */}
      <div className="flex flex-col gap-3 border-b border-border/80 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Core 5 Social Scheduler
          </h1>
          <p className="mt-1 max-w-3xl text-xs text-muted-foreground sm:text-sm">
            Publish and schedule campaigns across Instagram Business, Facebook Pages, TikTok Business, YouTube Shorts &amp; Google Business Profile in Asia/Karachi (PKT).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsSeoSpotlightOpen(true)}
            className="h-8 cursor-pointer border-gold-border bg-accent/55 text-xs font-bold text-primary shadow-xs transition-colors hover:bg-accent active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
          >
            <Search
              className="size-3.5 text-gold-text"
              data-icon="inline-start"
              aria-hidden="true"
            />
            <span>SEO Package Spotlight</span>
          </Button>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/5 text-[11px] font-medium text-primary tabular-nums"
          >
            <span className="font-mono font-semibold">
              {activeIntegrations.length}
            </span>{" "}
            Social Channels
          </Badge>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/5 text-[11px] font-medium text-primary tabular-nums"
          >
            <span className="font-mono font-semibold">
              {totalScheduledPosts}
            </span>{" "}
            Total Posts
          </Badge>
          {scheduledCount > 0 && (
            <Badge className="bg-status-success text-[11px] font-semibold text-primary-foreground tabular-nums">
              <span className="font-mono font-bold">{scheduledCount}</span>{" "}
              Active in Queue
            </Badge>
          )}
        </div>
      </div>

      {effectiveSocialRunId && (
        <CampaignRealtimeStatus
          runId={effectiveSocialRunId}
          mode="social_post"
          title="Live Multi-Channel Social Publishing Stream"
          onComplete={() => router.refresh()}
        />
      )}

      {/* 0. Honest Core 5 Analytics Overview Bar (`T-036`) */}
      <Card className="border-gold-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/80 bg-secondary/25 pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2 font-display text-base font-bold">
                <BarChart3
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>Core 5 Cross-Channel Analytics Overview</span>
                <Badge
                  variant="outline"
                  className="border-gold-border text-[10px] font-semibold text-primary tabular-nums"
                >
                  <span className="font-mono font-bold">
                    {campaignAnalyticsOverview.liveSyncedTargetsCount}
                  </span>{" "}
                  Live Synced
                </Badge>
                {campaignAnalyticsOverview.unavailableTargetsCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-status-warning-border bg-status-warning-bg text-[10px] font-semibold text-status-warning tabular-nums"
                  >
                    <span className="font-mono font-bold">
                      {campaignAnalyticsOverview.unavailableTargetsCount}
                    </span>{" "}
                    Awaiting Live Sync
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="text-xs">
                Verified live API telemetry across Instagram, Facebook Pages, TikTok, YouTube Shorts &amp; Google Business Profile (zero synthetic metrics).
              </CardDescription>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsComposerModalOpen(true)}
                className="h-8 cursor-pointer gap-1.5 border-gold-border text-xs font-bold text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                <Smartphone
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>Open Split Device Preview</span>
              </Button>

              <Button
                type="button"
                size="sm"
                disabled={isSyncingAllAnalytics}
                onClick={handleSyncAllAnalytics}
                className="h-8 cursor-pointer gap-1.5 bg-primary text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                {isSyncingAllAnalytics ? (
                  <Loader2
                    className="size-3.5 animate-spin text-gold motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <RefreshCw
                    className="size-3.5 text-gold"
                    aria-hidden="true"
                  />
                )}
                <span>Sync Live Analytics</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="flex flex-col gap-1 rounded-xl bg-secondary/50 p-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Verified Views</span>
                <Eye className="size-3.5 text-primary" aria-hidden="true" />
              </div>
              <p className="font-mono text-lg font-bold text-foreground tabular-nums">
                {campaignAnalyticsOverview.liveSyncedTargetsCount > 0
                  ? campaignAnalyticsOverview.totalViews.toLocaleString()
                  : "-"}
              </p>
            </div>

            <div className="flex flex-col gap-1 rounded-xl bg-secondary/50 p-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Verified Likes</span>
                <Heart
                  className="size-3.5 text-status-danger"
                  aria-hidden="true"
                />
              </div>
              <p className="font-mono text-lg font-bold text-foreground tabular-nums">
                {campaignAnalyticsOverview.liveSyncedTargetsCount > 0
                  ? campaignAnalyticsOverview.totalLikes.toLocaleString()
                  : "-"}
              </p>
            </div>

            <div className="flex flex-col gap-1 rounded-xl bg-secondary/50 p-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Verified Comments</span>
                <MessageSquare
                  className="size-3.5 text-status-info"
                  aria-hidden="true"
                />
              </div>
              <p className="font-mono text-lg font-bold text-foreground tabular-nums">
                {campaignAnalyticsOverview.liveSyncedTargetsCount > 0
                  ? campaignAnalyticsOverview.totalComments.toLocaleString()
                  : "-"}
              </p>
            </div>

            <div className="flex flex-col gap-1 rounded-xl bg-secondary/50 p-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Shares &amp; Clicks</span>
                <MousePointerClick
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
              </div>
              <p className="font-mono text-lg font-bold text-foreground tabular-nums">
                {campaignAnalyticsOverview.liveSyncedTargetsCount > 0
                  ? (
                      campaignAnalyticsOverview.totalShares +
                      campaignAnalyticsOverview.totalClicks
                    ).toLocaleString()
                  : "-"}
              </p>
            </div>

            <div className="col-span-2 flex flex-col gap-1 rounded-xl bg-accent/60 p-3 sm:col-span-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-primary">
                <span>Avg Engagement</span>
                <TrendingUp
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
              </div>
              <p className="font-mono text-lg font-bold text-primary tabular-nums">
                {campaignAnalyticsOverview.liveSyncedTargetsCount > 0
                  ? `${campaignAnalyticsOverview.engagementRatePct.toFixed(2)}%`
                  : "-"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
            {CORE_5_PLATFORMS.map((plat) => {
              const summary = campaignAnalyticsOverview.byPlatform[plat.id]
              return (
                <div
                  key={plat.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-secondary/45 px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={cn(
                        "shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold",
                        plat.color
                      )}
                    >
                      {plat.badge}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold tabular-nums">
                        {summary.liveSyncedTargetsCount > 0
                          ? `${summary.views.toLocaleString()} views`
                          : "No live sync"}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground tabular-nums">
                        {summary.liveSyncedTargetsCount > 0 ? (
                          <>
                            <span className="inline-flex items-center gap-0.5 font-mono">
                              {summary.likes}
                              <Heart
                                className="size-2.5 text-status-danger"
                                aria-hidden="true"
                              />
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-mono">
                              {summary.comments}
                              <MessageSquare
                                className="size-2.5 text-status-info"
                                aria-hidden="true"
                              />
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-mono">
                              {summary.clicks}
                              <MousePointerClick
                                className="size-2.5 text-gold-text"
                                aria-hidden="true"
                              />
                            </span>
                          </>
                        ) : summary.unavailableTargetsCount > 0 ? (
                          <span>
                            {summary.unavailableTargetsCount} unsynced
                          </span>
                        ) : (
                          <span>-</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="shrink-0 border-gold-border font-mono text-[10px] text-primary tabular-nums"
                  >
                    {summary.liveSyncedTargetsCount > 0
                      ? `${summary.engagementRatePct.toFixed(1)}%`
                      : "-"}
                  </Badge>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 1. Post Composer Card */}
      <Card className="border-gold-border bg-card shadow-sm">
        <CardHeader className="border-b border-border bg-secondary/35 pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-lg font-bold">
                <Sparkles
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>Core 5 Social Post Composer</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Upload graphics or MP4 reels directly to Cloudflare R2 and publish across Instagram, Facebook Pages, TikTok, YouTube &amp; Google Business.
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge
                variant="outline"
                className="border-primary/30 text-[11px] font-medium text-primary tabular-nums"
              >
                <span className="font-mono font-semibold">
                  {activeIntegrations.length}
                </span>{" "}
                Active Account(s) Connected
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-6 p-4 sm:p-6">
          {composerNotice && (
            <Alert
              variant={
                composerNotice.type === "success" ? "default" : "destructive"
              }
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl p-3.5 text-xs font-semibold",
                composerNotice.type === "success"
                  ? "border-status-success-border bg-status-success-bg text-status-success"
                  : "border-status-danger-border bg-status-danger-bg text-status-danger"
              )}
            >
              <AlertDescription className="text-xs font-semibold text-current">
                {composerNotice.message}
              </AlertDescription>
              <button
                type="button"
                onClick={() => setComposerNotice(null)}
                className="shrink-0 cursor-pointer underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Dismiss
              </button>
            </Alert>
          )}

          <form onSubmit={handleCreatePost} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Campaign Metadata, Format & Media Upload */}
              <div className="flex flex-col gap-4 lg:col-span-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="composer-post-title"
                      className="text-xs font-bold text-primary"
                    >
                      1. Campaign Title (Optional)
                    </Label>
                    <Input
                      id="composer-post-title"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      maxLength={100}
                      placeholder="e.g. Shawwal Economy Umrah"
                      className="h-9 bg-background text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="composer-post-tag"
                      className="text-xs font-bold text-muted-foreground"
                    >
                      Reference Tag (CTA Helper)
                    </Label>
                    <Input
                      id="composer-post-tag"
                      value={campaignTag}
                      onChange={(e) =>
                        setCampaignTag(e.target.value.toUpperCase())
                      }
                      maxLength={32}
                      placeholder="ART-UMRAH-01"
                      className="h-9 bg-background font-mono text-xs"
                    />
                  </div>
                </div>

                {/* Post Format Selector */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">
                      Post Format (Feed / Reel / Story)
                    </span>
                    <Badge
                      variant="outline"
                      className="border-gold-border text-[10px] font-semibold text-primary"
                    >
                      {FORMAT_DISPLAY_NAMES[postFormat]}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        id: "FEED" as const,
                        label: "Feed Post",
                        desc: "Image / Carousel",
                        icon: ImageIcon,
                      },
                      {
                        id: "REEL" as const,
                        label: "Reel / Short",
                        desc: "9:16 Vertical Video",
                        icon: Film,
                      },
                      {
                        id: "STORY" as const,
                        label: "24h Story",
                        desc: "IG & FB Stories",
                        icon: Smartphone,
                      },
                    ].map((fmt) => {
                      const FmtIcon = fmt.icon
                      const active = postFormat === fmt.id
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setPostFormat(fmt.id)}
                          className={cn(
                            "flex cursor-pointer flex-col items-start rounded-lg p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                            active
                              ? "bg-primary/10 ring-1 ring-primary"
                              : "bg-secondary/50 hover:bg-accent/60"
                          )}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                            <FmtIcon
                              className={cn(
                                "size-3.5",
                                active
                                  ? "text-gold-text"
                                  : "text-muted-foreground"
                              )}
                              aria-hidden="true"
                            />
                            <span>{fmt.label}</span>
                          </div>
                          <span className="mt-0.5 text-[10px] text-muted-foreground">
                            {fmt.desc}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {postFormat === "REEL" && !isVideoMedia && (
                    <p className="rounded-md border border-status-warning-border bg-status-warning-bg px-2.5 py-1.5 text-[11px] font-medium text-status-warning">
                      Reel / Short format requires an .mp4 or .mov video URL in Attached Media URLs below.
                    </p>
                  )}
                </div>

                {/* Media URLs & R2 Dropzone */}
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="composer-custom-media-url"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Attached Media URLs ({mediaUrls.length})
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="composer-custom-media-url"
                      placeholder="https://... Cloudflare R2 image or MP4 URL"
                      value={customMediaInput}
                      onChange={(e) => setCustomMediaInput(e.target.value)}
                      className="h-8 bg-background text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddCustomMediaUrl}
                      className="h-8 shrink-0 cursor-pointer text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Plus className="size-3" data-icon="inline-start" aria-hidden="true" />
                      Add URL
                    </Button>
                  </div>

                  {mediaUrls.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {mediaUrls.map((url, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          <span className="max-w-[180px] truncate">{url}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setMediaUrls((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="cursor-pointer hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            aria-label="Remove media URL"
                          >
                            <X className="size-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="relative mt-1 rounded-xl border border-dashed border-gold-border bg-accent/35 p-4 text-center transition-colors hover:bg-accent/60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary motion-reduce:transition-none">
                    <input
                      type="file"
                      aria-label="Upload campaign media file"
                      accept="image/*,video/mp4,video/quicktime"
                      onChange={handleFileUpload}
                      disabled={isUploadingR2}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <div className="pointer-events-none flex flex-col items-center justify-center gap-1">
                      {isUploadingR2 ? (
                        <Loader2
                          className="size-5 animate-spin text-gold-text motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <UploadCloud
                          className="size-5 text-gold-text"
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-xs font-semibold text-foreground">
                        {isUploadingR2
                          ? "Uploading to Cloudflare R2…"
                          : "Drag & Drop or Click to Upload Media"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        Direct Cloudflare R2 HTTPS upload (Images or MP4 Videos)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Captions, Multi-Account Channels & Compliance Controls */}
              <div className="flex flex-col gap-4 lg:col-span-7">
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <span>2. Social Captions &amp; Platform Overrides</span>
                      {activeCaptionTab !== "global" && (
                        <Badge
                          variant="outline"
                          className="border-gold-border text-[10px] font-semibold text-primary"
                        >
                          Customizing {PLATFORM_DISPLAY_NAMES[activeCaptionTab]}
                        </Badge>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={isGeneratingAiCaptions}
                      onClick={handleGenerateAiCaptions}
                      className="h-7 shrink-0 cursor-pointer gap-1.5 border-gold-border bg-accent/55 text-[11px] font-bold text-primary shadow-xs transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                    >
                      {isGeneratingAiCaptions ? (
                        <Loader2
                          className="size-3 animate-spin text-gold-text motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <Sparkles
                          className="size-3 text-gold-text"
                          aria-hidden="true"
                        />
                      )}
                      <span>AI Generate All 5 Platform Captions</span>
                    </Button>
                  </div>

                  {/* Official Base UI Platform Caption Tabs */}
                  <Tabs
                    value={activeCaptionTab}
                    onValueChange={(v) =>
                      setActiveCaptionTab(v as "global" | SocialProviderId)
                    }
                  >
                    <TabsList
                      variant="line"
                      className="flex h-auto w-full justify-start gap-1 overflow-x-auto border-b border-border pb-1"
                    >
                      {[
                        {
                          id: "global" as const,
                          label: "Global Default",
                          icon: Globe,
                        },
                        {
                          id: "instagram" as const,
                          label: "Instagram",
                          icon: Camera,
                        },
                        {
                          id: "facebook" as const,
                          label: "Facebook",
                          icon: Share2,
                        },
                        { id: "tiktok" as const, label: "TikTok", icon: Film },
                        {
                          id: "youtube" as const,
                          label: "YouTube",
                          icon: Play,
                        },
                        {
                          id: "gmb" as const,
                          label: "Google Biz",
                          icon: MapPin,
                        },
                      ].map((tab) => {
                        const TabIcon = tab.icon
                        const hasOverride =
                          tab.id !== "global" &&
                          Boolean(platformCaptions[tab.id]?.caption?.trim())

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
                            {hasOverride && (
                              <span
                                className="size-1.5 rounded-full bg-gold"
                                aria-hidden="true"
                              />
                            )}
                          </TabsTrigger>
                        )
                      })}
                    </TabsList>
                  </Tabs>

                  {activeCaptionTab === "global" ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <label htmlFor="composer-global-caption">
                            Primary default copy applied to channels without custom overrides
                          </label>
                          <span className="font-mono tabular-nums">
                            {caption.length} / 63,206
                          </span>
                        </div>
                        <Textarea
                          id="composer-global-caption"
                          rows={5}
                          value={caption}
                          onChange={(e) => setCaption(e.target.value)}
                          placeholder="Write global caption with #AlRamlahTravels, departure dates, and booking details…"
                          className="bg-background font-mono text-xs leading-relaxed"
                        />
                      </div>

                      {postFormat !== "STORY" && (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <label
                              htmlFor="composer-global-first-comment"
                              className="flex items-center gap-1 font-semibold text-foreground"
                            >
                              <MessageSquare
                                className="size-3 text-gold-text"
                                aria-hidden="true"
                              />
                              <span>
                                Global First Comment (IG, FB &amp; YT)
                              </span>
                            </label>
                            <button
                              type="button"
                              disabled={isGeneratingFirstComment}
                              onClick={handleGenerateFirstComment}
                              className="inline-flex min-h-6 cursor-pointer items-center px-1 text-[11px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              {isGeneratingFirstComment
                                ? "Generating…"
                                : "Auto-Generate ART CTA"}
                            </button>
                          </div>
                          <Textarea
                            id="composer-global-first-comment"
                            rows={2}
                            value={firstComment}
                            onChange={(e) => setFirstComment(e.target.value)}
                            placeholder="Optional pinned first comment with WhatsApp booking link…"
                            className="bg-background font-mono text-xs leading-relaxed"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <label htmlFor="composer-override-caption">
                            Custom {currentTabCaptionLabel} override{" "}
                            {!platformCaptions[activeCaptionTab]?.caption &&
                              "(inheriting Global Default)"}
                          </label>
                          <div className="flex items-center gap-2">
                            {platformCaptions[activeCaptionTab]?.caption && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPlatformCaptions((prev) => {
                                    const next = { ...prev }
                                    delete next[activeCaptionTab]
                                    return next
                                  })
                                }
                                className="cursor-pointer text-[11px] text-status-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                              >
                                Reset to Global
                              </button>
                            )}
                            <span className="tabular-nums">
                              <span className="font-mono font-medium">
                                {
                                  (
                                    platformCaptions[activeCaptionTab]
                                      ?.caption || caption
                                  ).length
                                }
                              </span>{" "}
                              chars
                            </span>
                          </div>
                        </div>
                        <Textarea
                          id="composer-override-caption"
                          rows={5}
                          value={
                            platformCaptions[activeCaptionTab]?.caption !==
                            undefined
                              ? platformCaptions[activeCaptionTab]?.caption
                              : caption
                          }
                          onChange={(e) => {
                            const val = e.target.value
                            setPlatformCaptions((prev) => ({
                              ...prev,
                              [activeCaptionTab]: {
                                ...prev[activeCaptionTab],
                                caption: val,
                              },
                            }))
                          }}
                          placeholder={`Custom ${currentTabCaptionLabel} caption…`}
                          className="bg-background font-mono text-xs leading-relaxed"
                        />
                      </div>

                      {["instagram", "facebook", "youtube"].includes(
                        activeCaptionTab
                      ) && (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <label
                              htmlFor="composer-override-first-comment"
                              className="flex items-center gap-1 font-semibold text-foreground"
                            >
                              <MessageSquare
                                className="size-3 text-gold-text"
                                aria-hidden="true"
                              />
                              <span>
                                {currentTabCaptionLabel} Pinned First Comment
                              </span>
                            </label>
                            <span className="tabular-nums">
                              <span className="font-mono font-medium">
                                {
                                  (
                                    platformCaptions[activeCaptionTab]
                                      ?.firstComment ?? firstComment
                                  ).length
                                }
                              </span>{" "}
                              chars
                            </span>
                          </div>
                          <Textarea
                            id="composer-override-first-comment"
                            rows={2}
                            value={
                              platformCaptions[activeCaptionTab]
                                ?.firstComment !== undefined
                                ? platformCaptions[activeCaptionTab]
                                    ?.firstComment
                                : firstComment
                            }
                            onChange={(e) => {
                              const val = e.target.value
                              setPlatformCaptions((prev) => ({
                                ...prev,
                                [activeCaptionTab]: {
                                  ...prev[activeCaptionTab],
                                  firstComment: val,
                                },
                              }))
                            }}
                            placeholder={`Custom ${currentTabCaptionLabel} first comment…`}
                            className="bg-background font-mono text-xs leading-relaxed"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Multi-Account Target Social Channels */}
                <div className="flex flex-col gap-2 border-t border-border pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">
                      3. Target Social Accounts
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const eligible = activeIntegrations.filter((i) => {
                            if (i.provider === "youtube" && !isVideoMedia)
                              return false
                            if (i.provider === "gmb" && !gbpApiApproved)
                              return false
                            return true
                          })
                          setSelectedTargetIds(eligible.map((i) => i.id))
                        }}
                        className="inline-flex min-h-6 cursor-pointer items-center px-1 text-[11px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Select Eligible
                      </button>
                      <span
                        className="h-3 w-px bg-border"
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedTargetIds([])}
                        className="inline-flex min-h-6 cursor-pointer items-center px-1 text-[11px] font-medium text-muted-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {activeIntegrations.length === 0 ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-status-warning-border bg-status-warning-bg p-3 text-xs text-status-warning">
                      <AlertTriangle
                        className="mt-0.5 size-4 shrink-0 text-status-warning"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-bold">
                          No Social Channels Connected Yet
                        </p>
                        {userRole === "super_admin" ? (
                          <p className="mt-0.5 text-[11px] text-status-warning">
                            Link Instagram, Facebook Pages, TikTok, YouTube, or Google Business in{" "}
                            <Link
                              href="/admin/settings?tab=connections"
                              className="inline-flex items-center gap-1 font-bold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <span>Settings</span>
                              <ArrowRight
                                className="size-3"
                                aria-hidden="true"
                              />
                              <span>Social OAuth</span>
                            </Link>{" "}
                            to publish automatically.
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-status-warning">
                            Ask a Super Administrator to connect official OAuth social channels in Settings.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {activeIntegrations.map((integration) => {
                        const platformMeta = CORE_5_PLATFORMS.find(
                          (p) => p.id === integration.provider
                        )!
                        const isYouTubeBlocked =
                          integration.provider === "youtube" && !isVideoMedia
                        const isGmbBlocked =
                          integration.provider === "gmb" && !gbpApiApproved
                        const canSelect = !isYouTubeBlocked && !isGmbBlocked
                        const isSelected =
                          canSelect &&
                          effectiveSelectedTargetIds.includes(integration.id)

                        return (
                          <label
                            key={integration.id}
                            className={cn(
                              "flex items-center justify-between rounded-lg p-2.5 text-xs transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary motion-reduce:transition-none",
                              canSelect
                                ? "cursor-pointer"
                                : "cursor-not-allowed border border-border/80 bg-muted/60",
                              isSelected
                                ? "bg-primary/10 ring-1 ring-primary"
                                : canSelect
                                  ? "bg-secondary/50 hover:bg-accent/60"
                                  : ""
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className={cn(
                                  "shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold",
                                  platformMeta.color
                                )}
                              >
                                {platformMeta.badge}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="truncate text-[11px] font-semibold text-foreground">
                                    {integration.name}
                                  </p>
                                  {isYouTubeBlocked && (
                                    <span className="rounded border border-status-warning-border bg-status-warning-bg px-1 py-0.5 text-[10px] font-medium text-status-warning">
                                      Requires Video
                                    </span>
                                  )}
                                  {isGmbBlocked && (
                                    <span className="rounded border border-status-warning-border bg-status-warning-bg px-1 py-0.5 text-[10px] font-medium text-status-warning">
                                      Google Pending
                                    </span>
                                  )}
                                  {integration.provider === "tiktok" &&
                                    !tiktokDirectPostApproved && (
                                      <span className="rounded border border-border bg-secondary px-1 py-0.5 text-[10px] font-medium text-muted-foreground">
                                        Sandbox: Self Only
                                      </span>
                                    )}
                                </div>
                                <p className="truncate text-[10px] text-muted-foreground">
                                  {integration.handle || platformMeta.name}
                                </p>
                              </div>
                            </div>
                            <Checkbox
                              aria-label={`Select ${integration.name}`}
                              disabled={!canSelect}
                              checked={Boolean(isSelected)}
                              onCheckedChange={() => {
                                if (canSelect) {
                                  toggleTargetIntegration(integration.id)
                                }
                              }}
                            />
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* TikTok Direct Post Compliance & Privacy UX (`T-070`, `OD-11`) */}
                {selectedTikTokIntegration && (
                  <div className="flex flex-col gap-3 rounded-xl bg-secondary/55 p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          className="size-4 text-primary"
                          aria-hidden="true"
                        />
                        <span className="font-bold text-foreground">
                          TikTok Direct Post Privacy &amp; Disclosure Controls
                        </span>
                      </div>
                      <Badge
                        variant="outline"
                        className="border-border text-[10px] font-medium text-foreground"
                      >
                        {tiktokCreatorInfo?.creatorNickname ||
                          selectedTikTokIntegration.handle ||
                          selectedTikTokIntegration.name}
                      </Badge>
                    </div>

                    {!tiktokDirectPostApproved && (
                      <p className="rounded-md border border-status-warning-border bg-status-warning-bg px-2.5 py-1.5 text-[11px] text-status-warning">
                        TikTok Direct Post audit is pending: uploads are restricted to Private (Only Me) visibility until approved.
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <Label
                          htmlFor="tiktok-privacy-level"
                          className="text-[11px] font-semibold"
                        >
                          Who Can View This Post (Required)
                        </Label>
                        <NativeSelect
                          id="tiktok-privacy-level"
                          value={tiktokPrivacyLevel}
                          onChange={(e) =>
                            setTiktokPrivacyLevel(
                              e.target.value as TikTokPrivacyLevel | ""
                            )
                          }
                          className="w-full [&_select]:h-8 [&_select]:bg-background [&_select]:text-xs"
                        >
                          <NativeSelectOption value="">
                            Select TikTok privacy…
                          </NativeSelectOption>
                          {(
                            tiktokCreatorInfo?.privacyLevelOptions || [
                              "SELF_ONLY",
                              "MUTUAL_FOLLOW_FRIENDS",
                              "FOLLOWER_OF_CREATOR",
                              "PUBLIC_TO_EVERYONE",
                            ]
                          ).map((opt) => {
                            const locked =
                              !tiktokDirectPostApproved && opt !== "SELF_ONLY"
                            return (
                              <NativeSelectOption
                                key={opt}
                                value={opt}
                                disabled={locked}
                              >
                                {opt === "SELF_ONLY"
                                  ? "Only Me (Private)"
                                  : opt === "PUBLIC_TO_EVERYONE"
                                    ? "Public to Everyone"
                                    : opt.replace(/_/g, " ")}
                                {locked ? " (Requires TikTok Audit)" : ""}
                              </NativeSelectOption>
                            )
                          })}
                        </NativeSelect>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[11px] font-semibold">
                          Allow Viewers To
                        </span>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <Label
                            htmlFor="tt-allow-comment"
                            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-normal"
                          >
                            <Checkbox
                              id="tt-allow-comment"
                              disabled={Boolean(
                                tiktokCreatorInfo?.commentDisabled
                              )}
                              checked={tiktokAllowComment}
                              onCheckedChange={(checked) =>
                                setTiktokAllowComment(checked === true)
                              }
                            />
                            <span>Comment</span>
                          </Label>
                          <Label
                            htmlFor="tt-allow-duet"
                            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-normal"
                          >
                            <Checkbox
                              id="tt-allow-duet"
                              disabled={Boolean(
                                tiktokCreatorInfo?.duetDisabled || !isVideoMedia
                              )}
                              checked={tiktokAllowDuet}
                              onCheckedChange={(checked) =>
                                setTiktokAllowDuet(checked === true)
                              }
                            />
                            <span>Duet</span>
                          </Label>
                          <Label
                            htmlFor="tt-allow-stitch"
                            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-normal"
                          >
                            <Checkbox
                              id="tt-allow-stitch"
                              disabled={Boolean(
                                tiktokCreatorInfo?.stitchDisabled ||
                                !isVideoMedia
                              )}
                              checked={tiktokAllowStitch}
                              onCheckedChange={(checked) =>
                                setTiktokAllowStitch(checked === true)
                              }
                            />
                            <span>Stitch</span>
                          </Label>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-border pt-2">
                      <Label
                        htmlFor="tt-commercial"
                        className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-semibold"
                      >
                        <Checkbox
                          id="tt-commercial"
                          checked={tiktokCommercialToggle}
                          onCheckedChange={(checked) =>
                            setTiktokCommercialToggle(checked === true)
                          }
                        />
                        <span>
                          Disclose Commercial Content (Promotional / Branded)
                        </span>
                      </Label>

                      {tiktokCommercialToggle && (
                        <div className="flex flex-wrap items-center gap-4 pl-5 text-[11px]">
                          <Label
                            htmlFor="tt-brand-organic"
                            className="inline-flex cursor-pointer items-center gap-1.5 font-normal"
                          >
                            <Checkbox
                              id="tt-brand-organic"
                              checked={tiktokBrandOrganic}
                              onCheckedChange={(checked) =>
                                setTiktokBrandOrganic(checked === true)
                              }
                            />
                            <span>Your Brand (Al Ramlah Travels)</span>
                          </Label>
                          <Label
                            htmlFor="tt-brand-content"
                            className="inline-flex cursor-pointer items-center gap-1.5 font-normal"
                          >
                            <Checkbox
                              id="tt-brand-content"
                              disabled={tiktokPrivacyLevel === "SELF_ONLY"}
                              checked={tiktokBrandContent}
                              onCheckedChange={(checked) =>
                                setTiktokBrandContent(checked === true)
                              }
                            />
                            <span>Branded Content (Paid Partnership)</span>
                          </Label>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Google Business Profile CTA Controls (`T-070`) */}
                {hasSelectedGmb && (
                  <div className="grid grid-cols-1 gap-3 rounded-xl bg-status-success-bg/65 p-3 text-xs sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <Label
                        htmlFor="gmb-cta-type"
                        className="text-[11px] font-semibold"
                      >
                        Google Business CTA Button
                      </Label>
                      <NativeSelect
                        id="gmb-cta-type"
                        value={gmbCallToActionType}
                        onChange={(e) =>
                          setGmbCallToActionType(
                            e.target.value as "BOOK" | "LEARN_MORE"
                          )
                        }
                        className="w-full [&_select]:h-8 [&_select]:bg-background [&_select]:text-xs"
                      >
                        <NativeSelectOption value="BOOK">Book</NativeSelectOption>
                        <NativeSelectOption value="LEARN_MORE">
                          Learn More
                        </NativeSelectOption>
                      </NativeSelect>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label
                        htmlFor="gmb-cta-url"
                        className="text-[11px] font-semibold"
                      >
                        CTA Destination URL (Optional)
                      </Label>
                      <Input
                        id="gmb-cta-url"
                        value={gmbCallToActionUrl}
                        onChange={(e) => setGmbCallToActionUrl(e.target.value)}
                        placeholder={`https://wa.me/${primaryWhatsappDigits}`}
                        className="h-8 bg-background font-mono text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 2-Step Attention-Grabber Funnel */}
            <div className="flex flex-col gap-3 rounded-xl bg-accent/45 p-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <Layers
                    className="size-4 text-gold-text"
                    aria-hidden="true"
                  />
                  <div>
                    <h4 className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <span>2-Step Attention-Grabber Funnel</span>
                      <Badge className="bg-gold text-[10px] font-bold text-gold-foreground">
                        Algorithmic Boost
                      </Badge>
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Publish your hook post first, then automatically schedule a follow-up details carousel after a configurable delay.
                    </p>
                  </div>
                </div>

                <Label
                  htmlFor="composer-two-step"
                  className="flex cursor-pointer items-center gap-2 text-xs font-bold text-primary select-none"
                >
                  <Checkbox
                    id="composer-two-step"
                    checked={isTwoStepEnabled}
                    onCheckedChange={(checked) =>
                      setIsTwoStepEnabled(checked === true)
                    }
                  />
                  <span>Enable 2-Step Funnel</span>
                </Label>
              </div>

              {isTwoStepEnabled && (
                <div className="mt-1 grid grid-cols-1 gap-4 border-t border-gold-border/35 pt-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label
                      htmlFor="followup-title"
                      className="text-xs font-semibold"
                    >
                      Step 2: Follow-Up Title &amp; Media URL (Optional)
                    </Label>
                    <Input
                      id="followup-title"
                      value={followUpTitle}
                      onChange={(e) => setFollowUpTitle(e.target.value)}
                      maxLength={100}
                      placeholder="Step 2 Full Schedule & Tariff Details"
                      className="h-8 bg-background text-xs"
                    />
                    <Input
                      aria-label="Step 2 Follow-Up Media HTTPS URL"
                      value={followUpMediaUrl}
                      onChange={(e) => setFollowUpMediaUrl(e.target.value)}
                      placeholder="https://... (defaults to primary post media)"
                      className="h-8 bg-background font-mono text-xs"
                    />
                    <Textarea
                      aria-label="Step 2 Follow-Up Caption"
                      rows={3}
                      value={followUpCaption}
                      onChange={(e) => setFollowUpCaption(e.target.value)}
                      placeholder="Write Step 2 follow-up caption with full room tiers and departure schedule…"
                      className="bg-background font-mono text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <Label htmlFor="followup-delay-mins">
                        Step 2 Automated Delay
                      </Label>
                      <span className="font-mono font-bold text-primary tabular-nums">
                        {twoStepDelayMinutes} Minutes (
                        {Math.round((twoStepDelayMinutes / 60) * 10) / 10}h)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[30, 60, 120, 180, 240].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setTwoStepDelayMinutes(mins)}
                          className={cn(
                            "cursor-pointer rounded border px-2 py-1 text-[10px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                            twoStepDelayMinutes === mins
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-foreground hover:border-gold"
                          )}
                        >
                          {mins}m
                        </button>
                      ))}
                      <Input
                        id="followup-delay-mins"
                        type="number"
                        min={20}
                        max={1440}
                        value={twoStepDelayMinutes}
                        onChange={(e) =>
                          setTwoStepDelayMinutes(Number(e.target.value) || 180)
                        }
                        className="ml-auto h-7 w-20 bg-background font-mono text-xs tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Reactive Engagement Auto-Plug Card (`T-036`) */}
            <div className="flex flex-col gap-3 rounded-xl bg-secondary/50 p-3.5">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <Sparkles
                    className="size-4 text-gold-text"
                    aria-hidden="true"
                  />
                  <div>
                    <h4 className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <span>Reactive Engagement Auto-Plug</span>
                      <Badge className="bg-primary text-[10px] font-semibold text-primary-foreground">
                        Verified Live Metrics Only
                      </Badge>
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Posts a single idempotent WhatsApp CTA comment on Instagram, Facebook, or YouTube after verified live API metrics cross your threshold.
                    </p>
                  </div>
                </div>

                <Label
                  htmlFor="composer-auto-plug"
                  className="flex cursor-pointer items-center gap-2 text-xs font-bold text-primary select-none"
                >
                  <Checkbox
                    id="composer-auto-plug"
                    checked={isEngagementPlugEnabled}
                    onCheckedChange={(checked) =>
                      setIsEngagementPlugEnabled(checked === true)
                    }
                  />
                  <span>Enable Auto-Plug</span>
                </Label>
              </div>

              {isEngagementPlugEnabled && (
                <div className="flex flex-col gap-3 border-t border-border pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <Label
                        htmlFor="plug-min-likes"
                        className="text-[11px] font-semibold text-muted-foreground"
                      >
                        Min Verified Likes Threshold
                      </Label>
                      <Input
                        id="plug-min-likes"
                        type="number"
                        min={1}
                        value={engagementMinLikes}
                        onChange={(e) =>
                          setEngagementMinLikes(Number(e.target.value) || 25)
                        }
                        className="h-7 bg-background font-mono text-xs tabular-nums"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label
                        htmlFor="plug-min-views"
                        className="text-[11px] font-semibold text-muted-foreground"
                      >
                        Min Verified Views Threshold
                      </Label>
                      <Input
                        id="plug-min-views"
                        type="number"
                        min={1}
                        value={engagementMinViews}
                        onChange={(e) =>
                          setEngagementMinViews(Number(e.target.value) || 500)
                        }
                        className="h-7 bg-background font-mono text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="plug-copy-text"
                      className="text-[11px] font-semibold text-muted-foreground"
                    >
                      Urgency Auto-Comment Copy
                    </Label>
                    <Textarea
                      id="plug-copy-text"
                      rows={2}
                      value={engagementPlugText}
                      onChange={(e) => setEngagementPlugText(e.target.value)}
                      className="bg-background font-mono text-xs leading-relaxed"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Embedded Live Core 5 Interactive Device Previewer */}
            <div className="border-t border-border pt-2">
              <SocialPlatformPreview
                caption={currentTabCaption}
                title={postTitle.trim() || undefined}
                postType={postFormat}
                postFormat={postFormat}
                onPostTypeChange={(fmt) => setPostFormat(fmt)}
                publishMode={
                  isTwoStepEnabled ? "SPOTLIGHT_THEN_SHEET" : "SINGLE"
                }
                mediaUrls={mediaUrls}
                spotlightMediaUrl={mediaUrls[0] || null}
                sheetMediaUrl={
                  followUpMediaUrl.trim() || mediaUrls[0] || null
                }
                postCode={campaignTag.trim() || "ART-UMRAH-01"}
                packageTitle={postTitle.trim() || undefined}
                autoFirstComment={Boolean(currentTabFirstComment.trim())}
                firstComment={currentTabFirstComment}
                whatsappNumber={primaryWhatsappDigits}
                officeLocationLabel={officeLocationLabel}
                selectedProviders={selectedProvidersForPreview}
                connectedAccounts={activeIntegrations.map((i) => ({
                  provider: i.provider,
                  name: i.name,
                  handle: i.handle,
                  avatarUrl: i.avatarUrl,
                }))}
              />
            </div>

            {/* Publication Timing & Submit Bar (`T-089` PKT-locked) */}
            <div className="flex flex-col justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-4">
                <RadioGroup
                  value={publishNow ? "now" : "schedule"}
                  onValueChange={(v) => setPublishNow(v === "now")}
                  className="flex w-fit items-center gap-4"
                >
                  <Label
                    htmlFor="pub-timing-now"
                    className="flex cursor-pointer items-center gap-1.5 text-xs font-medium"
                  >
                    <RadioGroupItem value="now" id="pub-timing-now" />
                    <span>Publish Immediately</span>
                  </Label>
                  <Label
                    htmlFor="pub-timing-schedule"
                    className="flex cursor-pointer items-center gap-1.5 text-xs font-medium"
                  >
                    <RadioGroupItem value="schedule" id="pub-timing-schedule" />
                    <span>Schedule for Later (PKT)</span>
                  </Label>
                </RadioGroup>

                {!publishNow && (
                  <div className="flex items-center gap-2">
                    <Calendar
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      aria-label="Scheduled date and time in Pakistan Standard Time"
                      type="datetime-local"
                      value={scheduledDateTime}
                      onChange={(e) => setScheduledDateTime(e.target.value)}
                      className="h-8 w-48 bg-background font-mono text-xs"
                    />
                    <Badge
                      variant="outline"
                      className="border-gold-border font-mono text-[10px] text-primary"
                    >
                      PKT +05:00
                    </Badge>
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isQueueingNextSlot}
                  onClick={handleQueueNextFreeSlot}
                  className="h-8 cursor-pointer gap-1.5 border-gold-border text-xs font-bold text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                >
                  {isQueueingNextSlot ? (
                    <Loader2
                      className="size-3 animate-spin text-gold-text motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="size-3 text-gold-text"
                      aria-hidden="true"
                    />
                  )}
                  <span>Queue in Next Free PKT Slot</span>
                </Button>
              </div>

              <Button
                type="submit"
                disabled={
                  isSubmitting || effectiveSelectedTargetIds.length === 0
                }
                className="shrink-0 cursor-pointer gap-2 bg-primary text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                {isSubmitting ? (
                  <Loader2
                    className="size-4 animate-spin text-gold motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Send className="size-4 text-gold" aria-hidden="true" />
                )}
                <span>
                  {publishNow
                    ? `Publish ${FORMAT_DISPLAY_NAMES[postFormat]} Immediately (${effectiveSelectedTargetIds.length} Account${effectiveSelectedTargetIds.length === 1 ? "" : "s"})`
                    : `Schedule ${FORMAT_DISPLAY_NAMES[postFormat]} (${effectiveSelectedTargetIds.length} Account${effectiveSelectedTargetIds.length === 1 ? "" : "s"})`}
                </span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Live Scheduled & Published Queue / Visual PKT Calendar */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
                <Calendar className="size-4 text-primary" aria-hidden="true" />
                <span>
                  {activeSocialSubView === "calendar"
                    ? "PKT Social Publishing Calendar"
                    : `Scheduled & Published Queue (${totalScheduledPosts})`}
                </span>
              </CardTitle>
              <CardDescription className="text-xs">
                {activeSocialSubView === "calendar"
                  ? "Interactive visual calendar in Asia/Karachi (UTC+5) with peak Umrah slots (11 AM, 4 PM, 9 PM) and 1-click rescheduling."
                  : "Monitor live post state across accounts, preview across Core 5 devices, or inspect verified per-platform engagement analytics."}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Tabs
                value={activeSocialSubView}
                onValueChange={(v) =>
                  setActiveSocialSubView(v as "calendar" | "queue")
                }
              >
                <TabsList className="h-auto rounded-lg border border-border bg-secondary p-0.5">
                  <TabsTrigger
                    value="calendar"
                    className="h-auto flex-none cursor-pointer rounded-md px-3 py-1 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs"
                  >
                    Visual Calendar (PKT)
                  </TabsTrigger>
                  <TabsTrigger
                    value="queue"
                    className="h-auto flex-none cursor-pointer rounded-md px-3 py-1 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs"
                  >
                    List Queue
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {activeSocialSubView === "queue" && (
                <Tabs
                  value={queueFilter}
                  onValueChange={(v) => setQueueFilter(v)}
                >
                  <TabsList className="flex h-auto gap-1 overflow-x-auto bg-transparent p-0">
                    {[
                      { id: "all", label: "All" },
                      { id: "scheduled", label: "Scheduled" },
                      { id: "publishing", label: "Publishing" },
                      { id: "completed", label: "Published" },
                      { id: "failed", label: "Failed" },
                      { id: "cancelled", label: "Cancelled" },
                    ].map((f) => (
                      <TabsTrigger
                        key={f.id}
                        value={f.id}
                        className="h-auto flex-none cursor-pointer rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground data-active:bg-primary data-active:font-bold data-active:text-primary-foreground"
                      >
                        {f.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 p-4">
          {activeSocialSubView === "calendar" ? (
            <SocialCalendarView
              scheduledPosts={scheduledPosts}
              initialNowMs={initialNowMs}
              onSelectSlot={(dateKey, slot) => {
                const newUtc = parsePktSlotToUtc(dateKey, slot)
                setScheduledDateTime(formatPktDateTimeLocal(newUtc))
                setPublishNow(false)
                setComposerNotice({
                  type: "success",
                  message: `Pre-filled composer for ${dateKey} at ${slot} PKT. Customize your post and click Schedule!`,
                })
                window.scrollTo({ top: 300, behavior: "smooth" })
              }}
              onSelectPost={(post) => setPreviewModalPost(post)}
              onRefresh={() => router.refresh()}
            />
          ) : filteredPosts.length === 0 ? (
            <Empty className="rounded-xl border border-dashed border-border p-8">
              <EmptyHeader>
                <EmptyTitle className="text-xs font-medium text-muted-foreground">
                  No posts found matching the filter &quot;{queueFilter}&quot;.
                </EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            filteredPosts.map((post) => {
              const isBusy = busyActionId === post.id
              const isSyncingAnalytics = syncingAnalyticsPostId === post.id
              const hasPublishedTargets = post.targets.some(
                (t) => t.status === "published"
              )
              const isBreakdownExpanded = expandedBreakdownPostIds.includes(
                post.id
              )

              const aggregatedMetrics = post.targets.reduce(
                (acc, t) => {
                  const data = t.analyticsData
                  if (data) {
                    acc.hasMetrics = true
                    acc.impressions += data.impressions || 0
                    acc.likes += data.likes || 0
                    acc.comments += data.comments || 0
                    acc.shares += data.shares || 0
                    acc.clicks += data.clicks || 0
                    if (
                      data.lastSyncedAt &&
                      (!acc.lastSyncedAt ||
                        data.lastSyncedAt > acc.lastSyncedAt)
                    ) {
                      acc.lastSyncedAt = data.lastSyncedAt
                    }
                  } else if (t.status === "published") {
                    acc.unavailableCount += 1
                  }
                  if (t.firstCommentExternalId || data?.firstCommentId) {
                    acc.firstCommentCount += 1
                  }
                  return acc
                },
                {
                  hasMetrics: false,
                  unavailableCount: 0,
                  impressions: 0,
                  likes: 0,
                  comments: 0,
                  shares: 0,
                  clicks: 0,
                  firstCommentCount: 0,
                  lastSyncedAt: null as string | null,
                }
              )

              const postEngagementRatePct = computeEngagementRate({
                views: aggregatedMetrics.impressions,
                likes: aggregatedMetrics.likes,
                comments: aggregatedMetrics.comments,
                shares: aggregatedMetrics.shares,
                clicks: aggregatedMetrics.clicks,
              })

              const postThumbUrl = post.mediaUrls[0] || ""
              const postThumbImageUrl =
                getRenderableImagePreviewUrl(postThumbUrl)

              return (
                <div
                  key={post.id}
                  className="flex flex-col gap-3 rounded-xl bg-secondary/45 p-3.5 transition-colors hover:bg-secondary/65 motion-reduce:transition-none"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                        {postThumbImageUrl ? (
                          <Image
                            src={postThumbImageUrl}
                            alt={
                              post.platformCaptions?._meta?.title ||
                              "Campaign preview"
                            }
                            fill
                            unoptimized
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : postThumbUrl && isPdfAssetUrl(postThumbUrl) ? (
                          <div className="flex h-full w-full items-center justify-center bg-accent/60 text-primary">
                            <FileText
                              className="size-4 text-gold-text"
                              aria-hidden="true"
                            />
                          </div>
                        ) : postThumbUrl ? (
                          <div className="flex h-full w-full items-center justify-center bg-secondary text-primary">
                            <Film
                              className="size-4 text-gold-text"
                              aria-hidden="true"
                            />
                          </div>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                            Post
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-gold-border text-[10px] font-semibold text-primary"
                          >
                            {FORMAT_DISPLAY_NAMES[post.postFormat || "FEED"]}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-[10px] font-medium capitalize"
                          >
                            {post.campaignStage.replace(/_/g, " ")}
                          </Badge>
                          <Badge
                            className={cn(
                              "border text-[10px] font-bold capitalize",
                              post.status === "completed" &&
                                "border-status-success-border bg-status-success-bg text-status-success",
                              post.status === "scheduled" &&
                                "border-status-warning-border bg-status-warning-bg text-status-warning",
                              post.status === "publishing" &&
                                "border-status-info-border bg-status-info-bg text-status-info",
                              (post.status === "failed" ||
                                post.status === "partially_failed") &&
                                "border-status-danger-border bg-status-danger-bg text-status-danger",
                              post.status === "cancelled" &&
                                "border-border bg-secondary text-muted-foreground"
                            )}
                          >
                            {post.status.replace(/_/g, " ")}
                          </Badge>
                          {post.firstComment && (
                            <Badge
                              variant="outline"
                              className="border-status-success-border bg-status-success-bg text-[10px] font-medium text-status-success"
                            >
                              + First-Comment Link
                              {aggregatedMetrics.firstCommentCount > 0
                                ? ` (${aggregatedMetrics.firstCommentCount} Posted)`
                                : ""}
                            </Badge>
                          )}
                        </div>

                        <p className="line-clamp-2 font-mono text-xs text-foreground">
                          {post.caption}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[10px] text-muted-foreground tabular-nums">
                          <span>
                            Scheduled (PKT): {formatDateSafe(post.scheduledFor)}
                          </span>
                          {post.twoStepDelayMinutes > 0 && (
                            <span>Delay: {post.twoStepDelayMinutes}m</span>
                          )}
                          {aggregatedMetrics.lastSyncedAt && (
                            <span>
                              Synced:{" "}
                              {formatDateSafe(aggregatedMetrics.lastSyncedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewModalPost(post)}
                        className="h-7 cursor-pointer gap-1 border-border text-[11px] font-semibold text-foreground transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                      >
                        <Smartphone
                          className="size-3 text-gold-text"
                          aria-hidden="true"
                        />
                        <span>Preview</span>
                      </Button>

                      {(hasPublishedTargets || post.status === "completed") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSyncingAnalytics}
                          onClick={() => handleSyncPostAnalytics(post.id)}
                          className="h-7 cursor-pointer gap-1 border-gold-border text-[11px] font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                        >
                          {isSyncingAnalytics ? (
                            <Loader2
                              className="size-3 animate-spin text-gold-text motion-reduce:animate-none"
                              aria-hidden="true"
                            />
                          ) : (
                            <BarChart3
                              className="size-3 text-gold-text"
                              aria-hidden="true"
                            />
                          )}
                          <span>Sync Metrics</span>
                        </Button>
                      )}

                      {(post.status === "scheduled" ||
                        post.status === "draft") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleCancelPost(post.id)}
                          className="h-7 cursor-pointer border-status-danger-border text-[11px] text-status-danger transition-colors hover:bg-status-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                        >
                          {isBusy ? (
                            <Loader2
                              className="size-3 animate-spin motion-reduce:animate-none"
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                          ) : (
                            <X
                              className="size-3"
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                          )}
                          Cancel Post
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Honest Analytics Strip (`T-036`) */}
                  {(aggregatedMetrics.hasMetrics || hasPublishedTargets) && (
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background/85 px-3 py-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground">
                          <BarChart3
                            className="size-3.5 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>Live Engagement Metrics:</span>
                          {aggregatedMetrics.hasMetrics ? (
                            <Badge
                              variant="outline"
                              className="border-gold-border text-[10px] font-medium text-primary tabular-nums"
                            >
                              <span className="font-mono font-semibold">
                                {postEngagementRatePct.toFixed(2)}%
                              </span>{" "}
                              Eng. Rate
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="border-status-warning-border bg-status-warning-bg text-[10px] font-medium text-status-warning"
                            >
                              Analytics unavailable. Click Sync Metrics
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                          {aggregatedMetrics.hasMetrics && (
                            <>
                              <span className="inline-flex items-center gap-1 rounded bg-secondary/60 px-2 py-0.5">
                                <Eye
                                  className="size-3 text-primary"
                                  aria-hidden="true"
                                />
                                <span>Views:</span>
                                <strong className="font-mono">
                                  {aggregatedMetrics.impressions.toLocaleString()}
                                </strong>
                              </span>
                              <span className="inline-flex items-center gap-1 rounded bg-secondary/60 px-2 py-0.5">
                                <Heart
                                  className="size-3 text-status-danger"
                                  aria-hidden="true"
                                />
                                <span>Likes:</span>
                                <strong className="font-mono">
                                  {aggregatedMetrics.likes.toLocaleString()}
                                </strong>
                              </span>
                              <span className="inline-flex items-center gap-1 rounded bg-secondary/60 px-2 py-0.5">
                                <MessageSquare
                                  className="size-3 text-status-info"
                                  aria-hidden="true"
                                />
                                <span>Comments:</span>
                                <strong className="font-mono">
                                  {aggregatedMetrics.comments.toLocaleString()}
                                </strong>
                              </span>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleBreakdownExpand(post.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none"
                          >
                            <span>
                              {isBreakdownExpanded
                                ? "Hide Breakdown"
                                : "Per-Platform Breakdown"}
                            </span>
                            {isBreakdownExpanded ? (
                              <ChevronUp
                                className="size-3 text-gold"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="size-3 text-gold"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      </div>

                      {isBreakdownExpanded && (
                        <div className="flex flex-col gap-2 rounded-xl bg-accent/45 p-3">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {post.targets.map((target) => {
                              const data = target.analyticsData
                              if (!data) {
                                return (
                                  <div
                                    key={target.id}
                                    className="flex flex-col gap-1.5 rounded-lg bg-background p-2.5 text-[11px]"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <Badge
                                        variant="outline"
                                        className="border-primary/30 text-[10px] font-semibold text-primary"
                                      >
                                        {
                                          PLATFORM_DISPLAY_NAMES[
                                            target.integration.provider
                                          ]
                                        }
                                      </Badge>
                                      <span className="text-[10px] font-medium text-status-warning">
                                        Unavailable
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground">
                                      Live provider metrics not yet synced for {target.integration.name}.
                                    </p>
                                  </div>
                                )
                              }

                              const views = data.impressions ?? 0
                              const likes = data.likes ?? 0
                              const comments = data.comments ?? 0
                              const shares = data.shares ?? 0
                              const clicks = data.clicks ?? 0
                              const ratePct = computeEngagementRate({
                                views,
                                likes,
                                comments,
                                shares,
                                clicks,
                              })

                              return (
                                <div
                                  key={target.id}
                                  className="flex flex-col gap-2 rounded-lg bg-background p-2.5 text-[11px]"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <Badge
                                        variant="outline"
                                        className="border-primary/30 text-[10px] font-semibold text-primary"
                                      >
                                        {
                                          PLATFORM_DISPLAY_NAMES[
                                            target.integration.provider
                                          ]
                                        }
                                      </Badge>
                                      <span className="truncate font-semibold text-foreground">
                                        {target.integration.name}
                                      </span>
                                    </div>
                                    <span className="font-mono text-[10px] font-bold text-primary tabular-nums">
                                      {ratePct.toFixed(2)}%
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-5 gap-1 rounded bg-secondary/45 p-1.5 text-center text-[10px] tabular-nums">
                                    <div>
                                      <p className="text-[9px] text-muted-foreground">
                                        Views
                                      </p>
                                      <p className="font-mono font-bold">
                                        {views.toLocaleString()}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[9px] text-muted-foreground">
                                        Likes
                                      </p>
                                      <p className="font-mono font-bold">
                                        {likes.toLocaleString()}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[9px] text-muted-foreground">
                                        Cmts
                                      </p>
                                      <p className="font-mono font-bold">
                                        {comments.toLocaleString()}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[9px] text-muted-foreground">
                                        Shares
                                      </p>
                                      <p className="font-mono font-bold">
                                        {shares.toLocaleString()}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[9px] text-muted-foreground">
                                        Clicks
                                      </p>
                                      <p className="font-mono font-bold">
                                        {clicks.toLocaleString()}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex flex-col gap-1">
                                    <Progress
                                      value={Math.min(
                                        100,
                                        Math.round(ratePct * 5)
                                      )}
                                      aria-label="Campaign engagement rate progress"
                                      className="h-1.5 bg-secondary"
                                    />
                                    <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                                      <span>
                                        {data.lastSyncedAt
                                          ? `Synced ${formatDateSafe(data.lastSyncedAt)}`
                                          : "Not synced yet"}
                                      </span>
                                      {target.publishedUrl && (
                                        <a
                                          href={target.publishedUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                        >
                                          <span>Open Post</span>
                                          <ExternalLink
                                            className="size-2.5"
                                            aria-hidden="true"
                                          />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Targets Status Strip */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-2">
                    <span className="text-[10px] font-bold text-muted-foreground">
                      Channel Targets ({post.targets.length}):
                    </span>
                    {post.targets.map((target) => {
                      const isTargetBusy = busyActionId === target.id
                      const targetAnalytics = target.analyticsData
                      return (
                        <div
                          key={target.id}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px]",
                            target.status === "published" &&
                              "border-status-success-border bg-status-success-bg text-status-success",
                            target.status === "pending" &&
                              "border-status-warning-border bg-status-warning-bg text-status-warning",
                            target.status === "publishing" &&
                              "border-status-info-border bg-status-info-bg text-status-info",
                            target.status === "failed" &&
                              "border-status-danger-border bg-status-danger-bg text-status-danger",
                            target.status === "skipped" &&
                              "border-border bg-secondary text-muted-foreground"
                          )}
                        >
                          <span className="text-[10px] font-bold">
                            {
                              PLATFORM_DISPLAY_NAMES[
                                target.integration.provider
                              ]
                            }
                          </span>
                          <span className="text-[10px] capitalize">
                            {target.status}
                          </span>

                          {targetAnalytics && (
                            <span className="inline-flex items-center gap-1 rounded bg-background/90 px-1.5 py-0.5 text-[10px] text-status-success tabular-nums">
                              <span>
                                <span className="font-mono">
                                  {targetAnalytics.impressions}
                                </span>{" "}
                                views
                              </span>
                              <span className="inline-flex items-center gap-0.5 font-mono">
                                {targetAnalytics.likes}
                                <Heart
                                  className="size-2.5 text-status-danger"
                                  aria-hidden="true"
                                />
                              </span>
                            </span>
                          )}

                          {(target.firstCommentExternalId ||
                            targetAnalytics?.firstCommentId) && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-primary"
                              title="First-Comment Auto-Plug Posted"
                            >
                              <Check className="size-2.5" aria-hidden="true" />
                              <span>1st Comment</span>
                            </span>
                          )}

                          {target.publishedUrl && (
                            <a
                              href={target.publishedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open published ${PLATFORM_DISPLAY_NAMES[target.integration.provider]} post`}
                              className="text-status-success hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <ExternalLink
                                className="size-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}

                          {target.status === "failed" && (
                            <button
                              type="button"
                              disabled={isTargetBusy}
                              onClick={() => handleRetryTarget(target.id)}
                              className="ml-1 inline-flex cursor-pointer items-center gap-1 font-bold text-status-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              {isTargetBusy ? (
                                <Loader2
                                  className="size-3 animate-spin motion-reduce:animate-none"
                                  aria-hidden="true"
                                />
                              ) : (
                                <RefreshCw
                                  className="size-3"
                                  aria-hidden="true"
                                />
                              )}
                              Retry
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })
          )}

          {/* Pagination Bar */}
          {totalPostsPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Page {postsPage} of {totalPostsPages} ({totalScheduledPosts}{" "}
                total posts)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={postsPage <= 1}
                  onClick={() => handlePostsPageChange(postsPage - 1)}
                  className="h-7 cursor-pointer gap-1 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={postsPage >= totalPostsPages}
                  onClick={() => handlePostsPageChange(postsPage + 1)}
                  className="h-7 cursor-pointer gap-1 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Queue Post Device Preview Modal */}
      <Dialog
        open={Boolean(previewModalPost)}
        onOpenChange={(open) => {
          if (!open) setPreviewModalPost(null)
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-base font-bold">
              <Smartphone
                className="size-4 text-gold-text"
                aria-hidden="true"
              />
              <span>Core 5 Platform Preview</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Inspect how this scheduled or published post renders across Instagram, Facebook, TikTok, YouTube Shorts, and Google Business Profile.
            </DialogDescription>
          </DialogHeader>

          {previewModalPost && (
            <SocialPlatformPreview
              caption={previewModalPost.caption}
              title={
                previewModalPost.platformCaptions?._meta?.title ||
                previewModalPost.postAsset?.title
              }
              postType={previewModalPost.postFormat || "FEED"}
              postFormat={previewModalPost.postFormat || "FEED"}
              publishMode={
                previewModalPost.campaignStage === "step_1_spotlight_hook"
                  ? "SPOTLIGHT_THEN_SHEET"
                  : "SINGLE"
              }
              mediaUrls={
                previewModalPost.socialJpegUrls?.length > 0
                  ? previewModalPost.socialJpegUrls
                  : previewModalPost.mediaUrls
              }
              spotlightMediaUrl={previewModalPost.mediaUrls[0] || null}
              postCode={campaignTag || "ART-UMRAH-01"}
              autoFirstComment={Boolean(previewModalPost.firstComment)}
              firstComment={previewModalPost.firstComment}
              whatsappNumber={primaryWhatsappDigits}
              officeLocationLabel={officeLocationLabel}
              selectedProviders={previewModalPost.targets.map(
                (t) => t.integration.provider
              )}
              connectedAccounts={activeIntegrations.map((i) => ({
                provider: i.provider,
                name: i.name,
                handle: i.handle,
                avatarUrl: i.avatarUrl,
              }))}
            />
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewModalPost(null)}
              className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Close Preview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Split Device Preview Composer Modal */}
      <Dialog open={isComposerModalOpen} onOpenChange={setIsComposerModalOpen}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-base font-bold">
              <Sparkles className="size-4 text-gold-text" aria-hidden="true" />
              <span>
                Core 5 Split Composer &amp; Live Device Previewer
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Edit your caption, toggle Feed / Reel / Story format, or switch 2-step funnel mode on the left and inspect all 5 platform mockups on the right.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="modal-post-title" className="text-xs font-bold">
                  Campaign Title
                </Label>
                <Input
                  id="modal-post-title"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Campaign title…"
                  className="h-9 bg-background text-xs"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="modal-post-caption" className="text-xs font-bold">
                  Post Caption &amp; Hashtags
                </Label>
                <Textarea
                  id="modal-post-caption"
                  rows={6}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="bg-background font-mono text-xs"
                />
              </div>

              <Label
                htmlFor="modal-two-step"
                className="flex cursor-pointer items-center justify-between rounded-lg bg-accent/50 p-3"
              >
                <span className="text-xs font-bold text-foreground">
                  2-Step Funnel Mode (Hook then Follow-Up)
                </span>
                <Checkbox
                  id="modal-two-step"
                  checked={isTwoStepEnabled}
                  onCheckedChange={(checked) =>
                    setIsTwoStepEnabled(checked === true)
                  }
                />
              </Label>

              {postFormat !== "STORY" && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="modal-first-comment"
                      className="text-xs font-bold"
                    >
                      Pinned First Comment
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={handleGenerateFirstComment}
                      className="h-6 cursor-pointer text-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Auto-Generate CTA
                    </Button>
                  </div>
                  <Textarea
                    id="modal-first-comment"
                    rows={3}
                    value={firstComment}
                    onChange={(e) => setFirstComment(e.target.value)}
                    className="bg-background font-mono text-xs"
                  />
                </div>
              )}
            </div>

            <SocialPlatformPreview
              caption={caption}
              title={postTitle.trim() || undefined}
              postType={postFormat}
              postFormat={postFormat}
              onPostTypeChange={(fmt) => setPostFormat(fmt)}
              publishMode={
                isTwoStepEnabled ? "SPOTLIGHT_THEN_SHEET" : "SINGLE"
              }
              mediaUrls={mediaUrls}
              spotlightMediaUrl={mediaUrls[0] || null}
              sheetMediaUrl={followUpMediaUrl.trim() || mediaUrls[0] || null}
              postCode={campaignTag.trim() || "ART-UMRAH-01"}
              packageTitle={postTitle.trim() || undefined}
              autoFirstComment={Boolean(firstComment.trim())}
              firstComment={firstComment}
              whatsappNumber={primaryWhatsappDigits}
              officeLocationLabel={officeLocationLabel}
              selectedProviders={selectedProvidersForPreview}
              connectedAccounts={activeIntegrations.map((i) => ({
                provider: i.provider,
                name: i.name,
                handle: i.handle,
                avatarUrl: i.avatarUrl,
              }))}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsComposerModalOpen(false)}
              className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SeoPackageSpotlightDialog
        open={isSeoSpotlightOpen}
        onOpenChange={setIsSeoSpotlightOpen}
        onApplyToComposer={handleApplySeoSpotlight}
      />
    </div>
  )
}
