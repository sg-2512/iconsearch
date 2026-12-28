import { isSafeHex, normalizeHttpsUrl, sanitizeSvg, styleSvg } from "./svg";

const API_BASE = "https://www.iconsearch.info";
const PRODUCT = "google-slides";
const SEARCH_ENDPOINT = `${API_BASE}/api/extension/icon-search`;
const DEFAULT_QUERY = "arrow";
const SEARCH_LIMIT = 36;

const LIBRARIES = [
  ["all", "All libraries"],
  ["lucide-icons", "Lucide"],
  ["heroicons", "Heroicons"],
  ["tabler-icons", "Tabler"],
  ["phosphor-icons", "Phosphor"],
  ["remix-icon", "Remix"],
  ["bootstrap-icons", "Bootstrap"],
  ["iconoir", "Iconoir"],
  ["iconify", "Iconify collections"],
] as const;

const STYLES = [
  ["all", "All styles"],
  ["stroke", "Outline"],
  ["solid", "Solid"],
  ["duotone", "Duotone"],
  ["twotone", "Two-tone"],
  ["sharp", "Sharp"],
] as const;

type InsertPosition = "center" | "top-left" | "top-right" | "content";

type IconSearchIcon = {
  id: string;
  name: string;
  displayName: string;
  library: string;
  libraryName: string;
  license: string;
  svgUrl: string;
  previewUrls: string[];
};

type SearchPayload = { icons?: unknown; total?: unknown };

type InsertPayload = {
  base64: string;
  color: string;
  library: string;
  name: string;
  position: InsertPosition;
  size: number;
};

type InsertResult = {
  name?: string;
  position?: string;
  size?: number;
};

type AppsScriptError = { message?: string } | string;

type AppsScriptRunner = {
  withSuccessHandler(handler: (result: InsertResult) => void): AppsScriptRunner;
  withFailureHandler(handler: (error: AppsScriptError) => void): AppsScriptRunner;
  insertIcon(payload: InsertPayload): void;
  getSessionToken(): void;
  saveSessionToken(token: string): void;
  clearSessionToken(): void;
};

declare global {
  interface Window {
    google?: { script?: { run?: AppsScriptRunner } };
  }
}

const state = {
  addonReady: Boolean(window.google?.script?.run),
  sessionToken: "",
  connecting: false,
  icons: [] as IconSearchIcon[],
  selectedId: "",
  query: DEFAULT_QUERY,
  library: "all",
  style: "all",
  legalOnly: true,
  size: 72,
  color: "#2563EB",
  position: "center" as InsertPosition,
  total: 0,
  loading: false,
  inserting: false,
  searchTimer: 0,
  searchController: null as AbortController | null,
  previewObserver: null as IntersectionObserver | null,
  svgCache: new Map<string, string>(),
};

const elements = {
  authScreen: requiredElement<HTMLElement>("authScreen"),
  appMain: requiredElement<HTMLElement>("appMain"),
  connectButton: requiredElement<HTMLButtonElement>("connectButton"),
  approvalLink: requiredElement<HTMLAnchorElement>("approvalLink"),
  authStatus: requiredElement<HTMLElement>("authStatus"),
  disconnectButton: requiredElement<HTMLButtonElement>("disconnectButton"),
  runtimeBadge: requiredElement<HTMLSpanElement>("runtimeBadge"),
  searchInput: requiredElement<HTMLInputElement>("searchInput"),
  librarySelect: requiredElement<HTMLSelectElement>("librarySelect"),
  styleSelect: requiredElement<HTMLSelectElement>("styleSelect"),
  legalOnlyInput: requiredElement<HTMLInputElement>("legalOnlyInput"),
  selectedPreview: requiredElement<HTMLImageElement>("selectedPreview"),
  selectedName: requiredElement<HTMLElement>("selectedName"),
  selectedDetails: requiredElement<HTMLSpanElement>("selectedDetails"),
  sizeInput: requiredElement<HTMLInputElement>("sizeInput"),
  sizeValue: requiredElement<HTMLOutputElement>("sizeValue"),
  colorInput: requiredElement<HTMLInputElement>("colorInput"),
  colorTextInput: requiredElement<HTMLInputElement>("colorTextInput"),
  positionSelect: requiredElement<HTMLSelectElement>("positionSelect"),
  insertButton: requiredElement<HTMLButtonElement>("insertButton"),
  resultCount: requiredElement<HTMLSpanElement>("resultCount"),
  loadingLine: requiredElement<HTMLElement>("loadingLine"),
  resultsGrid: requiredElement<HTMLElement>("resultsGrid"),
  statusBar: requiredElement<HTMLElement>("statusBar"),
};

