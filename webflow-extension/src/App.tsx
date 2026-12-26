import React, { useState, useEffect, useRef, useCallback } from "react";
import { ICONSEARCH_ORIGIN, getIconSvgUrl, isAllowedHost, isSafeHex, styleSvg, sanitizeSvg } from "./svg";
import { subscribeToSelection, insertIconToCanvas, SelectionState } from "./webflow-api";

const SEARCH_ENDPOINT = `${ICONSEARCH_ORIGIN}/api/extension/icon-search`;
const DEVICE_START_ENDPOINT = `${ICONSEARCH_ORIGIN}/api/device/start`;
const DEVICE_STATUS_ENDPOINT = `${ICONSEARCH_ORIGIN}/api/device/status`;
const AUTHORIZATION_ENDPOINT = `${ICONSEARCH_ORIGIN}/connect`;
const SEARCH_LIMIT = 24;
const DEVICE_CODE_PATTERN = /^wfd_[A-Za-z0-9_-]{43}$/;
const USER_CODE_PATTERN = /^wfu_[A-Za-z0-9_-]{22}$/;
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,256}$/;

export function isAllowedAuthUrl(uri: string | null): boolean {
  if (!uri || typeof uri !== "string") return false;
  try {
    const parsed = new URL(uri.trim());
    const entries = Array.from(parsed.searchParams.entries());
    const code = parsed.searchParams.get("userCode") || "";
    return (
      parsed.origin === ICONSEARCH_ORIGIN &&
      parsed.pathname === "/connect" &&
      parsed.hash === "" &&
      parsed.username === "" &&
      parsed.password === "" &&
      entries.length === 2 &&
      parsed.searchParams.getAll("product").length === 1 &&
      parsed.searchParams.get("product") === "webflow" &&
      parsed.searchParams.getAll("userCode").length === 1 &&
      USER_CODE_PATTERN.test(code)
    );
  } catch {
    return false;
  }
}

function createAuthorizationUrl(userCode: string): string {
  const url = new URL(AUTHORIZATION_ENDPOINT);
  url.searchParams.set("product", "webflow");
  url.searchParams.set("userCode", userCode);
  return url.toString();
}

function IconPreview({ url }: { url: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!holder.current || visible) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "48px" });
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, [visible]);

  return <div ref={holder} className="icon-card-preview">
    {visible && <img src={url} decoding="async" alt="" className="icon-img" />}
  </div>;
}

type IconSearchIcon = {
  id: string;
  name: string;
  displayName: string;
  library: string;
  libraryName: string;
  license: string;
  svgUrl: string;
};

type SearchFilters = { query: string; library: string; style: string; legalOnly: boolean };
type SourceSet = { id: string; name: string };

const LIBRARIES = [
  ["lucide", "Lucide Icons"],
  ["heroicons", "Heroicons"],
  ["tabler", "Tabler Icons"],
  ["ph", "Phosphor Icons"],
  ["ri", "Remix Icon"],
  ["feather", "Feather Icons"],
  ["bi", "Bootstrap Icons"],
  ["ant-design", "Ant Design Icons"],
  ["radix-icons", "Radix Icons"],
  ["octicons", "Octicons (GitHub)"],
  ["mdi", "Material Design Icons"],
  ["ionicons", "Ionicons"],
  ["iconoir", "Iconoir"],
  ["devicon", "Devicons"],
  ["circum", "Circum Icons"],
  ["el", "Elusive Icons"],
  ["teenyicons", "Teenyicons"],
  ["untitled-ui-icons", "Untitled UI Icons"],
].map(([id, name]) => ({ id, name }));

const STYLES = [
  ["all", "All styles"],
  ["stroke", "Outline"],
  ["solid", "Solid"],
  ["duotone", "Duotone"],
  ["twotone", "Two-tone"],
  ["sharp", "Sharp"],
] as const;

