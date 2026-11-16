import type { User } from "./types";

/** E-mail reservado que simula conta já existente (E01H01). */
export const DUPLICATE_EMAIL_MOCK = "existente@teste.com";
export const INVALID_CREDENTIALS_MESSAGE = "E-mail ou senha incorretos";

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  confirm: string;
}

export type SignupErrors = Partial<Record<keyof SignupInput, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateSignup(input: SignupInput, existing: Pick<User, "email">[]): SignupErrors {
  const errors: SignupErrors = {};
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim()) errors.name = "Informe seu nome.";
  else if (input.name.trim().length < 2) errors.name = "O nome deve ter ao menos 2 caracteres.";
  if (!email) errors.email = "Informe seu e-mail.";
  else if (!EMAIL_RE.test(email)) errors.email = "Informe um e-mail válido.";
  else if (email === DUPLICATE_EMAIL_MOCK || existing.some((u) => u.email.toLowerCase() === email))
    errors.email = "Este e-mail já está cadastrado.";
  if (!input.password) errors.password = "Crie uma senha.";
  else if (input.password.length < 6) errors.password = "A senha deve ter ao menos 6 caracteres.";
  if (!input.confirm) errors.confirm = "Confirme sua senha.";
  else if (input.confirm !== input.password) errors.confirm = "As senhas não coincidem.";
  return errors;
}

export function authenticate(
  users: User[],
  email: string,
  password: string,
): { ok: true; user: User } | { ok: false; error: string } {
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || user.password !== password || !user.active) {
    // Mensagem genérica: não revela se o e-mail existe.
    return { ok: false, error: INVALID_CREDENTIALS_MESSAGE };
  }
  return { ok: true, user };
}

export type ResetTokenState = "valid" | "expired" | "invalid";

export function checkResetToken(token: string | undefined): ResetTokenState {
  if (!token) return "invalid";
  if (token === "expirado" || token.startsWith("exp-")) return "expired";
  if (token.startsWith("ok-") || token === "valido") return "valid";
  return "invalid";
}