void boot();

async function boot(): Promise<void> {
  hydrateControls();
  bindEvents();
  elements.runtimeBadge.textContent = state.addonReady ? "Account required" : "Slides only";
  elements.runtimeBadge.classList.toggle("is-live", false);
  if (!state.addonReady) {
    showAuth("Open IconSearch from Extensions inside Google Slides to connect your account.");
    elements.connectButton.disabled = true;
    return;
  }

  elements.authStatus.textContent = "Checking your IconSearch account…";
  try {
    state.sessionToken = await loadSessionToken();
  } catch {
    showAuth("Could not read the saved connection. Reconnect your IconSearch account.", true);
    return;
  }

  if (!state.sessionToken) {
    showAuth("A free IconSearch account is required to search and insert icons.");
    return;
  }

  showApp();
  await searchIcons();
}

function showAuth(message: string, isError = false): void {
  elements.authScreen.hidden = false;
  elements.appMain.hidden = true;
  elements.statusBar.hidden = true;
  elements.disconnectButton.hidden = true;
  elements.approvalLink.hidden = true;
  elements.approvalLink.removeAttribute("href");
  elements.authStatus.textContent = message;
  elements.authStatus.classList.toggle("is-error", isError);
  elements.connectButton.disabled = !state.addonReady || state.connecting;
  elements.connectButton.textContent = state.connecting ? "Connecting…" : "Sign in to IconSearch";
}

function showApp(): void {
  elements.authScreen.hidden = true;
  elements.appMain.hidden = false;
  elements.statusBar.hidden = false;
  elements.disconnectButton.hidden = false;
  elements.runtimeBadge.textContent = "Connected";
  elements.runtimeBadge.classList.add("is-live");
  renderLoading();
  setStatus("Connected to IconSearch. Search and choose an icon to insert.", "success");
}

async function connectAccount(): Promise<void> {
  if (!state.addonReady || state.connecting) return;
  state.connecting = true;
  elements.connectButton.disabled = true;
  elements.connectButton.textContent = "Starting sign-in…";
  elements.approvalLink.hidden = true;
  elements.authStatus.classList.remove("is-error");
  elements.authStatus.textContent = "Preparing a secure one-time connection…";

  try {
    const start = await postDevice("start", { product: PRODUCT, clientName: "Google Slides" });
    if (!start.response.ok) throw new Error(deviceError(start.payload, "Could not start sign-in."));
    const body = asRecord(start.payload);
    const deviceCode = stringFrom(body.deviceCode);
    const userCode = stringFrom(body.userCode);
    const expiresIn = numberFrom(body.expiresIn, 0);
    const interval = Math.max(1, numberFrom(body.interval, 3));
    if (!/^[A-Za-z0-9_-]{43}$/.test(deviceCode) || !/^icu_[A-Za-z0-9_-]{22}$/.test(userCode) || expiresIn <= 0) {
      throw new Error("IconSearch returned an invalid sign-in request. Please try again.");
    }

    const approvalUrl = new URL("/connect", API_BASE);
    approvalUrl.searchParams.set("product", PRODUCT);
    approvalUrl.searchParams.set("userCode", userCode);
    elements.approvalLink.href = approvalUrl.toString();
    elements.approvalLink.hidden = false;
    elements.authStatus.textContent = "Open the approval link, sign in to IconSearch, and approve Google Slides. Then return here.";

    const deadline = Date.now() + expiresIn * 1000;
    while (Date.now() < deadline) {
      await wait(interval * 1000);
      const result = await postDevice("status", { deviceCode });
      if (result.response.status === 410) throw new Error("This sign-in request expired. Start again to get a new one.");
      if (!result.response.ok) throw new Error(deviceError(result.payload, "Could not check sign-in status."));
      const statusBody = asRecord(result.payload);
      if (statusBody.status === "pending") continue;
      const access = asRecord(statusBody.access);
      const token = stringFrom(statusBody.token);
      if (statusBody.status !== "authorized" || access.product !== PRODUCT || !token) {
        throw new Error("IconSearch could not confirm this account connection. Please try again.");
      }

      await saveSessionToken(token);
      state.sessionToken = token;
      state.connecting = false;
      elements.approvalLink.hidden = true;
      showApp();
      await searchIcons();
      return;
    }
    throw new Error("The sign-in request expired. Start again to get a new one.");
  } catch (error) {
    showAuth(authErrorMessage(error), true);
  } finally {
    state.connecting = false;
    if (elements.authScreen.hidden === false) {
      elements.connectButton.disabled = !state.addonReady;
      elements.connectButton.textContent = "Sign in to IconSearch";
    }
  }
}

