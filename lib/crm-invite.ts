import { createHash, randomBytes } from "node:crypto";

// Enlace de invitación: el token viaja solo en el enlace; en la base se guarda su hash.
export const INVITE_DAYS = 7;

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function newInvite() {
  const token = randomBytes(32).toString("hex");
  return {
    token,
    hash: hashInviteToken(token),
    expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
  };
}
