import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getExperiments } from "@/lib/sheets";
import { getStoreConfig } from "@/lib/config";
import {
  EXP_COOKIE,
  EXP_COOKIE_MAX_AGE,
  formatExperimentCookie,
  getRunningVariants,
  parseExperimentCookie,
  pickWeightedVariant,
} from "@/lib/experiment-logic";

const ATTR_COOKIE = "rk_attr";
const AID_COOKIE = "rk_aid";
const SRC_COOKIE = "rk_src";
const VID_COOKIE = "rk_vid";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

function safeValue(value: string | null, max = 120): string {
  if (!value) return "";
  return value.trim().slice(0, max);
}

function makeAnonId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function setCookie(
  response: NextResponse,
  name: string,
  value: string,
  secure: boolean,
  maxAge = THIRTY_DAYS,
) {
  response.cookies.set(name, value, {
    path: "/",
    maxAge,
    sameSite: "lax",
    secure,
    httpOnly: false,
  });
}

async function resolveExperimentCookie(request: NextRequest): Promise<string | null | "clear"> {
  try {
    const [config, experiments] = await Promise.all([getStoreConfig(), getExperiments()]);
    const running = getRunningVariants(experiments, config.activeExperiment);

    if (running.length === 0) {
      // No running experiment: clear stale cookie if present, otherwise control.
      return request.cookies.get(EXP_COOKIE)?.value ? "clear" : null;
    }

    const existing = parseExperimentCookie(request.cookies.get(EXP_COOKIE)?.value);
    if (existing) {
      const stillRunning = running.some(
        (row) =>
          row.experiment_id.trim() === existing.experimentId &&
          row.variant_id.trim() === existing.variantId,
      );
      if (stillRunning) return null; // valid cookie, keep
    }

    const picked = pickWeightedVariant(running);
    if (!picked) return "clear";
    return formatExperimentCookie(picked.experiment_id.trim(), picked.variant_id.trim());
  } catch {
    // Any failure => control (no cookie). Do not clear an existing valid-looking cookie on transient failure.
    return null;
  }
}

export async function proxy(request: NextRequest) {
  try {
    const response = NextResponse.next();
    const secure = process.env.NODE_ENV === "production";

    const existingAid = request.cookies.get(AID_COOKIE)?.value;
    if (!existingAid) {
      setCookie(response, AID_COOKIE, makeAnonId(), secure);
    }

    const src = safeValue(request.nextUrl.searchParams.get("src"));
    const v = safeValue(request.nextUrl.searchParams.get("v"));
    const hasAttr = Boolean(request.cookies.get(ATTR_COOKIE)?.value);

    if (!hasAttr && (src || v)) {
      setCookie(response, ATTR_COOKIE, JSON.stringify({ src, v }), secure);
    }

    // Preserve compatibility with existing order attribution cookie reads.
    if (src && !request.cookies.get(SRC_COOKIE)?.value) {
      setCookie(response, SRC_COOKIE, src, secure);
    }
    // Store video_id if provided as `vid` (some links may use it); do not confuse with variant `v`.
    const vid = safeValue(request.nextUrl.searchParams.get("vid"));
    if (vid && !request.cookies.get(VID_COOKIE)?.value) {
      setCookie(response, VID_COOKIE, vid, secure);
    }

    // A/B experiment assignment only where variant content/price is used.
    const pathname = request.nextUrl.pathname;
    const needsExperiment = pathname === "/" || pathname === "/checkout";
    if (needsExperiment) {
      const exp = await resolveExperimentCookie(request);
      if (exp === "clear") {
        response.cookies.set(EXP_COOKIE, "", {
          path: "/",
          maxAge: 0,
          sameSite: "lax",
          secure,
          httpOnly: false,
        });
      } else if (exp) {
        setCookie(response, EXP_COOKIE, exp, secure, EXP_COOKIE_MAX_AGE);
      }
    }

    return response;
  } catch {
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|mp4|webm|mov|m4v|mp3|wav|ogg|pdf|txt|xml|woff2?|ttf|otf|map)$).*)",
  ],
};