async function disconnectAccount(): Promise<void> {
  const token = state.sessionToken;
  state.sessionToken = "";
  state.searchController?.abort();
  try {
    await fetch(`${API_BASE}/api/device/revoke`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "x-iconsearch-product": PRODUCT },
    });
  } catch {
    // Clearing local access still signs this Slides user out if revocation is offline.
  }
  await clearStoredSession();
  showAuth("You’re signed out of IconSearch in Google Slides.");
}

async function postDevice(action: "start" | "status", body: Record<string, unknown>): Promise<{ response: Response; payload: unknown }> {
  const response = await fetch(`${API_BASE}/api/device/${action}`, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  return { response, payload };
}

function deviceError(payload: unknown, fallback: string): string {
  const message = stringFrom(asRecord(payload).error);
  return message || fallback;
}

function authErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) return error.trim();
  if (error && typeof error === "object") {
    const details = error as Record<string, unknown>;
    const message = stringFrom(details.message) || stringFrom(details.details) || stringFrom(details.error);
    if (message) {
      if (/PERMISSION_DENIED/i.test(message)) {
        return "Google denied the add-on storage request. If you have multiple Google accounts signed in, reopen this Slides file in an Incognito window signed in only to the account that owns this test add-on, then try again.";
      }
      return message;
    }
  }
  return "Sign-in could not finish. Check the Google authorization prompt, then reopen IconSearch.";
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function loadSessionToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    const runner = window.google?.script?.run;
    if (!runner) return resolve("");
    runner
      .withSuccessHandler((token) => resolve(stringFrom(token)))
      .withFailureHandler(reject)
      .getSessionToken();
  });
}

function saveSessionToken(token: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const runner = window.google?.script?.run;
    if (!runner) return reject(new Error("Open IconSearch inside Google Slides to save your account connection."));
    runner.withSuccessHandler(() => resolve()).withFailureHandler(reject).saveSessionToken(token);
  });
}

function clearStoredSession(): Promise<void> {
  return new Promise((resolve) => {
    const runner = window.google?.script?.run;
    if (!runner) return resolve();
    runner.withSuccessHandler(() => resolve()).withFailureHandler(() => resolve()).clearSessionToken();
  });
}

function hydrateControls(): void {
  elements.searchInput.value = state.query;
  elements.sizeInput.value = String(state.size);
  elements.sizeValue.textContent = `${state.size} pt`;
  elements.colorInput.value = state.color;
  elements.colorTextInput.value = state.color;
  elements.legalOnlyInput.checked = state.legalOnly;
  elements.positionSelect.value = state.position;
  fillSelect(elements.librarySelect, LIBRARIES, state.library);
  fillSelect(elements.styleSelect, STYLES, state.style);
  updateSwatches();
}

function fillSelect(
  select: HTMLSelectElement,
  options: ReadonlyArray<readonly [string, string]>,
  selectedValue: string,
): void {
  const fragment = document.createDocumentFragment();
  for (const [value, label] of options) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === selectedValue;
    fragment.appendChild(option);
  }
  select.replaceChildren(fragment);
}

