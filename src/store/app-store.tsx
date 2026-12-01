import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { authenticate, validateSignup, type SignupErrors, type SignupInput } from "@/lib/auth-rules";
import { can as canRole, type Permission } from "@/lib/rbac";
import {
  LOG_POOL,
  SEED_ACCOUNTS,
  SEED_AGENTS,
  SEED_CONTENTS,
  SEED_LOGS,
  SEED_PUBLICATIONS,
  SEED_RESEARCHES,
  SEED_USERS,
  makeMetrics,
} from "@/lib/mock-data";
import { rand, sleep, uid } from "@/lib/sim";
import { repairProductSource } from "@/lib/platform-rules";
import type {
  Agent,
  AgentLog,
  AuditEvent,
  Content,
  Publication,
  Research,
  Role,
  SocialAccount,
  User,
} from "@/lib/types";

interface State {
  users: User[];
  sessionUserId: string | null;
  simulatedRole: Role | null;
  agents: Agent[];
  logs: AgentLog[];
  accounts: SocialAccount[];
  researches: Research[];
  contents: Content[];
  publications: Publication[];
  liveLogs: boolean;
}

const initialState: State = {
  users: SEED_USERS,
  sessionUserId: null,
  simulatedRole: null,
  agents: SEED_AGENTS,
  logs: SEED_LOGS,
  accounts: SEED_ACCOUNTS,
  researches: SEED_RESEARCHES,
  contents: SEED_CONTENTS,
  publications: SEED_PUBLICATIONS,
  liveLogs: true,
};

const STORAGE_KEY = "vendaia-state-v1";
const nowIso = () => new Date().toISOString();

