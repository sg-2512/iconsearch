import type { AccountAccess, IconSearchIcon, LibraryOption, SearchResult } from "./types";
import { FALLBACK_LIBRARY_OPTIONS } from "./libraries";

// The bare domain redirects without CORS headers, which blocks Canva's iframe.
export const API_BASE = "https://www.iconsearch.info";

function resolveIconUrl(url: string): string {
  if (url.startsWith("/")) return `${API_BASE}${url}`;
  return url.replace(/^https:\/\/iconsearch\.info(?=\/|$)/i, API_BASE);
}

export async function searchIcons({
  query,
  library,
  legalOnly,
  page,
  signal,
  accessToken,
}: {
  query: string;
  library: string;
  legalOnly: boolean;
  page?: number;
  signal?: AbortSignal;
  accessToken?: string;
}): Promise<SearchResult> {
  const url = new URL(`${API_BASE}${accessToken ? "/api/extension/icon-search" : "/api/icon-search"}`);
  const cleanQuery = query.trim();
  if (cleanQuery) url.searchParams.set("q", cleanQuery);
  url.searchParams.set("limit", "36");
  url.searchParams.set("page", String(Math.max(1, Math.floor(page || 1))));
  url.searchParams.set("sort", cleanQuery ? "relevance" : "popular");
  url.searchParams.set("legalOnly", legalOnly ? "1" : "0");
  applyLibraryParams(url, library);

  let response = await fetch(url.toString(), {
    headers: {
      accept: "application/json",
      ...(accessToken
        ? {
            authorization: `Bearer ${accessToken}`,
            "x-iconsearch-product": "canva",
          }
        : {}),
    },
    signal,
  });

  // Fallback to unauthenticated public search if token is invalid or expired
  if (response.status === 401 && accessToken) {
    const fallbackUrl = new URL(`${API_BASE}/api/icon-search`);
    if (cleanQuery) fallbackUrl.searchParams.set("q", cleanQuery);
    fallbackUrl.searchParams.set("limit", "36");
    fallbackUrl.searchParams.set("page", String(Math.max(1, Math.floor(page || 1))));
    fallbackUrl.searchParams.set("sort", cleanQuery ? "relevance" : "popular");
    fallbackUrl.searchParams.set("legalOnly", legalOnly ? "1" : "0");
    applyLibraryParams(fallbackUrl, library);

    response = await fetch(fallbackUrl.toString(), {
      headers: { accept: "application/json" },
      signal,
    });
  }

  const payload = await readJsonObject(response);
  if (!response.ok) throw new Error(stringFrom(payload.error) || `IconSearch returned ${response.status}.`);

  const icons = Array.isArray(payload.icons)
    ? payload.icons.map(normalizeIcon).filter((icon): icon is IconSearchIcon => Boolean(icon))
    : [];

  const facets = asRecord(payload.facets);
  const rawLibOptions = facets.libraryOptions || facets.sourceSets;
  const apiLibraryOptions = normalizeLibraryOptions(rawLibOptions);
  const libraryOptions = apiLibraryOptions.length
    ? apiLibraryOptions
    : FALLBACK_LIBRARY_OPTIONS;

  return {
    icons,
    total: numberFrom(payload.total, icons.length),
    libraryOptions,
  };
}

export async function fetchAccountAccess(accessToken: string): Promise<AccountAccess> {
  const response = await fetch(`${API_BASE}/api/entitlements/me`, {
    headers: {
      accept: "application/json",
      authorization: `Bearer ${accessToken}`,
      "x-iconsearch-product": "canva",
    },
  });
  const payload = await readJsonObject(response);
  if (!response.ok) throw new Error(stringFrom(payload.error) || `IconSearch returned ${response.status}.`);

  const access = asRecord(payload.access);
  return {
    email: stringFrom(access.email),
    product: stringFrom(access.product),
    tier: stringFrom(access.tier),
    status: stringFrom(access.status),
    founderNumber: optionalNumberFrom(access.founderNumber),
    expiresAt: stringFrom(access.expiresAt) || undefined,
  };
}