function bindEvents(): void {
  elements.connectButton.addEventListener("click", () => void connectAccount());
  elements.disconnectButton.addEventListener("click", () => void disconnectAccount());
  elements.searchInput.addEventListener("input", () => {
    state.query = elements.searchInput.value.trim();
    scheduleSearch();
  });
  elements.librarySelect.addEventListener("change", () => {
    state.library = elements.librarySelect.value;
    scheduleSearch();
  });
  elements.styleSelect.addEventListener("change", () => {
    state.style = elements.styleSelect.value;
    scheduleSearch();
  });
  elements.legalOnlyInput.addEventListener("change", () => {
    state.legalOnly = elements.legalOnlyInput.checked;
    scheduleSearch();
  });
  elements.sizeInput.addEventListener("input", () => {
    state.size = clamp(Number(elements.sizeInput.value) || 72, 24, 240);
    elements.sizeValue.textContent = `${state.size} pt`;
  });
  elements.colorInput.addEventListener("input", () => applyColor(elements.colorInput.value));
  elements.colorTextInput.addEventListener("change", () => {
    const color = elements.colorTextInput.value.trim().toUpperCase();
    if (isSafeHex(color)) applyColor(color);
    else elements.colorTextInput.value = state.color;
  });
  elements.positionSelect.addEventListener("change", () => {
    const position = elements.positionSelect.value;
    if (position === "center" || position === "top-left" || position === "top-right" || position === "content") {
      state.position = position;
    }
  });
  elements.insertButton.addEventListener("click", () => {
    const icon = selectedIcon();
    if (icon) void insertIcon(icon);
  });
  document.querySelectorAll<HTMLButtonElement>(".swatch").forEach((button) => {
    button.addEventListener("click", () => applyColor(button.dataset.color || ""));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== elements.searchInput) {
      event.preventDefault();
      elements.searchInput.focus();
    }
  });
}

function applyColor(value: string): void {
  const color = value.toUpperCase();
  if (!isSafeHex(color)) return;
  state.color = color;
  elements.colorInput.value = color;
  elements.colorTextInput.value = color;
  updateSwatches();

  const selected = selectedIcon();
  if (selected) void hydratePreview(elements.selectedPreview, selected);
  document.querySelectorAll<HTMLImageElement>(".icon-shape[src]").forEach((shape) => {
    const icon = state.icons.find((candidate) => candidate.id === shape.dataset.iconId);
    if (icon) void hydratePreview(shape, icon);
  });
}

function updateSwatches(): void {
  document.querySelectorAll<HTMLButtonElement>(".swatch").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.color?.toUpperCase() === state.color);
  });
}

function scheduleSearch(): void {
  window.clearTimeout(state.searchTimer);
  state.searchTimer = window.setTimeout(() => void searchIcons(), 160);
}

async function searchIcons(): Promise<void> {
  if (!state.sessionToken) return;
  state.searchController?.abort();
  const controller = new AbortController();
  state.searchController = controller;
  state.loading = true;
  renderLoading();

  const url = new URL(SEARCH_ENDPOINT);
  if (state.query) url.searchParams.set("q", state.query);
  url.searchParams.set("lib", state.library);
  url.searchParams.set("style", state.style);
  url.searchParams.set("legalOnly", state.legalOnly ? "1" : "0");
  url.searchParams.set("limit", String(SEARCH_LIMIT));
  url.searchParams.set("sort", state.query ? "relevance" : "popular");

  try {
    const response = await fetch(url.toString(), {
      headers: {
        accept: "application/json",
        authorization: `Bearer ${state.sessionToken}`,
        "x-iconsearch-product": PRODUCT,
      },
      signal: controller.signal,
    });
    if (response.status === 401 || response.status === 403) {
      await clearStoredSession();
      state.sessionToken = "";
      showAuth("Your IconSearch connection expired. Sign in again to continue.", true);
      return;
    }
    if (!response.ok) throw new Error(`IconSearch returned ${response.status}.`);
    const payload = await response.json() as SearchPayload;
    const rawIcons = Array.isArray(payload.icons) ? payload.icons : [];
    state.icons = rawIcons.map(normalizeIcon).filter((icon): icon is IconSearchIcon => Boolean(icon));
    state.total = numberFrom(payload.total, state.icons.length);
    state.selectedId = state.icons.some((icon) => icon.id === state.selectedId)
      ? state.selectedId
      : state.icons[0]?.id || "";
  } catch (error) {
    if (controller.signal.aborted) return;
    state.icons = [];
    state.total = 0;
    setStatus(
      error instanceof TypeError
        ? "Could not reach IconSearch. Check your connection and try again."
        : error instanceof Error ? error.message : "Could not search IconSearch.",
      "error",
    );
  } finally {
    if (!controller.signal.aborted) {
      state.loading = false;
      renderSelection();
      renderResults();
    }
  }
}