function useAppStoreValue() {
  const [state, setState] = useState<State>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const restored: State = { ...initialState, ...JSON.parse(raw) };
        restored.researches = restored.researches.map((research) => ({
          ...research,
          results: research.results.map(repairProductSource),
        }));
        setState(restored);
      }
    } catch {
      /* ignora estado corrompido */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota excedida: mantém apenas em memória */
    }
  }, [state, hydrated]);

  const update = useCallback((fn: (s: State) => State) => setState((s) => fn(s)), []);

  const currentUser = state.users.find((u) => u.id === state.sessionUserId) ?? null;
  const role: Role | null = currentUser ? (state.simulatedRole ?? currentUser.role) : null;
  const can = useCallback((p: Permission) => canRole(role, p), [role]);
  const actorName = currentUser?.name ?? "Sistema";

  /* ---------- logs ---------- */
  const addLog = useCallback(
    (log: Omit<AgentLog, "id" | "createdAt">) =>
      update((s) => ({ ...s, logs: [{ ...log, id: uid("log"), createdAt: nowIso() }, ...s.logs].slice(0, 250) })),
    [update],
  );

  // Stream de logs em tempo real (simulação dos workflows n8n)
  useEffect(() => {
    if (!hydrated || !state.liveLogs || !state.sessionUserId) return;
    const t = setInterval(() => {
      const tpl = LOG_POOL[rand(0, LOG_POOL.length - 1)];
      if (!tpl) return;
      addLog({
        agentId: tpl.agentId,
        level: tpl.level,
        message: tpl.message,
        statusCode: tpl.code,
        executionMs: rand(180, 3400),
        workflow: tpl.workflow,
        payload: { execution_id: `n8n-${rand(9000, 99999)}`, attempt: 1, node: "HTTP Request" },
      });
    }, 7000);
    return () => clearInterval(t);
  }, [hydrated, state.liveLogs, state.sessionUserId, addLog]);

  /* ---------- auth ---------- */
  const signup = useCallback(
    (input: SignupInput): { ok: boolean; errors: SignupErrors } => {
      const errors = validateSignup(input, ref.current.users);
      if (Object.keys(errors).length) return { ok: false, errors };
      const user: User = {
        id: uid("u"),
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        password: input.password,
        role: "operator",
        active: true,
        createdAt: nowIso(),
      };
      update((s) => ({ ...s, users: [...s.users, user] }));
      return { ok: true, errors: {} };
    },
    [update],
  );

  const login = useCallback(
    (email: string, password: string) => {
      const r = authenticate(ref.current.users, email, password);
      if (r.ok) update((s) => ({ ...s, sessionUserId: r.user.id, simulatedRole: null }));
      return r;
    },
    [update],
  );

  const logout = useCallback(() => update((s) => ({ ...s, sessionUserId: null, simulatedRole: null })), [update]);
  const resetPassword = useCallback(
    (email: string, password: string) =>
      update((s) => ({ ...s, users: s.users.map((u) => (u.email === email ? { ...u, password } : u)) })),
    [update],
  );
  const setSimulatedRole = useCallback((r: Role | null) => update((s) => ({ ...s, simulatedRole: r })), [update]);

  /* ---------- usuários ---------- */
  const updateUser = useCallback(
    (id: string, patch: Partial<User>) => update((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) })),
    [update],
  );
  const inviteUser = useCallback(
    (name: string, email: string, r: Role) =>
      update((s) => ({
        ...s,
        users: [...s.users, { id: uid("u"), name, email: email.toLowerCase(), password: "123456", role: r, active: true, createdAt: nowIso() }],
      })),
    [update],
  );

  /* ---------- agentes ---------- */
  const updateAgent = useCallback(
    (id: string, patch: Partial<Agent>) =>
      update((s) => ({ ...s, agents: s.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
    [update],
  );

  const testAgent = useCallback(
    async (id: string) => {
      const agent = ref.current.agents.find((a) => a.id === id);
      if (!agent) return { ok: false, latency: 0, error: "Agente não encontrado" };
      const latency = rand(280, 2200);
      await sleep(Math.min(latency, 1800) + 400);
      const missingCreds = !agent.apiKeyRef.trim() || !/^https?:\/\//.test(agent.webhookUrl);
      const ok = !missingCreds && (agent.kind !== "video" || Math.random() > 0.5) && Math.random() > 0.08;
      const error = missingCreds ? "Credencial ou webhook n8n ausente" : ok ? null : "Timeout ao chamar o webhook n8n (504)";
      updateAgent(id, { status: ok ? "active" : "error", lastLatencyMs: ok ? latency : null, lastTestedAt: nowIso() });
      addLog({
        agentId: id,
        level: ok ? "info" : "error",
        message: ok ? `Teste de conexão OK (${latency} ms)` : `Teste de conexão falhou: ${error}`,
        statusCode: ok ? 200 : missingCreds ? 401 : 504,
        executionMs: latency,
        workflow: "health-check",
        payload: { model: agent.model, webhook: agent.webhookUrl },
      });
      return { ok, latency, error };
    },
    [addLog, updateAgent],
  );

  const retryLog = useCallback(
    async (logId: string) => {
      const log = ref.current.logs.find((l) => l.id === logId);
      if (!log) return false;
      await sleep(rand(900, 1800));
      const ok = Math.random() > 0.2;
      update((s) => ({ ...s, logs: s.logs.map((l) => (l.id === logId ? { ...l, retried: true } : l)) }));
      addLog({
        agentId: log.agentId,
        level: ok ? "info" : "error",
        message: ok ? `Reexecução bem-sucedida: ${log.workflow}` : `Reexecução falhou novamente: ${log.workflow}`,
        statusCode: ok ? 200 : log.statusCode,
        executionMs: rand(300, 2400),
        workflow: log.workflow,
        payload: { ...log.payload, attempt: Number(log.payload["attempt"] ?? 1) + 1, retry_of: log.id },
      });
      if (ok) updateAgent(log.agentId, { status: "active" });
      return ok;
    },
    [addLog, update, updateAgent],
  );

  const setLiveLogs = useCallback((v: boolean) => update((s) => ({ ...s, liveLogs: v })), [update]);

  /* ---------- integrações ---------- */
  const connectAccount = useCallback(
    (id: string, accountName: string) =>
      update((s) => ({
        ...s,
        accounts: s.accounts.map((a) => (a.id === id ? { ...a, accountName, status: "connected", connectedAt: nowIso() } : a)),
      })),
    [update],
  );
  const disconnectAccount = useCallback(
    (id: string) =>
      update((s) => ({ ...s, accounts: s.accounts.map((a) => (a.id === id ? { ...a, status: "disconnected", connectedAt: null } : a)) })),
    [update],
  );
  const toggleAccountAccess = useCallback(
    (accountId: string, kind: "user" | "agent", subjectId: string) =>
      update((s) => ({
        ...s,
        accounts: s.accounts.map((a) => {
          if (a.id !== accountId) return a;
          const key = kind === "user" ? "allowedUserIds" : "allowedAgentIds";
          const list = a[key];
          return { ...a, [key]: list.includes(subjectId) ? list.filter((x) => x !== subjectId) : [...list, subjectId] };
        }),
      })),
    [update],
  );

  /* ---------- pesquisa ---------- */
  const addResearch = useCallback((r: Research) => update((s) => ({ ...s, researches: [r, ...s.researches].slice(0, 20) })), [update]);

  /* ---------- conteúdo ---------- */
  const audit = (type: AuditEvent["type"], actor: string, message: string): AuditEvent => ({
    id: uid("ev"),
    type,
    actor,
    message,
    createdAt: nowIso(),
  });

  const upsertContent = useCallback(
    (c: Content) =>
      update((s) => {
        const exists = s.contents.some((x) => x.id === c.id);
        const next = { ...c, updatedAt: nowIso() };
        return { ...s, contents: exists ? s.contents.map((x) => (x.id === c.id ? next : x)) : [next, ...s.contents] };
      }),
    [update],
  );

  const deleteContent = useCallback((id: string) => update((s) => ({ ...s, contents: s.contents.filter((c) => c.id !== id) })), [update]);

  const addAudit = useCallback(
    (contentId: string, type: AuditEvent["type"], message: string, actor?: string) =>
      update((s) => ({
        ...s,
        contents: s.contents.map((c) => (c.id === contentId ? { ...c, audit: [...c.audit, audit(type, actor ?? actorName, message)] } : c)),
      })),
    [update, actorName],
  );

  const snapshotVersion = (c: Content, note: string, by: string) => ({
    id: uid("v"),
    number: c.versions.length + 1,
    caption: c.caption,
    script: c.script,
    hashtags: c.hashtags,
    changedBy: by,
    note,
    createdAt: nowIso(),
  });

  const saveVersion = useCallback(
    (contentId: string, note: string) =>
      update((s) => ({
        ...s,
        contents: s.contents.map((c) =>
          c.id === contentId
            ? { ...c, versions: [...c.versions, snapshotVersion(c, note, actorName)], audit: [...c.audit, audit("edited", actorName, `Salvou versão: ${note}`)] }
            : c,
        ),
      })),
    [update, actorName],
  );

  const submitForReview = useCallback(
    (contentId: string) =>
      update((s) => ({
        ...s,
        contents: s.contents.map((c) =>
          c.id === contentId
            ? {
                ...c,
                status: "in_review",
                rejectionReason: null,
                versions: [...c.versions, snapshotVersion(c, "Enviado para revisão", actorName)],
                audit: [...c.audit, audit("submitted", actorName, "Enviou para revisão")],
                updatedAt: nowIso(),
              }
            : c,
        ),
      })),
    [update, actorName],
  );

  const decide = useCallback(
    (contentId: string, decision: "approved" | "rejected", text: string) =>
      update((s) => ({
        ...s,
        contents: s.contents.map((c) =>
          c.id === contentId
            ? {
                ...c,
                status: decision,
                rejectionReason: decision === "rejected" ? text : null,
                audit: [
                  ...c.audit,
                  audit(decision, actorName, decision === "approved" ? `Aprovou a publicação${text ? `: ${text}` : ""}` : `Rejeitou: ${text}`),
                ],
                updatedAt: nowIso(),
              }
            : c,
        ),
      })),
    [update, actorName],
  );

  /* ---------- publicações ---------- */
  const accountLabel = (accountId: string) => {
    const a = ref.current.accounts.find((x) => x.id === accountId);
    return a ? a.accountName : "conta";
  };

  const publishNow = useCallback(
    async (contentId: string, accountId: string) => {
      await sleep(rand(1400, 2400));
      const pub: Publication = {
        id: uid("pb"),
        contentId,
        accountId,
        scheduledFor: null,
        publishedAt: nowIso(),
        status: "published",
        externalId: `ext_${Math.random().toString(36).slice(2, 8)}`,
        metrics: makeMetrics(),
      };
      update((s) => ({ ...s, publications: [pub, ...s.publications] }));
      addAudit(contentId, "published", `Publicado em ${accountLabel(accountId)}`, "Agente Publicador");
      addLog({
        agentId: "ag_publisher",
        level: "info",
        message: `Post publicado em ${accountLabel(accountId)}`,
        statusCode: 201,
        executionMs: rand(400, 1800),
        workflow: "publicar",
        payload: { content_id: contentId, external_id: pub.externalId },
      });
      return pub;
    },
    [update, addAudit, addLog],
  );

  const schedule = useCallback(
    (contentId: string, accountId: string, when: string) => {
      const pub: Publication = { id: uid("pb"), contentId, accountId, scheduledFor: when, publishedAt: null, status: "scheduled", externalId: null, metrics: null };
      update((s) => ({ ...s, publications: [pub, ...s.publications] }));
      addAudit(contentId, "scheduled", `Agendado para ${new Date(when).toLocaleString("pt-BR")} em ${accountLabel(accountId)}`);
    },
    [update, addAudit],
  );

  const updatePublication = useCallback(
    (id: string, patch: Partial<Publication>) =>
      update((s) => ({ ...s, publications: s.publications.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
    [update],
  );

  const resetDemo = useCallback(() => {
    const keepSession = ref.current.sessionUserId;
    setState({ ...initialState, sessionUserId: keepSession });
  }, []);

  return useMemo(
    () => ({
      ...state,
      hydrated,
      currentUser,
      role,
      can,
      signup,
      login,
      logout,
      resetPassword,
      setSimulatedRole,
      updateUser,
      inviteUser,
      updateAgent,
      testAgent,
      addLog,
      retryLog,
      setLiveLogs,
      connectAccount,
      disconnectAccount,
      toggleAccountAccess,
      addResearch,
      upsertContent,
      deleteContent,
      addAudit,
      saveVersion,
      submitForReview,
      decide,
      publishNow,
      schedule,
      updatePublication,
      resetDemo,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, hydrated, currentUser, role, can, actorName],
  );
}

type Store = ReturnType<typeof useAppStoreValue>;
const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const value = useAppStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppStore must be used within AppStoreProvider");
  return v;
}
