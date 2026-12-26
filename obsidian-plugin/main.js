/* eslint-disable @typescript-eslint/no-require-imports */
/* global module, require, window, document, navigator, URL */

const {
  ItemView,
  MarkdownView,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  addIcon,
  normalizePath,
  requestUrl,
} = require("obsidian");

const VIEW_TYPE = "iconsearch-view";
const BRAND_ICON = "iconsearch-brand";
const BRAND_ICON_SVG = '<rect width="100" height="100" rx="25" fill="#2563eb"/><path fill="#fff" d="M33 33h8v34h-8zM67 42c-3-2-6-3-9-3s-5 1-5 3c0 3 3 4 7 5 7 2 11 5 11 11 0 7-5 10-13 10-5 0-10-1-14-4l4-6c3 2 7 4 10 4 4 0 6-1 6-4 0-2-2-3-7-4-6-2-11-4-11-11 0-6 5-10 12-10 5 0 10 1 13 4z"/>';
const DRAG_TYPE = "application/x-iconsearch-obsidian-icon";
const API_BASE = "https://www.iconsearch.info";
const PRODUCT = "obsidian";
const SESSION_SECRET = "iconsearch-obsidian-session";
const SEARCH_PAGE_SIZE = 60;
const DEFAULT_SETTINGS = {
  iconFolder: "IconSearch Icons",
  defaultQuery: "arrow",
  defaultSize: 96,
  defaultColor: "#111827",
  legalOnly: true,
};
const ALL_LIBRARIES = ["all", "All libraries"];
const STYLES = [
  ["all", "All styles"],
  ["stroke", "Outline"],
  ["solid", "Solid"],
  ["duotone", "Duotone"],
  ["twotone", "Two-tone"],
  ["sharp", "Sharp"],
];
const COLOR_PRESETS = ["#111827", "#2563eb", "#0f766e", "#7c3aed", "#db2777", "#ea580c"];