function normalizeIcon(value: unknown): IconSearchIcon | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const name = stringFrom(item.name);
  const library = stringFrom(item.library);
  const svgUrl = normalizeHttpsUrl(item.svgUrl);
  if (!name || !library || !svgUrl) return null;
  const previewUrls = Array.isArray(item.previewUrls)
    ? item.previewUrls.map(normalizeHttpsUrl).filter(Boolean)
    : [];
  const urls = [...new Set([...previewUrls, svgUrl])];
  return {
    id: stringFrom(item.id) || `${library}-${name}`,
    name,
    displayName: formatTitle(stringFrom(item.displayName) || name),
    library,
    libraryName: stringFrom(item.libraryName) || formatTitle(library),
    license: stringFrom(item.license) || "License not listed",
    svgUrl: urls[0] || svgUrl,
    previewUrls: urls,
  };
}

function renderLoading(): void {
  elements.resultsGrid.setAttribute("aria-busy", "true");
  elements.loadingLine.classList.add("is-active");
  elements.resultCount.textContent = "Searching...";
  if (state.icons.length) return;
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < 6; index += 1) {
    const skeleton = document.createElement("span");
    skeleton.className = "result-skeleton";
    fragment.appendChild(skeleton);
  }
  elements.resultsGrid.replaceChildren(fragment);
}

function renderSelection(): void {
  const icon = selectedIcon();
  elements.insertButton.disabled = !icon || !state.addonReady || state.inserting;
  elements.sizeValue.textContent = `${state.size} pt`;
  if (!icon) {
    elements.selectedName.textContent = "No icon selected";
    elements.selectedDetails.textContent = "Try a broader search";
    elements.selectedPreview.removeAttribute("src");
    return;
  }
  elements.selectedName.textContent = icon.displayName;
  elements.selectedDetails.textContent = `${icon.libraryName} | ${icon.license}`;
  elements.selectedPreview.removeAttribute("src");
  elements.selectedPreview.classList.add("is-pending");
  void hydratePreview(elements.selectedPreview, icon);
}

function renderResults(): void {
  state.previewObserver?.disconnect();
  state.previewObserver = null;
  elements.resultsGrid.setAttribute("aria-busy", "false");
  elements.loadingLine.classList.remove("is-active");
  elements.resultCount.textContent = `${state.total.toLocaleString()} icon${state.total === 1 ? "" : "s"}`;
  if (!state.icons.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No matching icons";
    elements.resultsGrid.replaceChildren(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const icon of state.icons) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `icon-card${icon.id === state.selectedId ? " is-selected" : ""}`;
    card.dataset.iconId = icon.id;
    card.title = `${icon.displayName} | ${icon.libraryName}`;
    const preview = document.createElement("span");
    preview.className = "icon-card-preview";
    const shape = document.createElement("img");
    shape.className = "icon-shape is-pending";
    shape.dataset.iconId = icon.id;
    shape.alt = "";
    shape.setAttribute("aria-hidden", "true");
    preview.appendChild(shape);
    const name = document.createElement("strong");
    name.textContent = icon.displayName;
    const library = document.createElement("small");
    library.textContent = icon.libraryName;
    card.append(preview, name, library);
    card.addEventListener("click", () => selectIcon(icon));
    card.addEventListener("dblclick", () => void insertIcon(icon));
    fragment.appendChild(card);
    observePreview(shape, icon);
  }
  elements.resultsGrid.replaceChildren(fragment);
  for (const icon of state.icons.slice(0, 6)) void fetchIconSvg(icon).catch(() => undefined);
}

function selectIcon(icon: IconSearchIcon): void {
  state.selectedId = icon.id;
  elements.resultsGrid.querySelectorAll<HTMLElement>(".icon-card").forEach((card) => {
    card.classList.toggle("is-selected", card.dataset.iconId === icon.id);
  });
  renderSelection();
}

function observePreview(element: HTMLImageElement, icon: IconSearchIcon): void {
  if (!("IntersectionObserver" in window)) {
    void hydratePreview(element, icon);
    return;
  }
  state.previewObserver ??= new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const target = entry.target as HTMLImageElement;
      const targetIcon = state.icons.find((candidate) => candidate.id === target.dataset.iconId);
      if (targetIcon) void hydratePreview(target, targetIcon);
    }
  }, { rootMargin: "140px 0px" });
  state.previewObserver.observe(element);
}

