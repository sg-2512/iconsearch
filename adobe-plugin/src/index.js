const API_BASE = "https://www.iconsearch.info";
const PRODUCT = "adobe";
const SDK_URL = "https://express.adobe.com/static/add-on-sdk/sdk.js";
const DEFAULT_QUERY = "arrow";

const NAMED_LIBRARIES = [
  ["lucide-icons", "Lucide Icons"],
  ["heroicons", "Heroicons"],
  ["tabler-icons", "Tabler Icons"],
  ["patternfly-icons", "PatternFly Icons"],
  ["untitled-ui-icons", "Untitled UI Icons"],
  ["phosphor-icons", "Phosphor Icons"],
  ["remix-icon", "Remix Icon"],
  ["feather-icons", "Feather Icons"],
  ["bootstrap-icons", "Bootstrap Icons"],
  ["radix-icons", "Radix Icons"],
  ["iconoir", "Iconoir"],
  ["ionicons", "Ionicons"],
  ["octicons", "Octicons"],
  ["ant-design-icons", "Ant Design Icons"],
  ["devicons", "Devicons"],
  ["teenyicons", "Teenyicons"],
  ["circum-icons", "Circum Icons"],
  ["elusive-icons", "Elusive Icons"],
];

const LIBRARIES = [
  ["all", "All libraries (355,000+ icons)"],
  ...NAMED_LIBRARIES,
];

const STYLES = [
  ["all", "All styles"],
  ["stroke", "Outline"],
  ["solid", "Solid"],
  ["duotone", "Duotone"],
  ["twotone", "Two-tone"],
  ["sharp", "Sharp"],
];

const state = {
  sdk: null,
  sdkReady: false,
  session: null,
  pendingCode: "",
  pollTimer: null,
  icons: [],
  iconifySets: [],
  selectedId: "",
  loading: false,
  total: 0,
  query: DEFAULT_QUERY,
  library: "all",
  style: "all",
  legalOnly: true,
  size: 96,
  color: "#111827",
  searchController: null,
  searchTimer: 0,
  svgCache: new Map(),
};

const elements = {
  authHeaderBtn: document.getElementById("authHeaderBtn"),
  authScreen: document.getElementById("authScreen"),
  authStatusText: document.getElementById("authStatusText"),
  startAuthBtn: document.getElementById("startAuthBtn"),
  mainApp: document.getElementById("mainApp"),

  searchInput: document.getElementById("searchInput"),
  librarySelect: document.getElementById("librarySelect"),
  styleSelect: document.getElementById("styleSelect"),
  legalOnlyInput: document.getElementById("legalOnlyInput"),
  sizeInput: document.getElementById("sizeInput"),
  colorInput: document.getElementById("colorInput"),
  sizeValue: document.getElementById("sizeValue"),
  selectedPreview: document.getElementById("selectedPreview"),
  selectedName: document.getElementById("selectedName"),
  selectedDetails: document.getElementById("selectedDetails"),
  insertButton: document.getElementById("insertButton"),
  resultCount: document.getElementById("resultCount"),
  resultsGrid: document.getElementById("resultsGrid"),
  statusBar: document.getElementById("statusBar"),
};

boot();

async function boot() {
  try {
    window.localStorage.removeItem("iconsearch:adobe:session");
    window.localStorage.removeItem("iconsearch:adobe:pending-device-code");
  } catch {
    // The host can disable browser storage.
  }
  hydrateControls();
  bindEvents();
  updateAuthUI();
  await initializeAdobeSdk();
}

async function initializeAdobeSdk() {
  setStatus("Connecting to Adobe Express...");

  try {
    const sdkModule = await import(SDK_URL);
    state.sdk = sdkModule.default;
    await state.sdk.ready;
    state.sdkReady = true;
    setStatus("Ready. Search icons and insert or drag into your Adobe Express canvas.", "success");

    if (state.sdk.app && typeof state.sdk.app.on === "function") {
      state.sdk.app.on("dragend", (eventData) => {
        if (eventData && !eventData.dropCancelled) {
          setStatus("Icon dropped into the Adobe Express document.", "success");
        }
      });
    }
  } catch (error) {
    state.sdk = null;
    state.sdkReady = false;
    setStatus(
      "Standalone mode: Open inside Adobe Express to enable 1-click canvas insertion.",
      "info",
    );
  }
}

