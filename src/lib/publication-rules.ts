import type { Content, SocialAccount, Role } from './types';
import { can } from './rbac';
export function publicationError(content: Content | undefined, account: SocialAccount | undefined, role: Role | null, userId: string | undefined): string | null {
  if (!can(role, 'publish.execute')) return 'Seu perfil não pode publicar.';
  if (!content || content.status !== 'approved') return 'Somente conteúdos aprovados podem ser publicados.';
  if (!account || account.status !== 'connected') return 'Selecione uma conta conectada.';
  if (role !== 'admin' && (!userId || !account.allowedUserIds.includes(userId))) return 'Você não tem acesso a esta conta.';
  if (!account.allowedAgentIds.includes('ag_publisher')) return 'O Agente Publicador não tem acesso a esta conta.';
  return null;
}
export function scheduleError(when: string, now = Date.now()): string | null {
  const t = new Date(when).getTime();
  return !Number.isFinite(t) || t <= now ? 'Escolha uma data e hora no futuro.' : null;
}
