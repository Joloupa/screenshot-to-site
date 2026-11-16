import {
  BarChart3,
  Bot,
  CalendarClock,
  ClipboardCheck,
  LayoutDashboard,
  Link2,
  PenSquare,
  ScrollText,
  Search,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/rbac";

export interface NavItem {
  to: "/dashboard" | "/agentes" | "/monitoramento" | "/integracoes" | "/pesquisa" | "/estudio" | "/aprovacoes" | "/publicacoes" | "/analytics" | "/usuarios";
  label: string;
  icon: LucideIcon;
  permission: Permission;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Visão geral",
    items: [{ to: "/dashboard", label: "Painel", icon: LayoutDashboard, permission: "dashboard.view" }],
  },
  {
    label: "Inteligência",
    items: [
      { to: "/agentes", label: "Agentes de IA", icon: Bot, permission: "agents.view" },
      { to: "/monitoramento", label: "Monitoramento", icon: ScrollText, permission: "logs.view" },
      { to: "/pesquisa", label: "Pesquisa de produtos", icon: Search, permission: "research.view" },
    ],
  },
  {
    label: "Conteúdo",
    items: [
      { to: "/estudio", label: "Estúdio de criação", icon: PenSquare, permission: "content.view" },
      { to: "/aprovacoes", label: "Aprovações", icon: ClipboardCheck, permission: "approvals.view" },
      { to: "/publicacoes", label: "Publicação & agenda", icon: CalendarClock, permission: "publish.view" },
      { to: "/analytics", label: "Analytics", icon: BarChart3, permission: "analytics.view" },
    ],
  },
  {
    label: "Configuração",
    items: [
      { to: "/integracoes", label: "Integrações", icon: Link2, permission: "integrations.view" },
      { to: "/usuarios", label: "Usuários & papéis", icon: Users, permission: "users.manage" },
    ],
  },
];