const SWATCHES = [
  ["#111827", "swatch-ink"],
  ["#FFFFFF", "swatch-white"],
  ["#2563EB", "swatch-blue"],
  ["#059669", "swatch-green"],
  ["#DC2626", "swatch-red"],
  ["#F4B400", "swatch-yellow"],
] as const;

export function App() {
  const [token, setToken] = useState<string | null>(null);
  const [query, setQuery] = useState("arrow");
  const [library, setLibrary] = useState("all");
  const [style, setStyle] = useState("all");
  const [legalOnly, setLegalOnly] = useState(true);
  const [size, setSize] = useState(64);
  const [color, setColor] = useState("#111827");
  const [view, setView] = useState<"browse" | "recent">("browse");

  const [icons, setIcons] = useState<IconSearchIcon[]>([]);
  const [recentIcons, setRecentIcons] = useState<IconSearchIcon[]>([]);
  const [selectedIcon, setSelectedIcon] = useState<IconSearchIcon | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sourceSets, setSourceSets] = useState<SourceSet[]>(LIBRARIES);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreFailed, setLoadMoreFailed] = useState(false);

  const [verificationUri, setVerificationUri] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pairingMessage, setPairingMessage] = useState("Waiting for browser approval…");
  const [startingAuth, setStartingAuth] = useState(false);

  const [selection, setSelection] = useState<SelectionState>({
    hasSelection: false,
    canInsert: false,
    reason: "Checking Webflow selection..."
  });
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [inserting, setInserting] = useState(false);
  const [showCustomization, setShowCustomization] = useState(false);

  const pollTimerRef = useRef<number | null>(null);
  const authControllerRef = useRef<AbortController | null>(null);
  const searchControllerRef = useRef<AbortController | null>(null);
  const activeSearchRef = useRef<SearchFilters | null>(null);
  const hasMore = page > 0 && page < totalPages;

  // Subscribe to Webflow Designer selection events
  useEffect(() => {
    if (typeof webflow !== "undefined" && typeof webflow.setExtensionSize === "function") {
      void webflow.setExtensionSize({ width: 600, height: 520 }).catch(() => {
        // The app can still be used when Designer keeps the existing panel size.
      });
    }
    const unsubscribe = subscribeToSelection((state) => {
      setSelection(state);
    });
    return () => unsubscribe();
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      authControllerRef.current?.abort();
      searchControllerRef.current?.abort();
    };
  }, []);

  // Search requests only run after an explicit Search action.
  const fetchIcons = useCallback(async (isNewSearch = true) => {
    if (!token || (!isNewSearch && (!hasMore || searchControllerRef.current))) return;
    const filters = isNewSearch ? { query: query.trim(), library, style, legalOnly } : activeSearchRef.current;
    if (!filters) return;
    setLoadMoreFailed(false);

    if (isNewSearch) {
      activeSearchRef.current = filters;
      setPage(0);
      setTotalPages(0);
      setTotal(0);
      setIcons([]);
      setSelectedIcon(null);
      setStatusMessage("");
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    searchControllerRef.current?.abort();
    const controller = new AbortController();
    searchControllerRef.current = controller;

    const currentPage = isNewSearch ? 1 : page + 1;
    const url = new URL(SEARCH_ENDPOINT);
    if (filters.query) url.searchParams.set("q", filters.query);
    if (filters.library !== "all") url.searchParams.set("sourceSet", filters.library);
    url.searchParams.set("style", filters.style);
    url.searchParams.set("legalOnly", filters.legalOnly ? "1" : "0");
    url.searchParams.set("page", String(currentPage));
    url.searchParams.set("limit", String(SEARCH_LIMIT));
    url.searchParams.set("sort", filters.query ? "relevance" : "popular");

    try {
      const headers: Record<string, string> = {
        accept: "application/json",
        "x-iconsearch-product": "webflow",
        authorization: `Bearer ${token}`
      };

      const res = await fetch(url.toString(), {
        headers,
        redirect: "error",
        signal: controller.signal
      });
      if (controller.signal.aborted) return;

      if (res.status === 401) {
        setToken(null);
        setStatusMessage("Your IconSearch session expired. Sign in again to continue.");
        return;
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { icons?: unknown[]; total?: number; totalPages?: number; facets?: { sourceSets?: SourceSet[] } };
      if (controller.signal.aborted) return;
      const rawList = Array.isArray(data.icons) ? data.icons : [];

      const parsedIcons: IconSearchIcon[] = [];
      for (const item of rawList) {
        if (!item || typeof item !== "object") continue;
        const record = item as Record<string, unknown>;
        const name = String(record.name || "").trim();
        const lib = String(record.library || "").trim();
        const svgUrl = getIconSvgUrl(lib, name, record.svgUrl);
        if (!name || !lib || !svgUrl) continue;
        parsedIcons.push({
          id: String(record.id || `${lib}-${name}`),
          name,
          displayName: String(record.displayName || name),
          library: lib,
          libraryName: String(record.libraryName || lib),
          license: String(record.license || "Open License"),
          svgUrl
        });
      }

      setIcons((prev) => {
        const seen = new Set(isNewSearch ? [] : prev.map((icon) => icon.id));
        const added = parsedIcons.filter((icon) => !seen.has(icon.id) && seen.add(icon.id));
        return isNewSearch ? added : [...prev, ...added];
      });
      if (isNewSearch) setSelectedIcon(parsedIcons[0] ?? null);
      if (data.facets?.sourceSets?.length) setSourceSets(data.facets.sourceSets);
      const totalMatches = data.total ?? parsedIcons.length;
      setTotal(totalMatches);
      setTotalPages(data.totalPages ?? Math.ceil(totalMatches / SEARCH_LIMIT));
      setPage(currentPage);
      setStatusMessage("");
    } catch (err) {
      if (controller.signal.aborted) return;
      if (isNewSearch) {
        setIcons([]);
        setTotal(0);
      } else {
        setLoadMoreFailed(true);
      }
      setStatusMessage("Icon search failed. Check your connection and try again.");
    } finally {
      if (!controller.signal.aborted) {
        searchControllerRef.current = null;
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [query, library, style, legalOnly, page, token, hasMore]);

  // Handle Infinite Scroll
  useEffect(() => {
    function handleScroll() {
      if (!token || view !== "browse" || loading || loadingMore || !hasMore || loadMoreFailed) return;
      const scrollPosition = window.innerHeight + window.scrollY;
      const threshold = document.documentElement.offsetHeight - 400;
      if (scrollPosition >= threshold) {
        void fetchIcons(false);
      }
    }
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [view, loading, loadingMore, hasMore, loadMoreFailed, fetchIcons, token]);

  function finishPairing(message: string | null) {
    authControllerRef.current?.abort();
    authControllerRef.current = null;
    if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current);
    pollTimerRef.current = null;
    setVerificationUri(null);
    setStartingAuth(false);
    setAuthError(message);
  }

  async function handleStartAuth() {
    if (authControllerRef.current) return;
    const authController = new AbortController();
    authControllerRef.current = authController;
    setStartingAuth(true);
    setAuthError(null);
    setPairingMessage("Waiting for browser approval…");
    try {
      const res = await fetch(DEVICE_START_ENDPOINT, {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: "webflow", clientName: "Webflow Extension", pairingVersion: 2 }),
        signal: AbortSignal.any([authController.signal, AbortSignal.timeout(15_000)])
      });
      const data = await res.json() as Record<string, unknown>;
      if (authController.signal.aborted) return;
      if (!res.ok) throw new Error(String(data.error || "Could not start pairing."));

      const deviceCode = String(data.deviceCode || "");
      const userCode = String(data.userCode || "");
      const { expiresIn, interval } = data;
      if (!DEVICE_CODE_PATTERN.test(deviceCode) || !USER_CODE_PATTERN.test(userCode) ||
          typeof expiresIn !== "number" || !Number.isSafeInteger(expiresIn) || expiresIn <= 0 || expiresIn > 3600 ||
          typeof interval !== "number" || !Number.isSafeInteger(interval) || interval <= 0 || interval >= expiresIn) {
        throw new Error("The server did not provide a valid pairing link. Please try again later.");
      }
      const deadline = Date.now() + expiresIn * 1000;
      const pollInterval = interval * 1000;
      setVerificationUri(createAuthorizationUrl(userCode));

      const pollDeviceStatus = async () => {
        if (authController.signal.aborted) return;
        const remaining = deadline - Date.now();
        if (remaining <= 0) {
          finishPairing("Pairing expired. Start again to get a new link.");
          return;
        }

        try {
          const statusRes = await fetch(DEVICE_STATUS_ENDPOINT, {
            method: "POST",
            redirect: "error",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ deviceCode }),
            signal: AbortSignal.any([authController.signal, AbortSignal.timeout(Math.min(remaining, 15_000))])
          });
          const statusData = await statusRes.json() as Record<string, unknown>;
          if (authController.signal.aborted) return;
          if (
            statusRes.ok &&
            statusData.status === "authorized" &&
            typeof statusData.token === "string" &&
            SESSION_TOKEN_PATTERN.test(statusData.token) &&
            (statusData.access as { product?: unknown } | undefined)?.product === "webflow"
          ) {
            finishPairing(null);
            setToken(statusData.token);
            setStatusMessage("Connected. Press Search when you are ready to load icons.");
            return;
          }
          if (statusData.status === "expired") {
            finishPairing("Pairing expired. Start again to get a new link.");
            return;
          }
          if (statusData.status === "consumed" || statusData.status === "denied" || statusData.status === "invalid" || statusData.status === "authorized") {
            finishPairing("This pairing link can no longer be used. Start again to get a new link.");
            return;
          }
          if (!statusRes.ok || statusData.status !== "pending") throw new Error("Could not check pairing status.");
          setPairingMessage("Waiting for browser approval…");
        } catch {
          if (authController.signal.aborted) return;
          setPairingMessage("Could not reach the pairing service. Retrying…");
        }

        if (!authController.signal.aborted) {
          pollTimerRef.current = window.setTimeout(() => void pollDeviceStatus(), Math.max(0, Math.min(pollInterval, deadline - Date.now())));
        }
      };

      pollTimerRef.current = window.setTimeout(() => void pollDeviceStatus(), pollInterval);
    } catch (err) {
      if (!authController.signal.aborted) {
        finishPairing(err instanceof TypeError || (err instanceof Error && err.name === "TimeoutError")
          ? "Could not reach IconSearch to start pairing. Check your connection and try again."
          : err instanceof Error ? err.message : "Could not start pairing.");
      }
    } finally {
      if (authControllerRef.current === authController) {
        setStartingAuth(false);
      }
    }
  }

  function handleSignOut() {
    searchControllerRef.current?.abort();
    searchControllerRef.current = null;
    activeSearchRef.current = null;
    finishPairing(null);
    setToken(null);
    setIcons([]);
    setSelectedIcon(null);
    setShowCustomization(false);
    setTotal(0);
    setPage(0);
    setTotalPages(0);
    setLoading(false);
    setLoadingMore(false);
    setLoadMoreFailed(false);
    setStatusMessage("");
  }

  // Handle Icon Insertion into Webflow Canvas
  async function handleInsertIcon(icon: IconSearchIcon) {
    if (inserting) return;
    if (!selection.canInsert) {
      setStatusMessage(selection.reason || "Select a Webflow canvas element first.");
      return;
    }
    setInserting(true);
    setStatusMessage(`Inserting ${icon.displayName}...`);

    try {
      const res = await fetch(icon.svgUrl, { headers: { accept: "image/svg+xml,text/plain" } });
      if (!res.ok) throw new Error("Could not fetch SVG content.");
      if (!isAllowedHost(res.url)) throw new Error("The SVG response came from an unapproved host.");
      const contentLength = Number(res.headers.get("content-length") || "0");
      if (contentLength > 1_000_000) throw new Error("The selected SVG is too large to import safely.");
      const rawMarkup = await res.text();
      if (rawMarkup.length > 1_000_000) throw new Error("The selected SVG is too large to import safely.");
      const sanitized = sanitizeSvg(rawMarkup);
      const styled = styleSvg(sanitized, { color, title: icon.displayName, size });

      await insertIconToCanvas({
        svgMarkup: styled,
        iconName: icon.displayName,
        size
      });

      setStatusMessage(`Inserted ${icon.displayName} successfully!`);
      setRecentIcons((prev) => [icon, ...prev.filter((i) => i.id !== icon.id)].slice(0, 20));
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to insert icon.");
    } finally {
      setInserting(false);
    }
  }

  const displayedIcons = view === "recent" ? recentIcons : icons;

  return (
    <div className="app-container">
      {/* HEADER */}
      <header className="app-header">
        <div className="brand-section">
          <img className="app-logo" src="./iconsearch-logo.png" alt="" aria-hidden="true" />
          <div>
            <h1 className="app-title">IconSearch</h1>
            <p className="app-subtitle">Webflow Designer Extension</p>
          </div>
        </div>
        <div className="header-status">
          {token ? (
            <button type="button" onClick={handleSignOut} className="tab-btn sign-out-button">Sign Out</button>
          ) : (
            <span className={`status-badge ${selection.canInsert ? "is-ready" : "is-warning"}`}>
              {selection.canInsert ? (selection.elementName ? `Target: ${selection.elementName}` : "Ready to Insert") : "No Selection"}
            </span>
          )}
        </div>
      </header>

      {/* CONNECT SCREEN FIRST (If not signed in) */}
      {!token ? (
        <div className="auth-card">
          <img className="app-logo app-logo-large" src="./iconsearch-logo.png" alt="IconSearch" />
          <h2 className="auth-title">Connect IconSearch Account</h2>
          <p className="auth-description">
            Sign in to pair your IconSearch account and search 355,000+ vector icons inside Webflow.
          </p>

          {!verificationUri ? (
            <button
              type="button"
              className="btn-primary"
              disabled={startingAuth}
              onClick={handleStartAuth}
            >
              {startingAuth ? "Requesting pairing code..." : "Sign in with IconSearch"}
            </button>
          ) : (
            <div className="pairing-panel">
              {isAllowedAuthUrl(verificationUri) && (
                <a
                  href={verificationUri!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary auth-link"
                >
                  Open Sign-In Page ↗
                </a>
              )}
              <p className="auth-waiting" role="status">{pairingMessage}</p>
              <button type="button" className="tab-btn" onClick={() => finishPairing("Pairing cancelled.")}>Cancel pairing</button>
            </div>
          )}

          {authError && <p className="auth-error">{authError}</p>}
        </div>
      ) : (
        /* MAIN CATALOG INTERFACE */
        <main className="app-main">
          {/* SEARCH BAR */}
          <form
            className="search-bar"
            onSubmit={(event) => {
              event.preventDefault();
              void fetchIcons(true);
            }}
          >
            <input
              type="text"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 355,000+ vector icons..."
            />
            <button type="submit" className="btn-primary search-button" disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </button>
          </form>

          {/* FILTERS */}
          <div className="filter-grid">
            <select value={library} onChange={(e) => setLibrary(e.target.value)} className="select-control">
              <option value="all">All libraries</option>
              {sourceSets.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
            <select value={style} onChange={(e) => setStyle(e.target.value)} className="select-control">
              {STYLES.map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>

          {/* TABS */}
          <div className="view-tabs">
            <button
              type="button"
              className={`tab-btn ${view === "browse" ? "is-active" : ""}`}
              onClick={() => setView("browse")}
            >
              Browse ({total.toLocaleString()})
            </button>
            <button
              type="button"
              className={`tab-btn ${view === "recent" ? "is-active" : ""}`}
              onClick={() => setView("recent")}
            >
              Recent ({recentIcons.length})
            </button>
          </div>

          {/* STATUS BAR */}
          {statusMessage && <div className="status-banner" role="status" aria-live="polite">{statusMessage}</div>}

          {/* ICON GRID (SCROLLABLE MIDDLE) */}
          {loading ? (
            <div className="loading-indicator">Searching icons...</div>
          ) : (
            <div className="results-grid">
              {displayedIcons.map((icon) => (
                <button
                  key={icon.id}
                  type="button"
                  className={`icon-card ${selectedIcon?.id === icon.id ? "is-selected" : ""}`}
                  onClick={() => setSelectedIcon(icon)}
                  onDoubleClick={() => void handleInsertIcon(icon)}
                  title={`${icon.displayName} | ${icon.libraryName}`}
                >
                  <span
                    className="card-add-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIcon(icon);
                      void handleInsertIcon(icon);
                    }}
                    title="Insert into Webflow canvas"
                  >
                    +
                  </span>
                  <IconPreview url={icon.svgUrl} />
                  <span className="icon-name">{icon.displayName}</span>
                  <span className="icon-lib">{icon.libraryName}</span>
                </button>
              ))}
            </div>
          )}

          {view === "browse" && hasMore && !loading && (
            <div className="loading-indicator">
              <button type="button" className="btn-primary" disabled={loadingMore} onClick={() => void fetchIcons(false)}>
                {loadingMore ? "Loading more icons…" : loadMoreFailed ? "Retry loading icons" : "Load more icons"}
              </button>
            </div>
          )}

          {selectedIcon && (
            <section className="sticky-bottom-dock" aria-label="Selected icon">
              <div className="selected-panel">
                <div className="selected-preview-box">
                  <img src={selectedIcon.svgUrl} alt="" className="selected-preview-img" />
                </div>
                <div className="selected-info">
                  <h2 className="selected-title" title={selectedIcon.displayName}>{selectedIcon.displayName}</h2>
                  <p className="selected-meta">{selectedIcon.libraryName} · {selectedIcon.license}</p>
                </div>
                <div className="selected-actions">
                  <button
                    type="button"
                    className="customize-button"
                    aria-controls="icon-customization"
                    aria-expanded={showCustomization}
                    onClick={() => setShowCustomization(!showCustomization)}
                  >
                    Customize
                  </button>
                  <button
                    type="button"
                    className="btn-primary insert-selected-button"
                    disabled={!selection.canInsert || inserting}
                    title={selection.canInsert ? undefined : selection.reason}
                    onClick={() => void handleInsertIcon(selectedIcon)}
                  >
                    {inserting ? "Inserting…" : "Insert icon"}
                  </button>
                </div>
              </div>

              <div id="icon-customization" className="controls-box" hidden={!showCustomization}>
                <div className="control-row">
                  <label className="control-label">
                    <span>Size ({size}px)</span>
                    <input
                      type="range"
                      min="16"
                      max="512"
                      step="8"
                      value={size}
                      onChange={(e) => setSize(Number(e.target.value))}
                      className="range-input"
                    />
                  </label>
                  <label className="control-label">
                    <span>Color</span>
                    <div className="color-picker-wrap">
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="color-input"
                      />
                      <input
                        type="text"
                        value={color.toUpperCase()}
                        onChange={(e) => isSafeHex(e.target.value) && setColor(e.target.value)}
                        className="hex-input"
                        maxLength={7}
                      />
                    </div>
                  </label>
                </div>

                <div className="swatch-row">
                  {SWATCHES.map(([swatchColor, swatchClass]) => (
                    <button
                      key={swatchColor}
                      type="button"
                      className={`swatch-btn ${swatchClass} ${color.toUpperCase() === swatchColor ? "is-active" : ""}`}
                      onClick={() => setColor(swatchColor)}
                      aria-label={`Select color ${swatchColor}`}
                    />
                  ))}
                </div>

              </div>
            </section>
          )}
        </main>
      )}
    </div>
  );
}