function hydrateControls() {
  elements.searchInput.value = state.query;
  elements.sizeValue.textContent = `${state.size}px`;
  elements.colorInput.value = state.color;
  elements.legalOnlyInput.checked = state.legalOnly;

  renderLibrarySelect();
  renderStyleSelect();
}

function renderLibrarySelect() {
  elements.librarySelect.innerHTML = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All libraries (355,000+ icons)";
  elements.librarySelect.appendChild(allOpt);

  const namedGroup = document.createElement("optgroup");
  namedGroup.label = "Primary Libraries (18)";
  NAMED_LIBRARIES.forEach(([id, name]) => {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = name;
    namedGroup.appendChild(opt);
  });
  elements.librarySelect.appendChild(namedGroup);

  if (state.iconifySets.length > 0) {
    const iconifyGroup = document.createElement("optgroup");
    iconifyGroup.label = `Iconify Collections (${state.iconifySets.length})`;
    state.iconifySets.forEach((setName) => {
      const opt = document.createElement("option");
      opt.value = `iconify:${setName}`;
      opt.textContent = `Iconify: ${formatIconifyTitle(setName)}`;
      iconifyGroup.appendChild(opt);
    });
    elements.librarySelect.appendChild(iconifyGroup);
  }

  elements.librarySelect.value = state.library;
}

function renderStyleSelect() {
  elements.styleSelect.innerHTML = "";
  STYLES.forEach(([id, name]) => {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = name;
    elements.styleSelect.appendChild(opt);
  });
  elements.styleSelect.value = state.style;
}

function bindEvents() {
  elements.authHeaderBtn.addEventListener("click", () => {
    if (state.session) signOut();
    else startAuthDevice();
  });

  elements.startAuthBtn.addEventListener("click", startAuthDevice);

  elements.searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    scheduleSearch();
  });

  elements.librarySelect.addEventListener("change", (e) => {
    state.library = e.target.value;
    searchIcons();
  });

  elements.styleSelect.addEventListener("change", (e) => {
    state.style = e.target.value;
    searchIcons();
  });

  elements.legalOnlyInput.addEventListener("change", (e) => {
    state.legalOnly = e.target.checked;
    searchIcons();
  });

  elements.sizeInput.addEventListener("input", (e) => {
    state.size = Number.parseInt(e.target.value, 10) || 96;
    elements.sizeValue.textContent = `${state.size}px`;
    updateSelectedPreview();
  });

  elements.colorInput.addEventListener("input", (e) => {
    state.color = e.target.value;
    syncColorSwatches();
    updateSelectedPreview();
  });

  document.querySelectorAll(".swatch").forEach((swatch) => {
    swatch.addEventListener("click", () => {
      const color = swatch.dataset.color;
      if (!color) return;
      state.color = color;
      elements.colorInput.value = color;
      syncColorSwatches();
      updateSelectedPreview();
    });
  });

  elements.insertButton.addEventListener("click", () => {
    const icon = getSelectedIcon();
    if (icon) insertIcon(icon);
  });
}

function syncColorSwatches() {
  document.querySelectorAll(".swatch").forEach((swatch) => {
    swatch.classList.toggle("is-active", swatch.dataset.color === state.color);
  });
}

function scheduleSearch() {
  clearTimeout(state.searchTimer);
  state.searchTimer = setTimeout(() => searchIcons(), 200);
}

function updateAuthUI() {
  if (state.session?.token) {
    elements.authScreen.classList.add("hidden");
    elements.mainApp.classList.remove("hidden");
    elements.authHeaderBtn.textContent = "Sign out";
  } else {
    elements.authScreen.classList.remove("hidden");
    elements.mainApp.classList.add("hidden");
    elements.authHeaderBtn.textContent = "Sign in";
  }
}

