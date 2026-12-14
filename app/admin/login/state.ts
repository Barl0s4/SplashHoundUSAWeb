/**
 * Shared form state. Deliberately NOT in actions.ts: a "use server" module may
 * only export async functions, so a plain object there is a build error.
 */

export type LoginState = { ok: boolean; message: string };

export const initialLoginState: LoginState = { ok: false, message: "" };