async function hydratePreview(element: HTMLImageElement, icon: IconSearchIcon): Promise<void> {
  const previewKey = `${icon.id}|${state.color}`;
  element.dataset.previewKey = previewKey;
  try {
    const source = await fetchIconSvg(icon);
    const styled = styleSvg(source, { color: state.color, title: icon.displayName });
    if (!element.isConnected || element.dataset.previewKey !== previewKey) return;
    element.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(styled)}`;
    element.classList.remove("is-pending", "is-failed");
  } catch {
    element.classList.add("is-failed");
  }
}

async function fetchIconSvg(icon: IconSearchIcon): Promise<string> {
  const cached = state.svgCache.get(icon.id);
  if (cached) return cached;
  let lastFailure = "SVG request failed";
  for (const url of icon.previewUrls) {
    try {
      const response = await fetch(url, { headers: { accept: "image/svg+xml,text/plain,*/*" } });
      if (!response.ok) {
        lastFailure = `SVG request returned ${response.status}`;
        continue;
      }
      const markup = (await response.text()).trim();
      if (!/<svg[\s>]/i.test(markup)) {
        lastFailure = "Asset response was not SVG markup";
        continue;
      }
      const safeSvg = sanitizeSvg(markup);
      state.svgCache.set(icon.id, safeSvg);
      return safeSvg;
    } catch (error) {
      lastFailure = error instanceof Error ? error.message : lastFailure;
    }
  }
  throw new Error(`Could not fetch ${icon.displayName}. ${lastFailure}`);
}

async function insertIcon(icon: IconSearchIcon): Promise<void> {
  if (!state.addonReady || state.inserting) return;
  state.inserting = true;
  elements.insertButton.disabled = true;
  elements.insertButton.classList.add("is-busy");
  setStatus(`Preparing ${icon.displayName}...`);
  try {
    const source = await fetchIconSvg(icon);
    const styled = styleSvg(source, { color: state.color, title: `${icon.displayName} icon` });
    const base64 = await svgToPngBase64(styled, state.size);
    await runInsert({
      base64,
      color: state.color,
      library: icon.libraryName,
      name: icon.displayName,
      position: state.position,
      size: state.size,
    });
    setStatus(`Inserted ${icon.displayName} at ${state.size} pt.`, "success");
  } catch (error) {
    setStatus(errorMessage(error), "error");
  } finally {
    state.inserting = false;
    elements.insertButton.classList.remove("is-busy");
    renderSelection();
  }
}

function runInsert(payload: InsertPayload): Promise<InsertResult> {
  const runner = window.google?.script?.run;
  if (!runner) return Promise.reject(new Error("Open IconSearch inside Google Slides to insert icons."));
  return new Promise((resolve, reject) => {
    runner
      .withSuccessHandler(resolve)
      .withFailureHandler((error) => reject(new Error(errorMessage(error))))
      .insertIcon(payload);
  });
}

function svgToPngBase64(svg: string, pointSize: number): Promise<string> {
  const pixelSize = clamp(Math.round(pointSize * 4), 256, 1024);
  return new Promise((resolve, reject) => {
    const blobUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const image = new Image();
    const release = () => URL.revokeObjectURL(blobUrl);
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = pixelSize;
        canvas.height = pixelSize;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("This browser cannot create the PNG image.");
        context.drawImage(image, 0, 0, pixelSize, pixelSize);
        const dataUrl = canvas.toDataURL("image/png");
        release();
        resolve(dataUrl.slice(dataUrl.indexOf(",") + 1));
      } catch (error) {
        release();
        reject(error);
      }
    };
    image.onerror = () => {
      release();
      reject(new Error("The selected SVG could not be converted to PNG."));
    };
    image.src = blobUrl;
  });
}

function selectedIcon(): IconSearchIcon | null {
  return state.icons.find((icon) => icon.id === state.selectedId) || state.icons[0] || null;
}

function setStatus(message: string, tone: "" | "success" | "error" = ""): void {
  elements.statusBar.textContent = message;
  elements.statusBar.classList.toggle("is-success", tone === "success");
  elements.statusBar.classList.toggle("is-error", tone === "error");
}

function errorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return "Google Slides could not insert the icon.";
}

function requiredElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required element #${id}`);
  return element as T;
}

function stringFrom(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function numberFrom(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function formatTitle(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
