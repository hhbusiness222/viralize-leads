import { createHash, createHmac, timingSafeEqual } from "crypto";

const ALL = "__all__";

function key() {
  const base = process.env.SESSION_SECRET || process.env.TEAM_PASSWORD || "";
  return createHash("sha256").update("vz-cal:" + base).digest("hex");
}

/** Secret feed token for one rep (or the whole team). */
export function feedToken(rep: string | null) {
  const n = Buffer.from(rep || ALL, "utf8").toString("base64url");
  const sig = createHmac("sha256", key()).update(n).digest("base64url").slice(0, 22);
  return `${n}.${sig}`;
}

/** Returns rep name, "" for whole team, or null if the token is bad. */
export function readFeedToken(token: string): string | null {
  const t = token.replace(/\.ics$/, "");
  const [n, sig] = t.split(".");
  if (!n || !sig) return null;
  const want = createHmac("sha256", key()).update(n).digest("base64url").slice(0, 22);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  const name = Buffer.from(n, "base64url").toString("utf8");
  return name === ALL ? "" : name;
}
