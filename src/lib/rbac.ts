import type { Role } from "./types";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  operator: "Operador",
  reviewer: "Revisor/Aprovador",
  viewer: "Visualizador",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Acesso total, incluindo usuários e permissões.",
  operator: "Opera agentes, pesquisa, cria conteúdo e publica.",
  reviewer: "Revisa, aprova ou rejeita conteúdos.",
  viewer: "Somente leitura de painéis e métricas.",
};

export type Permission =
  | "dashboard.view"
  | "agents.view"
  | "agents.manage"
  | "agents.test"
  | "logs.view"
  | "logs.retry"
  | "integrations.view"
  | "integrations.manage"
  | "research.view"
  | "research.run"
  | "content.view"
  | "content.create"
  | "approvals.view"
  | "approvals.decide"
  | "publish.view"
  | "publish.execute"
  | "analytics.view"
  | "users.manage";

export const PERMISSION_LABELS: Record<Permission, string> = {
  "dashboard.view": "Ver painel",
  "agents.view": "Ver agentes",
  "agents.manage": "Configurar agentes",
  "agents.test": "Testar agentes",
  "logs.view": "Ver logs",
  "logs.retry": "Reexecutar workflows",
  "integrations.view": "Ver integrações",
  "integrations.manage": "Conectar plataformas",
  "research.view": "Ver pesquisas",
  "research.run": "Executar pesquisas",
  "content.view": "Ver conteúdos",
  "content.create": "Criar e editar conteúdo",
  "approvals.view": "Ver fila de aprovação",
  "approvals.decide": "Aprovar / rejeitar",
  "publish.view": "Ver publicações",
  "publish.execute": "Publicar e agendar",
  "analytics.view": "Ver analytics",
  "users.manage": "Gerenciar usuários",
};

const ALL = Object.keys(PERMISSION_LABELS) as Permission[];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: ALL,
  operator: [
    "dashboard.view",
    "agents.view",
    "agents.manage",
    "agents.test",
    "logs.view",
    "logs.retry",
    "integrations.view",
    "integrations.manage",
    "research.view",
    "research.run",
    "content.view",
    "content.create",
    "approvals.view",
    "publish.view",
    "publish.execute",
    "analytics.view",
  ],
  reviewer: [
    "dashboard.view",
    "agents.view",
    "logs.view",
    "research.view",
    "content.view",
    "approvals.view",
    "approvals.decide",
    "publish.view",
    "analytics.view",
  ],
  viewer: ["dashboard.view", "agents.view", "logs.view", "research.view", "content.view", "publish.view", "analytics.view"],
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export const ALL_PERMISSIONS = ALL;
