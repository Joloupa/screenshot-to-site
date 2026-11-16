export type Role = "admin" | "operator" | "reviewer" | "viewer";

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export type AgentKind = "research" | "analyst" | "content" | "video" | "publisher" | "analytics";
export type AgentStatus = "active" | "inactive" | "error";

export interface Agent {
  id: string;
  kind: AgentKind;
  name: string;
  role: string;
  scope: string;
  systemPrompt: string;
  model: string;
  temperature: number;
  maxTokens: number;
  apiKeyRef: string;
  webhookUrl: string;
  status: AgentStatus;
  lastLatencyMs: number | null;
  lastTestedAt: string | null;
}

export type LogLevel = "info" | "warning" | "error";

export interface AgentLog {
  id: string;
  agentId: string;
  level: LogLevel;
  message: string;
  statusCode: number;
  executionMs: number;
  workflow: string;
  payload: Record<string, unknown>;
  createdAt: string;
  retried?: boolean;
}

export type PlatformType = "instagram" | "youtube" | "tiktok" | "shopee" | "mercadolivre" | "amazon";

export interface SocialAccount {
  id: string;
  platform: PlatformType;
  accountName: string;
  status: "connected" | "disconnected";
  connectedAt: string | null;
  /** user ids and agent ids allowed to manage/publish */
  allowedUserIds: string[];
  allowedAgentIds: string[];
}

export interface ProductResult {
  id: string;
  name: string;
  source: PlatformType;
  url: string;
  image: string;
  price: number;
  rating: number;
  reviews: number;
  commissionPct: number;
  demandScore: number;
  searchVolume: number;
  trend: number[];
}

export interface Research {
  id: string;
  query: string;
  mode: "name" | "keywords" | "category" | "url";
  createdAt: string;
  summary: string;
  results: ProductResult[];
}

export type ApprovalStatus = "draft" | "in_review" | "approved" | "rejected";
export type Tone = "Persuasivo" | "Educativo" | "Humorado" | "Inspirador" | "Urgente";
export type Objective = "Vendas" | "Engajamento" | "Leads";
export type Channel = "instagram_feed" | "instagram_reels" | "youtube_shorts" | "tiktok";

export interface CampaignParams {
  title: string;
  productId: string | null;
  tone: Tone;
  audience: string;
  objective: Objective;
  cta: string;
  brandGuidelines: string;
}

export interface MediaItem {
  id: string;
  url: string;
  kind: "image" | "video";
  name: string;
  origin: "upload" | "ai";
}

export interface ContentVersion {
  id: string;
  number: number;
  caption: string;
  script: string;
  hashtags: string[];
  changedBy: string;
  note: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  type: "created" | "generated" | "edited" | "submitted" | "approved" | "rejected" | "comment" | "agent" | "published" | "scheduled";
  actor: string;
  message: string;
  createdAt: string;
}

export interface Content {
  id: string;
  params: CampaignParams;
  caption: string;
  script: string;
  hashtags: string[];
  media: MediaItem[];
  channel: Channel;
  status: ApprovalStatus;
  rejectionReason: string | null;
  versions: ContentVersion[];
  audit: AuditEvent[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Publication {
  id: string;
  contentId: string;
  accountId: string;
  scheduledFor: string | null;
  publishedAt: string | null;
  status: "scheduled" | "published" | "failed" | "cancelled";
  externalId: string | null;
  metrics: PublicationMetrics | null;
}

export interface PublicationMetrics {
  views: number | null;
  likes: number | null;
  comments: number | null;
  clicks: number | null;
  conversions: number | null;
  daily: { day: string; views: number; clicks: number }[];
  updatedAt: string;
}
