import crypto from "node:crypto";
export {
  validTimeWindow,
  calcPermitCategory,
  permitDisplayStatus,
} from "./permit-utils";

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function makePermitNumber(date: string) {
  return `NAF-${date.replaceAll("-", "")}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

export function makePassNumber() {
  const d = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `DEP-${d}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}
