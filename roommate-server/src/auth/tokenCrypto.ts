import crypto from "crypto";

export function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function hashesMatch(
  expectedHash: string,
  candidateHash: string,
): boolean {
  const expectedBuf = Buffer.from(expectedHash, "utf8");
  const candidateBuf = Buffer.from(candidateHash, "utf8");
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}