module.exports = class IconSearchPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this.sessionToken = this.app.secretStorage?.getSecret(SESSION_SECRET) || "";
    this.svgCache = new Map();
    this.lastMarkdownView = null;

    this.registerView(VIEW_TYPE, (leaf) => new IconSearchView(leaf, this));

    addIcon(BRAND_ICON, BRAND_ICON_SVG);
    const ribbonIcon = this.addRibbonIcon(BRAND_ICON, "Open IconSearch", () => {
      void this.activateView();
    });
    ribbonIcon.addClass("iconsearch-obsidian-ribbon");

    this.addCommand({
      id: "open-iconsearch",
      name: "Open IconSearch",
      callback: () => {
        void this.activateView();
      },
    });

    this.addCommand({
      id: "insert-selected-icon",
      name: "Insert selected IconSearch icon",
      callback: () => {
        if (!this.sessionToken) {
          new Notice("Open IconSearch and sign in first.");
          return;
        }
        const view = this.getIconSearchView();
        if (!view || !view.getSelectedIcon()) {
          new Notice("Open IconSearch and select an icon first.");
          return;
        }
        void this.insertIcon(view.getSelectedIcon(), view.getCurrentStyle());
      },
    });

    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (view && view.editor) this.lastMarkdownView = view;
      }),
    );

    this.registerDomEvent(document, "dragover", (event) => {
      if (hasDragType(event, DRAG_TYPE)) {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }
    });

    this.registerDomEvent(document, "drop", (event) => {
      if (!hasDragType(event, DRAG_TYPE)) return;
      event.preventDefault();
      const rawPayload = event.dataTransfer.getData(DRAG_TYPE);
      try {
        const payload = JSON.parse(rawPayload);
        if (payload && payload.icon && payload.style) {
          void this.insertIcon(payload.icon, payload.style);
        }
      } catch {
        new Notice("Could not read the dragged IconSearch icon.");
      }
    });

    this.addSettingTab(new IconSearchSettingTab(this.app, this));
  }

  onunload() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view instanceof IconSearchView) void leaf.view.onClose();
    }
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];

    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }

    workspace.revealLeaf(leaf);
  }

  getIconSearchView() {
    const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    return leaf && leaf.view instanceof IconSearchView ? leaf.view : null;
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    this.settings.defaultSize = clamp(Number(this.settings.defaultSize) || DEFAULT_SETTINGS.defaultSize, 24, 256);
    this.settings.defaultColor = isSafeHex(this.settings.defaultColor)
      ? this.settings.defaultColor
      : DEFAULT_SETTINGS.defaultColor;
    this.settings.iconFolder = sanitizeFolder(this.settings.iconFolder || DEFAULT_SETTINGS.iconFolder);
    delete this.settings.apiEndpoint;
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  setSessionToken(token) {
    this.app.secretStorage?.setSecret(SESSION_SECRET, token);
    this.sessionToken = token;
  }

  async signOut() {
    const token = this.sessionToken;
    const response = await requestUrl({
      url: `${API_BASE}/api/device/revoke`,
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      throw: false,
    });
    if (response.status !== 200 && response.status !== 401) {
      throw new Error("Could not sign out. Try again.");
    }
    if (this.sessionToken === token) this.setSessionToken("");
  }

  async searchIcons({ query, library, style, legalOnly, page, signal }) {
    const token = this.sessionToken;
    if (!token) throw new Error("Sign in to search for icons.");

    const url = new URL(`${API_BASE}/api/extension/icon-search`);
    const cleanQuery = String(query || "").trim();
    if (cleanQuery) url.searchParams.set("q", cleanQuery);
    url.searchParams.set("sourceSet", library);
    url.searchParams.set("style", style || "all");
    url.searchParams.set("legalOnly", legalOnly ? "1" : "0");
    url.searchParams.set("page", String(page));
    url.searchParams.set("limit", String(SEARCH_PAGE_SIZE));
    url.searchParams.set("sort", cleanQuery ? "relevance" : "popular");

    const response = await requestUrl({
      url: url.href,
      headers: { Authorization: `Bearer ${token}`, "x-iconsearch-product": PRODUCT },
      throw: false,
    });
    if (response.status === 401 || response.status === 403) {
      if (!signal.aborted && this.sessionToken === token) this.setSessionToken("");
      throw new Error("Your IconSearch connection expired. Sign in again.");
    }
    if (response.status !== 200) throw new Error(`IconSearch returned ${response.status}.`);

    const payload = response.json || {};

    const entries = Array.isArray(payload.icons) ? payload.icons : [];
    const total = numberFrom(payload.total, entries.length);
    return {
      icons: entries.map(normalizeIcon).filter(Boolean),
      total,
      totalPages: entries.length ? numberFrom(payload.totalPages, Math.ceil(total / SEARCH_PAGE_SIZE)) : page,
      sourceSets: payload.facets?.sourceSets,
    };
  }

  async insertIcon(icon, style) {
    if (!icon) return;
    if (!this.sessionToken) {
      new Notice("Sign in to IconSearch before inserting an icon.");
      return;
    }

    const markdownView = this.getMarkdownView();
    const safeStyle = normalizeStyle(style);
    const filePath = await this.writeIconFile(icon, safeStyle);
    const embed = `![[${filePath}|${safeStyle.size}]]`;

    if (markdownView && markdownView.editor) {
      markdownView.editor.replaceSelection(embed);
      new Notice(`Inserted ${icon.displayName}.`);
      return;
    }

    await copyToClipboard(embed);
    new Notice("Icon file created. Markdown embed copied because no note editor was active.");
  }

  getMarkdownView() {
    const active = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (active && active.editor) {
      this.lastMarkdownView = active;
      return active;
    }

    if (this.lastMarkdownView && this.lastMarkdownView.editor) {
      return this.lastMarkdownView;
    }

    const leaf = this.app.workspace.getLeavesOfType("markdown").find((candidate) => {
      return candidate.view instanceof MarkdownView && candidate.view.editor;
    });
    return leaf ? leaf.view : null;
  }

  async writeIconFile(icon, style) {
    const folder = normalizePath(sanitizeFolder(this.settings.iconFolder));
    const exists = await this.app.vault.adapter.exists(folder);
    if (!exists) {
      await this.app.vault.createFolder(folder);
    }

    const svg = await this.fetchSvgMarkup(icon);
    const styledSvg = styleSvg(svg, {
      color: style.color,
      size: style.size,
      title: icon.displayName,
    });
    const fileName = `${slugify(icon.library)}-${slugify(icon.name)}-${style.color.replace("#", "")}-${style.size}.svg`;
    const filePath = normalizePath(`${folder}/${fileName}`);

    if (await this.app.vault.adapter.exists(filePath)) {
      await this.app.vault.adapter.write(filePath, styledSvg);
    } else {
      await this.app.vault.create(filePath, styledSvg);
    }

    return filePath;
  }

  async fetchSvgMarkup(icon) {
    if (this.svgCache.has(icon.id)) return this.svgCache.get(icon.id);

    let lastError = "";
    for (const url of icon.previewUrls.length ? icon.previewUrls : [icon.svgUrl]) {
      try {
        const response = await requestUrl({ url, headers: { accept: "image/svg+xml,text/plain,*/*" }, throw: false });
        if (response.status !== 200) {
          lastError = `SVG request returned ${response.status}`;
          continue;
        }

        const text = response.text.trim();
        if (/<svg[\s>]/i.test(text)) {
          const cleanSvg = sanitizeSvg(text);
          this.svgCache.set(icon.id, cleanSvg);
          return cleanSvg;
        }
        lastError = "Response was not SVG markup";
      } catch (error) {
        lastError = error instanceof Error ? error.message : "SVG request failed";
      }
    }

    throw new Error(`Could not fetch SVG for ${icon.displayName}. ${lastError}`);
  }
};