export async function fetchSvgMarkup(icon: IconSearchIcon): Promise<string> {
  let lastError = "";
  for (const url of icon.previewUrls.length ? icon.previewUrls : [icon.svgUrl]) {
    try {
      const response = await fetch(url, { headers: { accept: "image/svg+xml,text/plain,*/*" } });
      if (!response.ok) {
        lastError = `SVG request returned ${response.status}`;
        continue;
      }
      const text = await response.text();
      if (text.includes("<svg")) return sanitizeSvgForCanva(text.trim());
      lastError = "Response was not SVG markup";
    } catch (error) {
      lastError = error instanceof Error ? error.message : "SVG request failed";
    }
  }
  throw new Error(`Could not fetch SVG for ${icon.name}. ${lastError}`);
}

export function applyLibraryParams(url: URL, value: string) {
  if (value === "all") return;
  const aliases: Record<string, string> = {
    "iconify-ant-design": "ant-design-icons",
    "iconify-ion": "ionicons",
    "iconify-octicon": "octicons",
    "iconify-akar-icons": "akar-icons",
    "akar": "akar-icons",
  };
  url.searchParams.set("lib", aliases[value] || value);
}

export function normalizeLibraryOptions(value: unknown): LibraryOption[] {
  if (!Array.isArray(value)) return [];

  const unique = new Map<string, LibraryOption>();
  value.forEach((entry) => {
    const item = asRecord(entry);
    let id = stringFrom(item.id);
    let name = stringFrom(item.name);
    if (id === "iconify-akar-icons" || id === "akar") {
      id = "akar-icons";
      name = "Akar Icons";
    }
    if (id && name && !unique.has(id)) unique.set(id, { id, name });
  });
  return [...unique.values()].sort((left, right) => left.name.localeCompare(right.name));
}

export function normalizeIcon(value: unknown): IconSearchIcon | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as Record<string, unknown>;
  const name = stringFrom(item.name);
  let library = stringFrom(item.library);
  let libraryName = stringFrom(item.libraryName);
  let id = stringFrom(item.id);
  const rawSvgUrl = stringFrom(item.svgUrl);
  if (!name || !library || !rawSvgUrl) return undefined;

  // Normalize Akar library identifiers and names deterministically across auth states
  if (library === "iconify-akar-icons" || library === "akar" || library === "akar-icons") {
    library = "akar-icons";
    libraryName = "Akar Icons";
    if (id.startsWith("iconify-akar-icons-")) {
      id = "akar-icons-" + id.slice("iconify-akar-icons-".length);
    } else if (id.startsWith("akar-") && !id.startsWith("akar-icons-")) {
      id = "akar-icons-" + id.slice("akar-".length);
    }
  }

  let absoluteSvgUrl = resolveIconUrl(rawSvgUrl);
  if (library === "akar-icons") {
    absoluteSvgUrl = absoluteSvgUrl.replace("/api/svg/iconify-akar-icons/", "/api/svg/akar-icons/");
    absoluteSvgUrl = absoluteSvgUrl.replace("/api/svg/akar/", "/api/svg/akar-icons/");
  }

  const rawPreviewList = Array.isArray(item.previewUrls) && item.previewUrls.length ? item.previewUrls : [absoluteSvgUrl];
  const previewUrls: string[] = [];

  rawPreviewList.forEach((url) => {
    if (typeof url !== "string") return;
    let u = resolveIconUrl(url);
    if (library === "akar-icons") {
      u = u.replace("/api/svg/iconify-akar-icons/", "/api/svg/akar-icons/");
      u = u.replace("/api/svg/akar/", "/api/svg/akar-icons/");
    }
    if (/^https?:\/\//.test(u) && !previewUrls.includes(u)) {
      previewUrls.push(u);
    }
  });

  if (library === "akar-icons") {
    const canonicalAkarSvg = `${API_BASE}/api/svg/akar-icons/${encodeURIComponent(name)}`;
    const iconifyAkarSvg = `https://api.iconify.design/akar-icons/${encodeURIComponent(name)}.svg`;
    if (!previewUrls.includes(canonicalAkarSvg)) {
      previewUrls.unshift(canonicalAkarSvg);
    }
    if (!previewUrls.includes(iconifyAkarSvg)) {
      previewUrls.push(iconifyAkarSvg);
    }
  }

  return {
    id: id || `${library}-${name}`,
    name,
    displayName: formatIconTitle(stringFrom(item.displayName) || name),
    library,
    libraryName: libraryName || formatIconTitle(library),
    license: stringFrom(item.license) || undefined,
    legalSafe: item.legalSafe === true,
    svgUrl: previewUrls[0] || absoluteSvgUrl,
    previewUrls,
    tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === "string") : [],
  };
}

