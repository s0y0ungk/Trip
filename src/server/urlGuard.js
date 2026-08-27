import { promises as dns } from "node:dns";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set(["localhost", "0.0.0.0", "::1"]);

export class UrlValidationError extends Error {}
export class UrlUnreachableError extends Error {}

function isPrivateIPv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function isPrivateIPv6(ip) {
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::") return true;
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // fc00::/7 unique local
  if (lower.startsWith("fe80")) return true; // link-local
  if (lower.startsWith("::ffff:")) return isPrivateIPv4(lower.replace("::ffff:", ""));
  return false;
}

/**
 * Validates a user-supplied URL before the server fetches it, to guard
 * against SSRF: only http/https, no localhost/private/link-local targets
 * (checked both on the literal hostname and on its resolved DNS address,
 * since a public-looking hostname can still resolve to an internal IP).
 */
export async function assertSafeUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new UrlValidationError("URL 형식이 올바르지 않습니다.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new UrlValidationError("http/https 링크만 사용할 수 있습니다.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".local")) {
    throw new UrlValidationError("이 주소는 사용할 수 없습니다.");
  }

  const ipFamily = net.isIP(hostname);
  if (ipFamily === 4 && isPrivateIPv4(hostname)) {
    throw new UrlValidationError("이 주소는 사용할 수 없습니다.");
  }
  if (ipFamily === 6 && isPrivateIPv6(hostname)) {
    throw new UrlValidationError("이 주소는 사용할 수 없습니다.");
  }

  if (!ipFamily) {
    let addresses;
    try {
      addresses = await dns.lookup(hostname, { all: true });
    } catch {
      throw new UrlUnreachableError("이 주소를 찾을 수 없습니다.");
    }
    for (const { address, family } of addresses) {
      if (family === 4 && isPrivateIPv4(address)) {
        throw new UrlValidationError("이 주소는 사용할 수 없습니다.");
      }
      if (family === 6 && isPrivateIPv6(address)) {
        throw new UrlValidationError("이 주소는 사용할 수 없습니다.");
      }
    }
  }

  return parsed;
}