async function startAuthDevice() {
  setStatus("Starting IconSearch sign-in...");
  elements.authStatusText.textContent = "Requesting sign-in link...";

  try {
    const res = await fetch(`${API_BASE}/api/device/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ product: PRODUCT, clientName: "Adobe Express" }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not start sign-in.");

    const userCode = data.userCode || "";
    if (!/^[\w-]{43}$/.test(data.deviceCode || "") || !/^icu_[\w-]{22}$/.test(userCode)) {
      throw new Error("The sign-in service returned an invalid response.");
    }
    state.pendingCode = data.deviceCode;
    const url = new URL("/connect", API_BASE);
    url.searchParams.set("product", PRODUCT);
    url.searchParams.set("userCode", userCode);
    const approve = document.createElement("a");
    approve.className = "primary-button wide";
    approve.href = url.href;
    approve.target = "_blank";
    approve.rel = "noopener noreferrer";
    approve.textContent = "Approve in browser";
    elements.authStatusText.replaceChildren(approve);

    startPollTimer();
  } catch (err) {
    elements.authStatusText.textContent = err.message || "Failed to start sign-in.";
    setStatus(err.message, "error");
  }
}

function startPollTimer() {
  clearInterval(state.pollTimer);
  state.pollTimer = setInterval(async () => {
    if (!state.pendingCode) return;
    try {
      const res = await fetch(`${API_BASE}/api/device/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ deviceCode: state.pendingCode }),
      });
      const data = await res.json();
      if (res.ok && data.status === "authorized" && data.token) {
        clearInterval(state.pollTimer);
        state.pendingCode = "";
        const sess = { token: data.token, savedAt: new Date().toISOString() };
        state.session = sess;
        updateAuthUI();
        setStatus("IconSearch connected.", "success");
        await searchIcons();
      } else if (["invalid", "expired", "consumed"].includes(data.status)) {
        clearInterval(state.pollTimer);
        state.pendingCode = "";
        elements.authStatusText.textContent = "The link expired. Start sign-in again.";
      }
    } catch {
      // Ignore transient polling errors
    }
  }, 3000);
}

async function signOut() {
  try {
    const response = await fetch(API_BASE + "/api/device/revoke", {
      method: "POST", redirect: "error", headers: { Authorization: "Bearer " + state.session.token },
    });
    if (!response.ok && response.status !== 401) throw new Error("Revoke failed");
  } catch {
    setStatus("Could not sign out. Check your connection and try again.", "error");
    return;
  }
  state.session = null;
  state.pendingCode = "";
  clearInterval(state.pollTimer);
  updateAuthUI();
  setStatus("Signed out.", "info");
}