export function sanitizeSvgForCanva(svg: string): string {
  let next = svg
    .replace(/^\uFEFF/, "")
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!doctype[\s\S]*?>/gi, "")
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi, "")
    .replace(/<a\b[^>]*>/gi, "")
    .replace(/<\/a\s*>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, "")
    .replace(/\s(on[a-z]+)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(?:href|xlink:href)\s*=\s*(["'])\s*javascript:[\s\S]*?\1/gi, "")
    .replace(/\s(vector-effect|tabindex|requiredExtensions|requiredFeatures|systemLanguage|transform-origin)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/currentColor/gi, "#000000")
    .trim();

  // Strip any remaining preamble characters before the first <svg tag
  const svgStartIndex = next.search(/<svg\b/i);
  if (svgStartIndex > 0) {
    next = next.slice(svgStartIndex);
  }

  // Process and ensure attributes specifically on the root <svg> opening tag
  next = next.replace(/<svg\b[^>]*>/i, (rootTag) => {
    let tag = rootTag.replace(/\s(width|height)\s*=\s*(["'])\s*(?:1em|100%|1rem|auto)\s*\2/gi, ' $1="24"');

    const hasViewBox = /\sviewBox\s*=/i.test(tag);
    if (!hasViewBox) {
      const wMatch = tag.match(/\swidth\s*=\s*["']?(\d+(?:\.\d+)?)/i);
      const hMatch = tag.match(/\sheight\s*=\s*["']?(\d+(?:\.\d+)?)/i);
      const w = wMatch ? wMatch[1] : "24";
      const h = hMatch ? hMatch[1] : "24";
      tag = tag.replace(/^<svg\b/i, `<svg viewBox="0 0 ${w} ${h}"`);
    }

    if (!/\swidth\s*=/i.test(tag)) {
      tag = tag.replace(/^<svg\b/i, '<svg width="24"');
    }
    if (!/\sheight\s*=/i.test(tag)) {
      tag = tag.replace(/^<svg\b/i, '<svg height="24"');
    }

    if (!/\sxmlns\s*=/i.test(tag)) {
      tag = tag.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    return tag;
  });

  return next;
}

export function svgToDataUrl(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  const b64 =
    typeof window !== "undefined" && typeof window.btoa === "function"
      ? window.btoa(binary)
      : globalThis.btoa(binary);
  return `data:image/svg+xml;base64,${b64}`;
}

async function readJsonObject(response: Response): Promise<Record<string, unknown>> {
  const value = (await response.json().catch(() => ({}))) as unknown;
  return asRecord(value);
}

const properIconWords = new Map(
  ["AI", "API", "CSS", "HTML", "JSON", "PDF", "SVG", "UI", "URL", "USB", "UX", "Wi-Fi", "iOS", "Android", "GitHub", "YouTube", "WhatsApp", "LinkedIn"]
    .map((word) => [word.toLowerCase().replace("-", ""), word]),
);

function formatIconTitle(value: string): string {
  const words = value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\b(?:git[-_ ]hub|you[-_ ]tube|whats[-_ ]app|linked[-_ ]in|wi[-_ ]fi|i[-_ ]os)\b/gi, (word) => word.replace(/[-_ ]/g, ""))
    .split(/[-_\s]+/)
    .filter(Boolean);

  return words
    .map((part, index) => {
      const lower = part.toLowerCase();
      return properIconWords.get(lower) ??
        (index === 0 ? `${lower.charAt(0).toUpperCase()}${lower.slice(1)}` : lower);
    })
    .join(" ");
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function stringFrom(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function numberFrom(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function optionalNumberFrom(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
