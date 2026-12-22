import { createHash } from "crypto";

/** Empreinte d'une adresse IP pour limiter les abus sans stocker l'adresse en clair (RGPD). */
export function hashIp(ip: string | null): string | null {
  return ip ? createHash("sha256").update(`${process.env.JWT_SECRET}:${ip}`).digest("hex") : null;
}