async function searchIcons() {
  if (!state.session?.token) return;

  if (state.searchController) state.searchController.abort();
  state.searchController = new AbortController();

  state.loading = true;
  renderLoading();
  setStatus("Searching IconSearch catalog...");

  const url = new URL(`${API_BASE}/api/extension/icon-search`);
  if (state.query.trim()) url.searchParams.set("q", state.query.trim());
  url.searchParams.set("limit", "48");
  url.searchParams.set("page", "1");
  url.searchParams.set("sort", state.query.trim() ? "relevance" : "popular");
  url.searchParams.set("legalOnly", state.legalOnly ? "1" : "0");
  if (state.style !== "all") url.searchParams.set("style", state.style);

  applyLibraryParams(url, state.library);

  try {
    const res = await fetch(url.toString(), {
      headers: {
        accept: "application/json",
        authorization: `Bearer ${state.session.token}`,
        "x-iconsearch-product": PRODUCT,
      },
      signal: state.searchController.signal,
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Search failed.");

    state.icons = (Array.isArray(data.icons) ? data.icons : [])
      .map(normalizeIcon)
      .filter(Boolean);
    state.total = typeof data.total === "number" ? data.total : state.icons.length;

    if (data.facets && Array.isArray(data.facets.iconifySets) && data.facets.iconifySets.length > 0) {
      state.iconifySets = data.facets.iconifySets;
      renderLibrarySelect();
    }

    if (!state.icons.some((i) => i.id === state.selectedId)) {
      state.selectedId = state.icons[0]?.id || "";
    }

    renderResults();
    updateSelectedPreview();
    setStatus(`${state.total.toLocaleString()} matching icons found`, "success");
  } catch (err) {
    if (err.name === "AbortError") return;
    state.icons = [];
    state.total = 0;
    renderResults();
    setStatus(err.message || "Search failed.", "error");
  } finally {
    state.loading = false;
  }
}

function applyLibraryParams(url, value) {
  if (value === "all") return;
  if (value === "iconify") {
    url.searchParams.set("lib", "iconify");
    return;
  }
  if (value.startsWith("iconify:")) {
    url.searchParams.set("lib", "iconify");
    url.searchParams.set("iconifySet", value.slice("iconify:".length));
    return;
  }
  url.searchParams.set("lib", value);
}

function normalizeIcon(item) {
  if (!item || typeof item !== "object") return null;
  const name = item.name || "";
  const library = item.library || "";
  if (!/^[a-z\d][a-z\d._-]{0,119}$/i.test(name) || !/^[a-z\d][a-z\d._-]{0,119}$/i.test(library)) return null;
  const exportAllowed = item.exportAllowed !== false;
  const assetPath = exportAllowed ? "svg" : "icon-preview";
  const svgUrl = new URL("/api/" + assetPath + "/" + encodeURIComponent(library) + "/" + encodeURIComponent(name), API_BASE).href;

  return {
    id: item.id || `${library}-${name}`,
    name,
    displayName: formatIconTitle(item.displayName || name),
    library,
    libraryName: item.libraryName || formatIconTitle(library),
    license: item.license || "Open-source",
    svgUrl,
    exportAllowed,
  };
}

function getSelectedIcon() {
  return state.icons.find((i) => i.id === state.selectedId) || state.icons[0];
}

function updateSelectedPreview() {
  const icon = getSelectedIcon();
  if (!icon) {
    elements.selectedName.textContent = "No icon selected";
    elements.selectedDetails.textContent = "Search and select an icon";
    elements.selectedPreview.replaceChildren();
    elements.insertButton.disabled = true;
    return;
  }

  elements.selectedName.textContent = icon.displayName;
  elements.selectedDetails.textContent = `${icon.libraryName} · ${icon.license}`;
  elements.insertButton.disabled = !icon.exportAllowed;
  const image = document.createElement("img");
  const preview = new URL(icon.svgUrl);
  if (icon.exportAllowed) {
    preview.searchParams.set("color", state.color);
    preview.searchParams.set("width", String(state.size));
  }
  image.src = preview.href;
  image.alt = "";
  elements.selectedPreview.replaceChildren(image);
}

function renderLoading() {
  elements.resultCount.textContent = "Searching...";
  elements.resultsGrid.setAttribute("aria-busy", "true");
}

function renderResults() {
  elements.resultsGrid.setAttribute("aria-busy", "false");
  elements.resultCount.textContent = `${state.total.toLocaleString()} icons`;
  elements.resultsGrid.innerHTML = "";

  if (state.icons.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-msg";
    empty.textContent = "No icons found.";
    elements.resultsGrid.appendChild(empty);
    return;
  }

  state.icons.forEach((icon) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = icon.id === state.selectedId ? "icon-card is-active" : "icon-card";

    const previewSpan = document.createElement("span");
    previewSpan.className = "icon-thumb";

    const img = document.createElement("img");
    img.src = icon.svgUrl;
    img.alt = "";
    img.loading = "lazy";
    previewSpan.appendChild(img);

    const nameSpan = document.createElement("span");
    nameSpan.className = "icon-name";
    nameSpan.textContent = icon.displayName;

    const libSpan = document.createElement("span");
    libSpan.className = "icon-lib";
    libSpan.textContent = icon.libraryName;

    card.appendChild(previewSpan);
    card.appendChild(nameSpan);
    card.appendChild(libSpan);

    card.addEventListener("click", () => {
      state.selectedId = icon.id;
      renderResults();
      updateSelectedPreview();
    });

    card.addEventListener("dblclick", () => insertIcon(icon));

    // Support Drag and Drop to Adobe Express Document if SDK enables it
    if (state.sdkReady && state.sdk?.app?.enableDragToDocument) {
      try {
        state.sdk.app.enableDragToDocument(card, {
          preview: (element) => new URL(icon.svgUrl),
          addData: async () => {
            const svgText = await fetchSvg(icon);
            const styledSvg = styleSvg(svgText, state.color, state.size);
            const blob = new Blob([styledSvg], { type: "image/svg+xml" });
            return {
              data: [
                {
                  blob,
                  type: "image/svg+xml",
                  title: `${icon.displayName} icon`,
                },
              ],
            };
          },
        });
      } catch {
        // Drag-and-drop fallback
      }
    }

    elements.resultsGrid.appendChild(card);
  });
}

async function insertIcon(icon) {
  setStatus(`Preparing ${icon.displayName}...`);
  elements.insertButton.disabled = true;

  try {
    const rawSvg = await fetchSvg(icon);
    const styledSvg = styleSvg(rawSvg, state.color, state.size);
    const blob = new Blob([styledSvg], { type: "image/svg+xml" });

    if (state.sdkReady && state.sdk?.app?.document?.addImage) {
      await state.sdk.app.document.addImage(blob, { title: `${icon.displayName} icon` });
      setStatus(`Inserted ${icon.displayName} into document.`, "success");
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${icon.name}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus(`Downloaded ${icon.displayName}.svg`, "success");
    }
  } catch (err) {
    setStatus(err.message || "Failed to insert icon.", "error");
  } finally {
    elements.insertButton.disabled = false;
  }
}

async function fetchSvg(icon) {
  if (state.svgCache.has(icon.id)) return state.svgCache.get(icon.id);
  if (!icon.exportAllowed) throw new Error("This icon is available for preview only.");
  const res = await fetch(icon.svgUrl, { redirect: "error", signal: AbortSignal.timeout(10_000) });
  if (!res.ok || !res.headers.get("content-type")?.startsWith("image/svg+xml") || !res.body) {
    throw new Error("Could not fetch SVG markup.");
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 512 * 1024) {
        await reader.cancel();
        throw new Error("The SVG response is too large.");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  if (!/^<svg\b/.test(text)) throw new Error("The SVG response was invalid.");
  state.svgCache.set(icon.id, text);
  return text;
}

function styleSvg(svgText, color, size) {
  let svg = svgText.trim();
  if (color) {
    svg = svg.replace(/stroke="((?!none)[^"]*)"/gi, `stroke="${color}"`);
    svg = svg.replace(/fill="((?!none)[^"]*)"/gi, `fill="${color}"`);
  }
  if (size) {
    svg = svg.replace(/\s(width|height)="[^"]*"/gi, "");
    svg = svg.replace(/^<svg\b/i, `<svg width="${size}" height="${size}"`);
  }
  return svg;
}

function formatIconTitle(val) {
  return val
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((p) => `${p.charAt(0).toUpperCase()}${p.slice(1)}`)
    .join(" ");
}

const acronymParts = new Set(["ai", "bi", "fa", "gis", "ic", "mdi", "svg", "ui", "carbon", "uil", "uis"]);
function formatIconifyTitle(id) {
  return id
    .replace(/^iconify-/, "")
    .split("-")
    .map((p) => (acronymParts.has(p) ? p.toUpperCase() : `${p.charAt(0).toUpperCase()}${p.slice(1)}`))
    .join(" ");
}

function setStatus(text, type = "info") {
  elements.statusBar.textContent = text;
  elements.statusBar.className = `status-bar is-${type}`;
}
