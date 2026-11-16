import { BarChart3, Film, LineChart, PenLine, Search, Send, type LucideIcon } from "lucide-react";
import type { AgentKind } from "@/lib/types";

export const AGENT_ICONS: Record<AgentKind, LucideIcon> = {
  research: Search,
  analyst: LineChart,
  content: PenLine,
  video: Film,
  publisher: Send,
  analytics: BarChart3,
};