class IconSearchView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.icons = [];
    this.total = 0;
    this.page = 0;
    this.totalPages = 0;
    this.libraries = [ALL_LIBRARIES];
    this.loadMoreFailed = false;
    this.selectedId = "";
    this.query = plugin.settings.defaultQuery;
    this.library = "all";
    this.style = "all";
    this.legalOnly = plugin.settings.legalOnly;
    this.size = plugin.settings.defaultSize;
    this.color = plugin.settings.defaultColor;
    this.abortController = null;
    this.connectController = null;
    this.closed = false;
    this.searchTimer = 0;
  }

  getViewType() {
    return VIEW_TYPE;
  }

  getDisplayText() {
    return "IconSearch";
  }

  getIcon() {
    return BRAND_ICON;
  }

  async onOpen() {
    this.closed = false;
    this.render();
    this.observeStatusBar();
    await this.runSearch();
  }

  async onClose() {
    this.closed = true;
    this.statusBarObserver?.disconnect();
    if (this.abortController) this.abortController.abort();
    if (this.connectController) this.connectController.abort();
    window.clearTimeout(this.searchTimer);
  }

  observeStatusBar() {
    const panel = this.contentEl;
    const statusBar = panel.ownerDocument.querySelector(".status-bar");
    if (!statusBar) return;

    // Obsidian floats its status bar over the bottom of the workspace.
    const resizeObserver = new panel.ownerDocument.defaultView.ResizeObserver(() => {
      const pane = panel.getBoundingClientRect();
      const bar = statusBar.getBoundingClientRect();
      const overlaps = bar.width > 0 && bar.height > 0 && bar.left < pane.right &&
        bar.right > pane.left && bar.top < pane.bottom && bar.bottom > pane.top;
      const clearance = overlaps ? Math.ceil(pane.bottom - bar.top) + 6 : 0;
      panel.style.setProperty("--iconsearch-status-clearance", `${clearance}px`);
    });
    this.statusBarObserver?.disconnect();
    this.statusBarObserver = resizeObserver;
    resizeObserver.observe(statusBar);
    resizeObserver.observe(panel, { box: "border-box" });
  }

  getSelectedIcon() {
    return this.icons.find((icon) => icon.id === this.selectedId) || this.icons[0] || null;
  }

  getCurrentStyle() {
    return normalizeStyle({
      size: this.size,
      color: this.color,
    });
  }

  render(signInMessage = "Sign in to search and insert icons into your notes.") {
    this.contentEl.empty();
    this.contentEl.addClass("iconsearch-obsidian-view");

    const shell = createElement("div", "iconsearch-obsidian-shell");
    const header = createElement("header", "iconsearch-obsidian-header");
    const mark = createElement("div", "iconsearch-obsidian-mark");
    mark.setAttribute("aria-hidden", "true");
    const brand = createElement("div", "iconsearch-obsidian-brand");
    const title = createElement("h2", "", "IconSearch");
    brand.appendChild(title);
    header.append(mark, brand);

    if (!this.plugin.sessionToken) {
      this.icons = [];
      this.total = 0;
      this.selectedId = "";
      title.textContent = "Connect IconSearch";
      const panel = createElement("section", "iconsearch-obsidian-state iconsearch-obsidian-sign-in");
      const status = createElement("p", "", signInMessage);
      status.setAttribute("role", "status");
      const signIn = createElement("button", "mod-cta", "Sign in to IconSearch");
      signIn.type = "button";
      signIn.addEventListener("click", () => void this.connect(panel, signIn, status));
      panel.append(status, signIn);
      shell.append(header, panel);
      this.contentEl.appendChild(shell);
      return;
    }

    shell.classList.add("is-connected");
    const signOut = createElement("button", "iconsearch-obsidian-sign-out", "Sign out");
    signOut.type = "button";
    signOut.addEventListener("click", async () => {
      signOut.disabled = true;
      try {
        await this.plugin.signOut();
        this.abortController?.abort();
        window.clearTimeout(this.searchTimer);
        if (!this.closed) this.render();
      } catch {
        if (!this.closed && this.plugin.sessionToken) {
          this.setStatus("Could not sign out. Try again.", "error");
          signOut.disabled = false;
        }
      }
    });
    header.appendChild(signOut);

    const preview = createElement("section", "iconsearch-obsidian-preview");
    this.previewStage = createElement("div", "iconsearch-obsidian-preview-stage");
    this.previewStage.setAttribute("aria-hidden", "true");
    this.previewShape = createElement("span", "iconsearch-obsidian-preview-shape");
    this.previewStage.appendChild(this.previewShape);
    const selectedMeta = createElement("div", "iconsearch-obsidian-selected");
    this.selectedName = createElement("strong", "");
    this.selectedDetails = createElement("span", "");
    selectedMeta.append(this.selectedName, this.selectedDetails);
    this.insertButton = createElement("button", "mod-cta iconsearch-obsidian-primary", "Insert");
    this.insertButton.type = "button";
    this.insertButton.setAttribute("aria-label", "Insert selected icon");
    this.insertButton.addEventListener("click", () => {
      const icon = this.getSelectedIcon();
      if (icon) void this.plugin.insertIcon(icon, this.getCurrentStyle());
    });
    preview.append(this.previewStage, selectedMeta, this.insertButton);

    const searchBar = createElement("section", "iconsearch-obsidian-search");
    this.searchInput = createLabeledInput("Search", "search", "home, arrow, tag...");
    this.searchInput.wrapper.firstElementChild.classList.add("iconsearch-obsidian-visually-hidden");
    this.searchInput.input.value = this.query;
    this.searchInput.input.addEventListener("input", () => {
      this.query = this.searchInput.input.value;
      this.scheduleSearch();
    });

    this.librarySelect = createLabeledSelect("Library", this.libraries, this.library);
    this.librarySelect.input.addEventListener("change", () => {
      this.library = this.librarySelect.input.value;
      this.scheduleSearch();
    });

    this.styleSelect = createLabeledSelect("Style", STYLES, this.style);
    this.styleSelect.input.addEventListener("change", () => {
      this.style = this.styleSelect.input.value;
      this.scheduleSearch();
    });

    this.sizeInput = createLabeledInput("Size", "range");
    this.sizeInput.input.min = "24";
    this.sizeInput.input.max = "256";
    this.sizeInput.input.step = "4";
    this.sizeInput.input.value = String(this.size);
    this.sizeInput.input.addEventListener("input", () => {
      this.size = clamp(Number(this.sizeInput.input.value) || this.size, 24, 256);
      this.updateSelection();
    });

    this.colorInput = createLabeledInput("Color", "color");
    this.colorInput.input.value = this.color;
    this.colorInput.input.addEventListener("input", () => {
      this.color = isSafeHex(this.colorInput.input.value) ? this.colorInput.input.value : DEFAULT_SETTINGS.defaultColor;
      this.updateSwatches();
      this.updateSelection();
    });

    const legalLabel = createElement("label", "iconsearch-obsidian-check");
    this.legalOnlyInput = document.createElement("input");
    this.legalOnlyInput.type = "checkbox";
    this.legalOnlyInput.checked = this.legalOnly;
    this.legalOnlyInput.addEventListener("change", () => {
      this.legalOnly = this.legalOnlyInput.checked;
      this.scheduleSearch();
    });
    legalLabel.append(this.legalOnlyInput, createElement("span", "", "Commercial-safe only"));

    const filters = createElement("details", "iconsearch-obsidian-disclosure");
    const filterControls = createElement("div", "iconsearch-obsidian-controls");
    filterControls.append(this.librarySelect.wrapper, this.styleSelect.wrapper, legalLabel);
    filters.append(createElement("summary", "", "Filters"), filterControls);

    const swatches = createElement("div", "iconsearch-obsidian-swatches");
    COLOR_PRESETS.forEach((preset) => {
      const swatch = createElement("button", "iconsearch-obsidian-swatch");
      swatch.type = "button";
      swatch.style.backgroundColor = preset;
      swatch.setAttribute("aria-label", `Use ${preset}`);
      swatch.dataset.color = preset;
      swatch.addEventListener("click", () => {
        this.color = preset;
        this.colorInput.input.value = preset;
        this.updateSwatches();
        this.updateSelection();
      });
      swatches.appendChild(swatch);
    });

    const customization = createElement("details", "iconsearch-obsidian-disclosure iconsearch-obsidian-customize");
    const styleControls = createElement("div", "iconsearch-obsidian-controls");
    styleControls.append(this.sizeInput.wrapper, this.colorInput.wrapper, swatches);
    customization.append(createElement("summary", "", "Size and color"), styleControls);

    this.countLabel = createElement("span", "iconsearch-obsidian-count", "Searching…");
    this.countLabel.setAttribute("role", "status");
    searchBar.append(this.searchInput.wrapper, filters, this.countLabel);

    this.resultsEl = createElement("section", "iconsearch-obsidian-results");
    this.resultsEl.addEventListener("scroll", () => {
      const { scrollHeight, scrollTop, clientHeight } = this.resultsEl;
      if (!this.loadMoreFailed && scrollHeight - scrollTop - clientHeight < 140) this.loadMore();
    }, { passive: true });
    this.pager = createElement("div", "iconsearch-obsidian-pager");
    this.pagerStatus = createElement("span", "", "");
    this.pagerStatus.setAttribute("role", "status");
    this.moreButton = createElement("button", "", "Load more icons");
    this.moreButton.type = "button";
    this.moreButton.addEventListener("click", () => this.loadMore());
    this.pager.append(this.pagerStatus, this.moreButton);
    this.statusEl = createElement("p", "iconsearch-obsidian-status");
    this.statusEl.setAttribute("role", "status");
    this.statusEl.hidden = true;
    const footer = createElement("footer", "iconsearch-obsidian-footer");
    footer.append(preview, customization, this.statusEl);

    shell.append(header, searchBar, this.resultsEl, footer);
    this.contentEl.appendChild(shell);
    this.updateSwatches();
    this.updateSelection();
  }

  async connect(panel, signIn, status) {
    const controller = new AbortController();
    this.connectController = controller;
    const { signal } = controller;
    signIn.disabled = true;
    status.textContent = "Preparing sign-in…";
    const approve = createElement("a", "external-link", "Continue in your browser");

    try {
      const start = await postDevice("start", { product: PRODUCT, clientName: "Obsidian" });
      if (signal.aborted) return;
      if (start.status !== 200) throw new Error(deviceStartError(start));
      const { deviceCode, userCode, interval, expiresIn } = start.json;
      if (!/^[\w-]{43}$/.test(deviceCode) || !/^icu_[\w-]{22}$/.test(userCode) || !(expiresIn > 0)) {
        throw new Error("Invalid sign-in link. Try again.");
      }

      const url = new URL("/connect", API_BASE);
      url.searchParams.set("product", PRODUCT);
      url.searchParams.set("userCode", userCode);
      approve.href = url.href;
      approve.target = "_blank";
      approve.rel = "noopener noreferrer";
      panel.appendChild(approve);
      status.textContent = "Approve the connection in your browser, then return here.";

      const deadline = Date.now() + expiresIn * 1000;
      const delay = Math.max(1000, (Number(interval) || 3) * 1000);
      while (!signal.aborted && Date.now() < deadline) {
        await new Promise((resolve) => window.setTimeout(resolve, delay));
        if (signal.aborted || Date.now() >= deadline) break;
        const result = await postDevice("status", { deviceCode });
        if (signal.aborted) return;
        if (result.status === 410) break;
        if (result.status !== 200) throw new Error("Could not finish sign-in. Try again.");
        const { status: authorization, token, access } = result.json;
        if (authorization === "pending") continue;
        if (authorization !== "authorized" || access?.product !== PRODUCT || !token) {
          throw new Error("Could not verify the Obsidian connection. Try again.");
        }
        this.plugin.setSessionToken(token);
        this.render();
        await this.runSearch();
        return;
      }
      if (!signal.aborted) status.textContent = "The sign-in link expired. Try again.";
    } catch (error) {
      if (!signal.aborted) status.textContent = error instanceof Error ? error.message : "Sign-in failed. Try again.";
    } finally {
      approve.remove();
      if (this.connectController === controller) this.connectController = null;
      if (!signal.aborted) signIn.disabled = false;
    }
  }

  scheduleSearch() {
    this.abortController?.abort();
    this.page = 0;
    window.clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => {
      void this.runSearch();
    }, 180);
  }

  loadMore() {
    if (this.abortController || !this.page || this.page >= this.totalPages) return;
    void this.runSearch(this.page + 1);
  }

  async runSearch(page = 1) {
    if (!this.plugin.sessionToken || this.closed) return;
    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;
    const firstPage = page === 1;
    if (firstPage) this.setLoading();
    else {
      this.moreButton.disabled = true;
      this.pagerStatus.textContent = "Loading more icons…";
    }

    try {
      const result = await this.plugin.searchIcons({
        query: this.query,
        library: this.library,
        style: this.style,
        legalOnly: this.legalOnly,
        page,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const previousIds = new Set(this.icons.map((icon) => icon.id));
      const added = result.icons.filter((icon) => {
        if (previousIds.has(icon.id)) return false;
        previousIds.add(icon.id);
        return true;
      });
      this.icons.push(...added);
      this.total = result.total;
      this.page = page;
      this.totalPages = result.totalPages;
      if (firstPage) {
        this.updateLibraries(result.sourceSets);
        this.resultsEl.empty();
        this.resultsEl.scrollTop = 0;
      }
      this.selectedId = this.getSelectedIcon()?.id || "";
      this.countLabel.textContent = `${this.icons.length.toLocaleString()} of ${this.total.toLocaleString()} icons`;
      this.updateSelection();
      if (!this.icons.length && this.page >= this.totalPages) {
        this.resultsEl.appendChild(createElement("div", "iconsearch-obsidian-state", "No icons found. Try a broader term."));
      }
      this.appendCards(added);
      this.loadMoreFailed = false;
      if (this.page < this.totalPages) {
        this.moreButton.disabled = false;
        this.moreButton.textContent = "Load more icons";
        this.pagerStatus.textContent = "";
        if (!this.pager.parentElement) this.resultsEl.appendChild(this.pager);
      } else {
        this.pager.remove();
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      if (!this.plugin.sessionToken) {
        this.render("Your IconSearch connection expired. Sign in again.");
        return;
      }
      if (firstPage) {
        this.countLabel.textContent = "";
        this.resultsEl.empty();
        this.resultsEl.appendChild(createElement("div", "iconsearch-obsidian-state", "Could not load icons."));
        const retry = createElement("button", "", "Retry search");
        retry.type = "button";
        retry.addEventListener("click", () => void this.runSearch());
        this.resultsEl.appendChild(retry);
        this.setStatus(error instanceof Error ? error.message : "Icon search failed.", "error");
      } else {
        this.loadMoreFailed = true;
        this.pagerStatus.textContent = "Could not load more icons.";
        this.moreButton.textContent = "Retry loading icons";
        this.moreButton.disabled = false;
      }
    } finally {
      if (this.abortController === controller) this.abortController = null;
    }
  }

  setLoading() {
    this.icons = [];
    this.page = 0;
    this.totalPages = 0;
    this.countLabel.textContent = "Searching…";
    this.setStatus("");
    this.resultsEl.empty();
    this.updateSelection();
    this.resultsEl.appendChild(createElement("div", "iconsearch-obsidian-state", "Loading icons from IconSearch..."));
  }

  updateSelection() {
    const icon = this.getSelectedIcon();
    const style = this.getCurrentStyle();
    this.previewShape.style.backgroundColor = style.color;
    this.previewStage.dataset.surface = getPreviewSurface(style.color);
    this.previewShape.hidden = !icon;
    this.insertButton.disabled = !icon;

    if (!icon) {
      this.selectedName.textContent = "No icon selected";
      this.selectedName.removeAttribute("title");
      this.selectedDetails.textContent = "";
      this.selectedDetails.removeAttribute("title");
      return;
    }

    this.selectedName.textContent = icon.displayName;
    this.selectedName.title = icon.displayName;
    const details = `${icon.libraryName} · ${icon.license} · ${style.size}px`;
    this.selectedDetails.textContent = details;
    this.selectedDetails.title = details;
    applyMask(this.previewShape, icon);
  }

  updateLibraries(sourceSets) {
    if (this.libraries.length > 1 || !Array.isArray(sourceSets)) return;
    const libraries = sourceSets
      .filter((set) => typeof set?.id === "string" && set.id && typeof set.name === "string" && set.name)
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((set) => [set.id, set.name]);
    this.libraries = [ALL_LIBRARIES, ...libraries];
    setSelectOptions(this.librarySelect.input, this.libraries, this.library);
  }

  appendCards(icons) {
    const fragment = document.createDocumentFragment();
    const selectedId = this.getSelectedIcon()?.id || "";

    icons.forEach((icon) => {
      const card = createElement("button", `iconsearch-obsidian-card${icon.id === selectedId ? " is-selected" : ""}`);
      card.type = "button";
      card.draggable = true;
      card.title = `${icon.displayName} · ${icon.libraryName}`;
      card.dataset.iconId = icon.id;
      card.setAttribute("aria-pressed", String(icon.id === selectedId));

      const thumb = createElement("span", "iconsearch-obsidian-thumb");
      const shape = createElement("span", "iconsearch-obsidian-shape");
      shape.setAttribute("aria-hidden", "true");
      applyMask(shape, icon);
      thumb.appendChild(shape);

      const name = createElement("span", "iconsearch-obsidian-card-name", icon.displayName);
      const library = createElement("span", "iconsearch-obsidian-card-library", icon.libraryName);
      card.append(thumb, name, library);
      card.addEventListener("click", () => {
        this.selectedId = icon.id;
        this.updateSelection();
        for (const result of this.resultsEl.querySelectorAll("[data-icon-id]")) {
          const isSelected = result.dataset.iconId === this.selectedId;
          result.classList.toggle("is-selected", isSelected);
          result.setAttribute("aria-pressed", String(isSelected));
        }
      });
      card.addEventListener("dblclick", () => {
        void this.plugin.insertIcon(icon, this.getCurrentStyle());
      });
      card.addEventListener("dragstart", (event) => {
        const payload = JSON.stringify({
          icon,
          style: this.getCurrentStyle(),
        });
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData(DRAG_TYPE, payload);
        event.dataTransfer.setData("text/plain", `${icon.displayName} icon`);
      });

      fragment.appendChild(card);
    });

    const pager = this.pager.parentElement === this.resultsEl ? this.pager : null;
    this.resultsEl.insertBefore(fragment, pager);
  }

  updateSwatches() {
    this.contentEl.querySelectorAll(".iconsearch-obsidian-swatch").forEach((swatch) => {
      swatch.classList.toggle("is-active", swatch.dataset.color === this.color);
    });
  }

  setStatus(message, tone) {
    this.statusEl.textContent = message;
    this.statusEl.hidden = !message;
    this.statusEl.classList.toggle("is-error", tone === "error");
  }
}

class IconSearchSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "IconSearch" });

    new Setting(containerEl)
      .setName("Icon folder")
      .setDesc("Vault folder where styled SVG files are saved before they are embedded.")
      .addText((text) => {
        text
          .setPlaceholder("IconSearch Icons")
          .setValue(this.plugin.settings.iconFolder)
          .onChange(async (value) => {
            this.plugin.settings.iconFolder = sanitizeFolder(value || DEFAULT_SETTINGS.iconFolder);
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Default size")
      .setDesc("Default inserted icon size in pixels.")
      .addSlider((slider) => {
        slider
          .setLimits(24, 256, 4)
          .setValue(this.plugin.settings.defaultSize)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.defaultSize = clamp(value, 24, 256);
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Default color")
      .setDesc("Default SVG color. Use a hex color.")
      .addColorPicker((picker) => {
        picker.setValue(this.plugin.settings.defaultColor).onChange(async (value) => {
          this.plugin.settings.defaultColor = isSafeHex(value) ? value : DEFAULT_SETTINGS.defaultColor;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Commercial-safe only")
      .setDesc("Filter search results to icons marked legal-safe by default.")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.legalOnly).onChange(async (value) => {
          this.plugin.settings.legalOnly = value;
          await this.plugin.saveSettings();
        });
      });
  }
}

async function postDevice(action, body) {
  try {
    return await requestUrl({
      url: `${API_BASE}/api/device/${action}`,
      method: "POST",
      contentType: "application/json",
      body: JSON.stringify(body),
      throw: false,
    });
  } catch {
    throw new Error("Could not reach IconSearch. Check your connection and try again.");
  }
}

function deviceStartError(response) {
  if (response.status === 400) return "Obsidian sign-in is not active on this IconSearch server yet.";
  if (response.status === 429) return "Too many sign-in attempts. Wait a few minutes and try again.";
  if (response.status === 503) return "IconSearch sign-in is temporarily unavailable. Try again later.";
  return "Could not start sign-in. Try again.";
}

function createLabeledInput(labelText, type, placeholder) {
  const wrapper = createElement("label", "iconsearch-obsidian-field");
  const label = createElement("span", "", labelText);
  const input = document.createElement("input");
  input.type = type;
  if (placeholder) input.placeholder = placeholder;
  wrapper.append(label, input);
  return { wrapper, input };
}

function createLabeledSelect(labelText, options, selected) {
  const wrapper = createElement("label", "iconsearch-obsidian-field");
  const label = createElement("span", "", labelText);
  const input = createElement("select", "dropdown");
  setSelectOptions(input, options, selected);
  wrapper.append(label, input);
  return { wrapper, input };
}

function setSelectOptions(input, options, selected) {
  input.empty();
  options.forEach(([value, text]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = text;
    option.selected = value === selected;
    input.appendChild(option);
  });
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function hasDragType(event, type) {
  return Boolean(event.dataTransfer && Array.from(event.dataTransfer.types || []).includes(type));
}

function normalizeIcon(value) {
  if (!value || typeof value !== "object") return null;
  const name = stringFrom(value.name);
  const library = stringFrom(value.library);
  const svgUrl = normalizeUrl(value.svgUrl);
  if (!name || !library || !svgUrl) return null;

  const previewUrls = Array.isArray(value.previewUrls)
    ? value.previewUrls.map(normalizeUrl).filter(Boolean)
    : [];

  return {
    id: stringFrom(value.id) || `${library}-${name}`,
    name,
    displayName: formatIconTitle(stringFrom(value.displayName) || name),
    library,
    libraryName: stringFrom(value.libraryName) || formatIconTitle(library),
    license: stringFrom(value.license) || "license unknown",
    legalSafe: value.legalSafe === true,
    svgUrl: previewUrls[0] || svgUrl,
    previewUrls: previewUrls.length ? previewUrls : [svgUrl],
  };
}

function normalizeStyle(style) {
  return {
    size: clamp(Number(style?.size) || DEFAULT_SETTINGS.defaultSize, 24, 256),
    color: isSafeHex(style?.color) ? style.color : DEFAULT_SETTINGS.defaultColor,
  };
}

function styleSvg(svg, options) {
  const color = options.color;
  let next = svg;

  if (!/currentColor/i.test(next)) {
    next = next
      .replace(/\sfill=(["'])(?!none|transparent|url\()[^"']*\1/gi, ` fill="${color}"`)
      .replace(/\sstroke=(["'])(?!none|transparent|url\()[^"']*\1/gi, ` stroke="${color}"`);
  }

  const hasPaint = /\s(?:fill|stroke)=/i.test(next);
  next = next.replace(/<svg\b([^>]*)>/i, (match, attrs) => {
    let cleanAttrs = attrs
      .replace(/\swidth=(["'])[\s\S]*?\1/i, "")
      .replace(/\sheight=(["'])[\s\S]*?\1/i, "")
      .replace(/\scolor=(["'])[\s\S]*?\1/i, "")
      .trim();
    if (!/\sxmlns=/.test(` ${cleanAttrs}`)) {
      cleanAttrs += ' xmlns="http://www.w3.org/2000/svg"';
    }
    if (!hasPaint) {
      cleanAttrs += ` fill="${color}"`;
    }
    return `<svg ${cleanAttrs} width="${options.size}" height="${options.size}" color="${color}" role="img" aria-label="${escapeAttr(options.title)}">`;
  });

  return next;
}

function sanitizeSvg(svg) {
  return svg
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!doctype[\s\S]*?>/gi, "")
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi, "")
    .replace(/<a\b[\s\S]*?<\/a\s*>/gi, "")
    .replace(/\s(on[a-z]+)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(?:href|xlink:href)\s*=\s*(["'])\s*javascript:[\s\S]*?\1/gi, "")
    .trim();
}

function applyMask(element, icon) {
  const url = icon.svgUrl.replace(/"/g, "%22");
  element.style.webkitMask = `url("${url}") no-repeat center / contain`;
  element.style.mask = `url("${url}") no-repeat center / contain`;
}

function getPreviewSurface(color) {
  const hex = color.slice(1);
  const rgb = hex.length <= 4 ? [...hex.slice(0, 3)].map((digit) => digit.repeat(2)) : hex.slice(0, 6).match(/../g);
  const [red, green, blue] = rgb.map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance >= 0.179 ? "dark" : "light";
}

async function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
  }
}

function normalizeUrl(value) {
  const input = stringFrom(value).trim();
  if (!input) return "";
  let url;
  try {
    url = input.startsWith("/") ? new URL(input, API_BASE) : new URL(input);
  } catch {
    return "";
  }
  if (url.protocol !== "https:" || url.username || url.password) return "";
  if (url.origin === "https://iconsearch.info") url.hostname = "www.iconsearch.info";
  return url.href;
}

function sanitizeFolder(value) {
  const folder = stringFrom(value)
    .replace(/[\\:*?"<>|]/g, "")
    .replace(/^\/+|\/+$/g, "")
    .trim();
  return folder || DEFAULT_SETTINGS.iconFolder;
}

function slugify(value) {
  return stringFrom(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || "icon";
}

function formatIconTitle(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function stringFrom(value) {
  return typeof value === "string" ? value : "";
}

function numberFrom(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isSafeHex(value) {
  return /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(String(value || ""));
}
