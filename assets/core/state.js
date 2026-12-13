(() => {
  if (window.__TV_DRAW_PRO__) {
    window.__TV_DRAW_PRO__.toggle();
    return;
  }

  function startOverlay() {
    if (window.__TV_DRAW_PRO__) return;

  const STORAGE_KEY = "tv_draw_pro_v1";
  const UI_STORAGE_KEY = "tv_draw_ui_v1";
  const CONFIG_STORAGE_KEY = "tv_draw_cfg_v1";
  const PRESETS_STORAGE_KEY = "tv_draw_tool_presets_v1";
  const UI_FONT_STACK = "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, 'Segoe UI', sans-serif";

  function formatShortcutCombo(e) {
    const k = e.key;
    if (["Control", "Shift", "Alt", "Meta"].includes(k)) return null;
    const parts = [];
    if (e.ctrlKey) parts.push("Ctrl");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey) parts.push("Shift");
    if (e.metaKey) parts.push("Meta");
    parts.push(k.length === 1 ? k.toUpperCase() : k);
    return parts.join("+");
  }

  const DEFAULT_SHORTCUTS = {
    toggleMode: "Alt+Q",
    undo: "Ctrl+Z",
    redo: "Ctrl+Y",
    duplicate: "Ctrl+D",
    deleteSelected: "Delete",
    cancelDraw: "Escape",
    toggleStay: "",
    toggleMagnet: "",
    toggleLockAll: "",
    toggleHideAll: "",
    openSettings: "",
  };

  const GENERAL_SHORTCUT_IDS = Object.keys(DEFAULT_SHORTCUTS);

  const DEFAULT_CONFIG = {
    language: "en",
    autoStartExpanded: true,
    defaultMode: "overlay",
    color: "#2962ff",
    fillColor: "#2962ff",
    fillOpacity: 0.16,
    lineOpacity: 1.0,
    lineStyle: "solid",
    lineWidth: 2,
    rrRatio: 1.0,
    fontSize: 14,
    textColor: "#d1d4dc",
    boldText: false,
    extendLeft: false,
    extendRight: false,
    showMidline: true,
    showFibPrices: true,
    fibLevels: [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.786, 1],
    stayInDrawingMode: false,
    lockAll: false,
    showPriceLabels: true,
    blockTvAds: true,
    favorites: ["trend", "hline", "fibo", "box", "channel", "long", "short", "text"],
    shortcuts: { ...DEFAULT_SHORTCUTS },
  };

  const I18N = {};

  function tr(key) {
    const lang = state.config.language === "vi" ? "vi" : "en";
    return (I18N[lang] && I18N[lang][key]) || (I18N.en && I18N.en[key]) || key;
  }

  function trTool(id) {
    const k = `tool_${id}`;
    const v = tr(k);
    return v !== k ? v : (TOOL_NAMES[id] || id);
  }

  function loadConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONFIG_STORAGE_KEY) || "{}");
      const cfg = Object.assign({}, DEFAULT_CONFIG, saved);
      cfg.shortcuts = Object.assign({}, DEFAULT_SHORTCUTS, saved.shortcuts || {});
      cfg.stayInDrawingMode = false;
      return cfg;
    } catch {
      return { ...DEFAULT_CONFIG, shortcuts: { ...DEFAULT_SHORTCUTS } };
    }
  }

  function saveConfig() {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(state.config));
    } catch {}
  }

  function loadUiState() {
    try {
      return JSON.parse(localStorage.getItem(UI_STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveUiState(patch) {
    try {
      const cur = loadUiState();
      localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(Object.assign(cur, patch)));
    } catch {}
  }

  const state = {
    visible: true,
    nativeTvMode: loadConfig().defaultMode === "tv",
    drawingsHidden: false,
    magnet: false,
    tool: "cursor",
    config: loadConfig(),
    toolPresets: {},
    ticker: "DEFAULT",
    timeframe: "",
    tfMinutes: null,
    db: {},
    history: {},
    redoStack: {},
    selectedId: null,
    selectedIds: new Set(),
    selectBox: null,
    hoverId: null,
    drag: null,
    draft: null,
    pathDraft: null,
    replay: {
      active: false,
      picking: false,
      playing: false,
      cutTime: null,
      hoverIdx: null,
      speedIdx: 1,
      hideIndicators: true,
      timer: null,
    },
  };

  if (state.config.blockTvAds !== false) {
    try { localStorage.setItem("forcefeaturetoggle.tvd_paid_only_access", "false"); } catch {}
  }

  function loadDb() {
    try {
      const disk = window.__TV_DRAW_DISK_SEED__;
      const local = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      state.db = Object.assign({}, disk || {}, local || {});
    } catch {
      state.db = {};
    }
  }

  function pushHistory(customSnap) {
    const t = state.ticker;
    if (!state.history[t]) state.history[t] = [];
    const snap = customSnap || JSON.stringify(getShapes());
    const h = state.history[t];
    if (h.length && h[h.length - 1] === snap) return;
    h.push(snap);
    if (h.length > 60) h.shift();
    state.redoStack[t] = [];
  }

  function applyHistorySnapshot(snap) {
    try {
      const parsed = JSON.parse(snap);
      if (!Array.isArray(parsed)) return;
      state.db[state.ticker] = parsed;
      const validIds = new Set(parsed.map((s) => s.id));
      if (state.selectedId && !validIds.has(state.selectedId)) state.selectedId = null;
      state.selectedIds = new Set(Array.from(state.selectedIds).filter((id) => validIds.has(id)));
      saveDb();
      if (typeof refreshStatus === "function") refreshStatus();
      if (typeof refreshPropBar === "function") refreshPropBar();
    } catch {}
  }

  function undoAction() {
    const t = state.ticker;
    const h = state.history[t];
    if (!h || !h.length) return false;
    if (!state.redoStack[t]) state.redoStack[t] = [];
    state.redoStack[t].push(JSON.stringify(getShapes()));
    applyHistorySnapshot(h.pop());
    nllLog(`Undo (${getShapes().length} shapes)`);
    return true;
  }

  function redoAction() {
    const t = state.ticker;
    const r = state.redoStack[t];
    if (!r || !r.length) return false;
    if (!state.history[t]) state.history[t] = [];
    state.history[t].push(JSON.stringify(getShapes()));
    applyHistorySnapshot(r.pop());
    nllLog(`Redo (${getShapes().length} shapes)`);
    return true;
  }

  function mapTvLineStyle(v) {
    if (v === 1 || v === "dot") return "dot";
    if (v === 2 || v === "dash") return "dash";
    if (v === 0 || v === "solid") return "solid";
    return null;
  }

  function parseRgba(c) {
    if (typeof c !== "string") return null;
    const m = c.trim().match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)$/i);
    if (!m) return null;
    return { rgb: `rgb(${m[1]}, ${m[2]}, ${m[3]})`, alpha: Math.max(0, Math.min(1, parseFloat(m[4]))) };
  }

  function hasRgbaAlphaZero(c) {
    const p = parseRgba(c);
    return p ? p.alpha === 0 : false;
  }

  function tvPropsToOverlayProps(obj, toolId) {
    if (!obj || typeof obj !== "object") return null;
    const p = {};
    const mainCol = obj.linecolor || obj.lineColor || obj.color || obj.borderColor || obj.bordercolor || obj.markerColor || obj.plateColor || obj.flagColor;
    if (mainCol) p.color = mainCol;
    const bgCol = obj.backgroundColor || obj.fillColor;
    const bgRgba = parseRgba(bgCol);
    if (bgCol) p.fillColor = bgRgba ? bgRgba.rgb : bgCol;
    if (typeof obj.fillBackground === "boolean") p.showFill = obj.fillBackground;
    else if (typeof obj.drawBackground === "boolean") p.showFill = obj.drawBackground;
    if (obj.fillBackground === false || obj.drawBackground === false) p.fillOpacity = 0;
    else if (bgRgba) p.fillOpacity = bgRgba.alpha;
    else if (typeof obj.backgroundTransparency === "number") p.fillOpacity = Math.max(0, Math.min(1, 1 - obj.backgroundTransparency / 100));
    else if (typeof obj.transparency === "number") p.fillOpacity = Math.max(0, Math.min(1, 1 - obj.transparency / 100));
    else if (obj.fillBackground === true || obj.drawBackground === true) p.fillOpacity = bgCol === "#ffffff" ? 1 : 0.2;
    if (typeof obj.showBorder === "boolean") {
      p.showBorder = obj.showBorder;
      p.lineOpacity = obj.showBorder ? 1 : 0;
    } else if (typeof obj.drawBorder === "boolean") {
      p.showBorder = obj.drawBorder;
      p.lineOpacity = obj.drawBorder ? 1 : 0;
    } else if (hasRgbaAlphaZero(mainCol)) {
      p.showBorder = false;
      p.lineOpacity = 0;
    } else if (mainCol) {
      p.showBorder = true;
      p.lineOpacity = 1;
    }
    const lw = typeof obj.linewidth === "number" ? obj.linewidth : obj.borderWidth;
    if (typeof lw === "number") p.lineWidth = Math.max(1, Math.min(4, lw));
    const ls = mapTvLineStyle(obj.linestyle !== undefined ? obj.linestyle : obj.borderStyle);
    if (ls) p.lineStyle = ls;
    if (typeof obj.extendLeft === "boolean") p.extendLeft = obj.extendLeft;
    if (typeof obj.extendRight === "boolean") p.extendRight = obj.extendRight;
    if (obj.middleLine && typeof obj.middleLine === "object") {
      if (typeof obj.middleLine.showLine === "boolean") p.showMidline = obj.middleLine.showLine;
      if (obj.middleLine.lineColor) p.midlineColor = obj.middleLine.lineColor;
      if (typeof obj.middleLine.lineWidth === "number") p.midlineWidth = obj.middleLine.lineWidth;
      const ms = mapTvLineStyle(obj.middleLine.lineStyle);
      if (ms) p.midlineStyle = ms;
    } else {
      if (typeof obj.showMidline === "boolean") p.showMidline = obj.showMidline;
      else if (typeof obj.middleLine === "boolean") p.showMidline = obj.middleLine;
      if (obj.midlineColor || obj.middleLineColor) p.midlineColor = obj.midlineColor || obj.middleLineColor;
      const mw = obj.midlineWidth ?? obj.middleLineWidth;
      if (typeof mw === "number") p.midlineWidth = mw;
      const ms = mapTvLineStyle(obj.midlineStyle !== undefined ? obj.midlineStyle : obj.middleLineStyle);
      if (ms) p.midlineStyle = ms;
    }
    if (typeof obj.text === "string") p.text = obj.text;
    if (typeof obj.showLabel === "boolean") p.showLabel = obj.showLabel;
    const fs = typeof obj.fontsize === "number" ? obj.fontsize : obj.fontSize;
    if (typeof fs === "number") p.fontSize = fs;
    if (typeof obj.bold === "boolean") p.boldText = obj.bold;
    if (typeof obj.italic === "boolean") p.italicText = obj.italic;
    if (obj.textcolor || obj.textColor || (["text", "callout", "comment", "pricelabel"].includes(toolId) ? obj.color : null)) {
      p.textColor = obj.textcolor || obj.textColor || obj.color;
    }
    if (obj.horzLabelsAlign || obj.textAlign || obj.horzAlign) p.textAlign = obj.horzLabelsAlign || obj.textAlign || obj.horzAlign;
    if (obj.vertLabelsAlign || obj.textVAlign) p.textVAlign = obj.vertLabelsAlign || obj.textVAlign;
    if (obj.borderColor || obj.bordercolor) p.borderColor = obj.borderColor || obj.bordercolor;
    if (obj.priceLabelBackgroundColor) p.priceLabelBackgroundColor = obj.priceLabelBackgroundColor;
    if (obj.priceLabelTextColor) p.priceLabelTextColor = obj.priceLabelTextColor;
    if (typeof obj.rowsCount === "number") p.rowsCount = obj.rowsCount;
    if (typeof obj.colsCount === "number") p.colsCount = obj.colsCount;
    if (Array.isArray(obj.cells)) p.cells = obj.cells;
    if (Array.isArray(obj.columnWidths)) p.columnWidths = obj.columnWidths;
    if (Array.isArray(obj.rowHeights)) p.rowHeights = obj.rowHeights;
    if (typeof obj.emoji === "string") p.emoji = obj.emoji;
    if (toolId === "fibo" || toolId === "fibext") {
      if (typeof obj.showPrices === "boolean") p.showFibPrices = obj.showPrices;
      if (typeof obj.showCoeffs === "boolean") p.showFibLevels = obj.showCoeffs;
      if (typeof obj.reverse === "boolean") p.fibReverse = obj.reverse;
      if (typeof obj.extendLines === "boolean") p.extendRight = obj.extendLines;
      if (typeof obj.extendLinesLeft === "boolean") p.extendLeft = obj.extendLinesLeft;
      if (obj.horzLabelsAlign) p.fibLabelAlign = obj.horzLabelsAlign;
      if (obj.trendline && typeof obj.trendline === "object") {
        if (typeof obj.trendline.visible === "boolean") p.showFibTrendline = obj.trendline.visible;
        if (obj.trendline.color) p.fibTrendColor = obj.trendline.color;
        const ts = mapTvLineStyle(obj.trendline.linestyle);
        if (ts) p.fibTrendStyle = ts;
      }
      const lvls = [];
      const cols = {};
      for (let i = 1; i <= 24; i++) {
        const lv = obj[`level${i}`];
        if (lv && typeof lv === "object" && typeof lv.coeff === "number" && lv.visible) {
          lvls.push(lv.coeff);
          if (lv.color) cols[String(lv.coeff)] = lv.color;
        }
      }
      if (lvls.length) {
        p.fibLevels = lvls;
        if (Object.keys(cols).length) p.fibColors = cols;
      }
    }
    if (toolId === "gannbox") {
      if (typeof obj.reverse === "boolean") p.gannReverse = obj.reverse;
      if (typeof obj.showLeftLabels === "boolean") p.gannLeftLabels = obj.showLeftLabels;
      if (typeof obj.showRightLabels === "boolean") p.gannRightLabels = obj.showRightLabels;
      if (typeof obj.showTopLabels === "boolean") p.gannTopLabels = obj.showTopLabels;
      if (typeof obj.showBottomLabels === "boolean") p.gannBottomLabels = obj.showBottomLabels;
      if (typeof obj.fillHorzBackground === "boolean") p.gannPriceBg = obj.fillHorzBackground;
      if (typeof obj.horzTransparency === "number") p.gannPriceBgOpacity = Math.max(0, Math.min(1, 1 - obj.horzTransparency / 100));
      if (typeof obj.fillVertBackground === "boolean") p.gannTimeBg = obj.fillVertBackground;
      if (typeof obj.vertTransparency === "number") p.gannTimeBgOpacity = Math.max(0, Math.min(1, 1 - obj.vertTransparency / 100));
      if (obj.fans && typeof obj.fans === "object") {
        if (typeof obj.fans.visible === "boolean") p.gannAngles = obj.fans.visible;
        if (obj.fans.color) p.gannAnglesColor = obj.fans.color;
      }
      if (typeof obj.useOneColor === "boolean") p.gannOneColor = obj.useOneColor;
      if (obj.oneColor) p.gannOneColorVal = obj.oneColor;
      const pl = [];
      const pc = {};
      for (let i = 1; i <= 24; i++) {
        const lv = obj[`hlevel${i}`];
        if (lv && typeof lv.coeff === "number" && lv.visible) {
          pl.push(lv.coeff);
          if (lv.color) pc[String(lv.coeff)] = lv.color;
        }
      }
      if (Array.isArray(obj.priceLevels)) {
        for (const lv of obj.priceLevels) {
          if (lv && typeof lv.coeff === "number" && lv.visible !== false) {
            pl.push(lv.coeff);
            if (lv.color) pc[String(lv.coeff)] = lv.color;
          }
        }
      }
      if (pl.length) {
        p.gannPriceLevels = pl;
        if (Object.keys(pc).length) p.gannPriceColors = pc;
      }
      const tl = [];
      const tc = {};
      for (let i = 1; i <= 24; i++) {
        const lv = obj[`vlevel${i}`];
        if (lv && typeof lv.coeff === "number" && lv.visible) {
          tl.push(lv.coeff);
          if (lv.color) tc[String(lv.coeff)] = lv.color;
        }
      }
      if (Array.isArray(obj.timeLevels)) {
        for (const lv of obj.timeLevels) {
          if (lv && typeof lv.coeff === "number" && lv.visible !== false) {
            tl.push(lv.coeff);
            if (lv.color) tc[String(lv.coeff)] = lv.color;
          }
        }
      }
      if (tl.length) {
        p.gannTimeLevels = tl;
        if (Object.keys(tc).length) p.gannTimeColors = tc;
      }
    }
    return Object.keys(p).length ? p : null;
  }

  function nllLog(msg) {
    try {
      if (typeof window.tvDrawLog === "function") window.tvDrawLog(String(msg));
    } catch {}
  }

  function saveCloudTemplate(toolId, name, content) {
    if (!toolId || !name || !content || typeof content !== "object") {
      nllLog(`Template skipped (${toolId}/${name}): invalid content (${typeof content})`);
      return false;
    }
    const mapped = tvPropsToOverlayProps(content, toolId);
    if (!mapped) {
      nllLog(`Template skipped (${toolId}/${name}): raw=${JSON.stringify(content).slice(0, 160)}`);
      return false;
    }
    let existing = {};
    try {
      existing = JSON.parse(localStorage.getItem("tv_draw_templates_v1") || "{}");
    } catch {}
    if (!existing[toolId]) existing[toolId] = {};
    const isNew = !existing[toolId][name];
    existing[toolId][name] = mapped;
    try {
      localStorage.setItem("tv_draw_templates_v1", JSON.stringify(existing));
    } catch {}
    if (isNew) nllLog(`Synced TV template: ${toolId} / ${name}`);
    return true;
  }

  (function installTvCloudTemplateHook() {
    if (window.__nllFetchHooked) return;
    window.__nllFetchHooked = true;
    const origFetch = typeof window.fetch === "function" ? window.fetch.bind(window) : null;
    const fetchedKeys = new Set();
    let lastAuthHeader = "";
    let lastBaseOrigin = `${location.origin}/drawing-templates/`;
    let lastClient = "tradingview.com";
    let lastUser = "";
    let usePathApi = true;

    const TV_REVERSE_TOOL_MAP = {
      trend: "LineToolTrendLine",
      ray: "LineToolRay",
      ext: "LineToolExtended",
      arrow: "LineToolArrow",
      hline: "LineToolHorzLine",
      hray: "LineToolHorzRay",
      vline: "LineToolVertLine",
      cross: "LineToolCrossLine",
      fibo: "LineToolFibRetracement",
      fibext: "LineToolTrendBasedFibExtension",
      fibchannel: "LineToolFibChannel",
      fibfan: "LineToolFibSpeedResistanceFan",
      fibarcs: "LineToolFibSpeedResistanceArcs",
      fibcircles: "LineToolFibCircles",
      fibspiral: "LineToolFibSpiral",
      fibwedge: "LineToolFibWedge",
      fibtimeext: "LineToolTrendBasedFibTime",
      pitchfan: "LineToolPitchfan",
      sineline: "LineToolSineLine",
      timecycles: "LineToolTimeCycles",
      cyclic: "LineToolCircleLines",
      xabcd: "LineTool5PointsPattern",
      cypher: "LineToolCypherPattern",
      abcd: "LineToolABCD",
      headshoulders: "LineToolHeadAndShoulders",
      threedrives: "LineToolThreeDrivers",
      elliott12345: "LineToolElliottImpulse",
      elliottabc: "LineToolElliottCorrection",
      elliottabcde: "LineToolElliottTriangle",
      elliottwxy: "LineToolElliottDoubleCombo",
      elliottwxyxz: "LineToolElliottTripleCombo",
      sector: "LineToolSector",
      anchoredvwap: "LineToolAnchoredVWAP",
      barspattern: "LineToolBarsPattern",
      ghostfeed: "LineToolGhostFeed",
      forecast: "LineToolForecast",
      frvp: "LineToolFixedRangeVolumeProfile",
      anchoredvp: "LineToolAnchoredVolumeProfile",
      box: "LineToolRectangle",
      channel: "LineToolParallelChannel",
      flatchannel: "LineToolFlatBottom",
      disjointchannel: "LineToolDisjointAngle",
      regression: "LineToolRegressionTrend",
      pitchfork: "LineToolPitchfork",
      schiff: "LineToolSchiffPitchfork",
      modschiff: "LineToolSchiffPitchfork2",
      inside: "LineToolInsidePitchfork",
      gannbox: "LineToolGannSquare",
      gannfixed: "LineToolGannFixed",
      gannsquare: "LineToolGannComplex",
      gannfan: "LineToolGannFan",
      long: "LineToolRiskRewardLong",
      short: "LineToolRiskRewardShort",
      measure: "LineToolPriceRange",
      daterange: "LineToolDateRange",
      datepricerange: "LineToolDateAndPriceRange",
      brush: "LineToolBrush",
      path: "LineToolPath",
      text: "LineToolText",
    };

    function extractAuthFromHeaders(headers) {
      if (!headers) return "";
      if (typeof Headers !== "undefined" && headers instanceof Headers) {
        return headers.get("authorization") || "";
      }
      if (Array.isArray(headers)) {
        for (const pair of headers) {
          if (pair && pair[0] && String(pair[0]).toLowerCase() === "authorization" && pair[1]) {
            return String(pair[1]);
          }
        }
        return "";
      }
      return headers.Authorization || headers.authorization || "";
    }

    function detectAuthHeader() {
      return lastAuthHeader || "";
    }

    function parseTemplateUrl(reqUrl) {
      const u = new URL(reqUrl, location.origin);
      const pluralIdx = u.pathname.indexOf("/drawing-templates/");
      const singularIdx = u.pathname.indexOf("/drawing-template/");
      const marker = pluralIdx !== -1 ? "/drawing-templates/" : singularIdx !== -1 ? "/drawing-template/" : "";
      const idx = pluralIdx !== -1 ? pluralIdx : singularIdx;
      if (idx !== -1) {
        const prefix = u.pathname.slice(0, idx + marker.length);
        const rest = u.pathname.slice(idx + marker.length);
        const parts = rest.split("/").filter(Boolean);
        return {
          u,
          isPath: true,
          baseOrigin: `${u.origin}/drawing-templates/`,
          itemOrigin: `${u.origin}/drawing-template/`,
          tvTool: decodeURIComponent(parts[0] || ""),
          tplName: decodeURIComponent(u.searchParams.get("templateName") || u.searchParams.get("name") || parts[1] || ""),
        };
      }
      return {
        u,
        isPath: false,
        baseOrigin: `${u.origin}${u.pathname}`,
        itemOrigin: `${u.origin}${u.pathname}`,
        tvTool: u.searchParams.get("tool") || "",
        tplName: u.searchParams.get("templateName") || u.searchParams.get("name") || "",
      };
    }

    function captureStorageParams(reqUrl) {
      try {
        const u = new URL(reqUrl, location.origin);
        if (u.hostname.includes("charts-storage") || u.pathname.includes("charts-storage")) {
          if (u.searchParams.get("client")) lastClient = u.searchParams.get("client");
          if (u.searchParams.get("user")) lastUser = u.searchParams.get("user");
        }
        if (u.pathname.includes("/drawing-templates/")) {
          const parsed = parseTemplateUrl(reqUrl);
          lastBaseOrigin = parsed.baseOrigin;
          usePathApi = true;
        } else if (u.pathname.includes("drawing_templates")) {
          lastBaseOrigin = `${u.origin}${u.pathname}`;
          usePathApi = false;
        }
      } catch {}
    }

    function fetchJsonWithAuth(url) {
      if (!origFetch) return Promise.resolve({ ok: false, status: 0, data: null });
      const auth = detectAuthHeader();
      const opts = auth ? { credentials: "include", headers: { Authorization: auth } } : { credentials: "include" };
      return origFetch(url, opts)
        .catch((err) => {
          if (auth) return origFetch(url, { credentials: "include" });
          throw err;
        })
        .then(async (r) => {
          if (!r) return { ok: false, status: 0, data: null };
          if (!r.ok) return { ok: false, status: r.status, data: null };
          const data = await r.json().catch(() => null);
          return { ok: true, status: r.status, data };
        });
    }

    function handleTemplatePayload(reqUrl, data) {
      try {
        const parsed = parseTemplateUrl(reqUrl);
        captureStorageParams(reqUrl);
        const { u, isPath, tvTool, tplName } = parsed;
        const toolId = mapTvToolId(tvTool);
        if (!toolId) return;
        let payload = data && data.data !== undefined ? data.data : data;
        if (payload && !Array.isArray(payload) && typeof payload === "object") {
          if (Array.isArray(payload.results)) payload = payload.results;
          else if (Array.isArray(payload.templates)) payload = payload.templates;
          else if (Array.isArray(payload.items)) payload = payload.items;
        }
        if (tplName && payload && typeof payload === "object" && !Array.isArray(payload)) {
          let parsedContent = payload.content || payload.template || payload;
          if (typeof parsedContent === "string") {
            try { parsedContent = JSON.parse(parsedContent); } catch {}
          }
          saveCloudTemplate(toolId, tplName, parsedContent);
        } else if (Array.isArray(payload)) {
          for (const item of payload) {
            const name = typeof item === "string" ? item : item && (item.name || item.title);
            if (!name) continue;
            if (item && typeof item === "object" && (item.content || item.template)) {
              let c = item.content || item.template;
              if (typeof c === "string") {
                try { c = JSON.parse(c); } catch {}
              }
              if (saveCloudTemplate(toolId, name, c)) continue;
            }
            const cacheKey = `${toolId}::${name}`;
            if (fetchedKeys.has(cacheKey)) continue;
            fetchedKeys.add(cacheKey);
            let itemUrlStr;
            if (isPath) {
              itemUrlStr = `${parsed.itemOrigin}${encodeURIComponent(tvTool)}/?templateName=${encodeURIComponent(name)}`;
            } else {
              const itemUrl = new URL(u.toString());
              itemUrl.searchParams.set("name", name);
              itemUrlStr = itemUrl.toString();
            }
            fetchJsonWithAuth(itemUrlStr)
              .then((res) => {
                if (!res || !res.ok || !res.data) {
                  nllLog(`Template item (${toolId}/${name}): HTTP ${res ? res.status : 0}`);
                  return;
                }
                const d = res.data;
                const inner = d && d.data !== undefined ? d.data : d;
                let c = inner && (inner.content || inner.template) ? (inner.content || inner.template) : inner;
                if (typeof c === "string") {
                  try { c = JSON.parse(c); } catch {}
                }
                if (!c || (typeof c === "object" && !Object.keys(c).length)) return;
                saveCloudTemplate(toolId, name, c);
              })
              .catch((err) => {
                nllLog(`Template item (${toolId}/${name}) err: ${err && err.message ? err.message : err}`);
              });
          }
        } else if (payload && typeof payload === "object") {
          for (const [k, v] of Object.entries(payload)) {
            if (k === "status" || k === "ok" || k === "code") continue;
            let c = v && typeof v === "object" && (v.content || v.template) ? (v.content || v.template) : v;
            if (typeof c === "string") {
              try { c = JSON.parse(c); } catch {}
            }
            if (c && typeof c === "object") {
              saveCloudTemplate(toolId, k, c);
            }
          }
        }
      } catch {}
    }

    function isTplUrl(url) {
      const l = String(url || "").toLowerCase();
      return l.includes("/drawing-template/") || l.includes("/drawing-templates/") || l.includes("drawing_templates");
    }

    function detectTvUserId() {
      if (lastUser) return lastUser;
      try {
        if (window.user && window.user.id) return String(window.user.id);
        if (window.initData && window.initData.user && window.initData.user.id) return String(window.initData.user.id);
        if (window.TV && window.TV.user && window.TV.user.id) return String(window.TV.user.id);
      } catch {}
      return "";
    }

    window.__nllSyncCloudTemplates = function (toolId) {
      const tvTool = TV_REVERSE_TOOL_MAP[toolId];
      if (!tvTool) return Promise.resolve(false);
      let syncUrl;
      if (usePathApi) {
        syncUrl = `${lastBaseOrigin}${encodeURIComponent(tvTool)}/`;
      } else {
        const uid = detectTvUserId();
        if (!uid) {
          nllLog(`Template sync (${toolId}): waiting for TV template request (no user ID yet)`);
          return Promise.resolve(false);
        }
        const u = new URL(lastBaseOrigin);
        u.searchParams.set("client", lastClient);
        u.searchParams.set("user", uid);
        u.searchParams.set("tool", tvTool);
        syncUrl = u.toString();
      }
      return fetchJsonWithAuth(syncUrl)
        .then((res) => {
          if (!res || !res.ok || !res.data) {
            const code = res && res.status ? `HTTP ${res.status}` : "empty/blocked";
            nllLog(`Template sync (${toolId}): ${code}`);
            return false;
          }
          handleTemplatePayload(syncUrl, res.data);
          return true;
        })
        .catch((e) => {
          nllLog(`Template sync (${toolId}) error: ${e && e.message ? e.message : e}`);
          return false;
        });
    };

    const seenNetUrls = new Set();
    const seenTvShapes = new Map();
    function logNativeTvShapes() {
      try {
        const api = window.TradingViewApi;
        const chart = api && typeof api.activeChart === "function" ? api.activeChart() : null;
        if (!chart || typeof chart.getAllShapes !== "function" || typeof chart.getShapeById !== "function") return;
        for (const item of chart.getAllShapes() || []) {
          if (!item || !item.id) continue;
          const sh = chart.getShapeById(item.id);
          const props = sh && typeof sh.getProperties === "function" ? sh.getProperties() : null;
          const pts = sh && typeof sh.getPoints === "function" ? sh.getPoints() : null;
          const sig = JSON.stringify({ n: item.name, pts, props });
          if (seenTvShapes.get(item.id) === sig) continue;
          seenTvShapes.set(item.id, sig);
          nllLog(`TV native [${item.name}] pts=${pts ? pts.length : 0} props=${JSON.stringify(props || {}).slice(0, 4000)}`);
        }
      } catch {}
    }
    if (origFetch) {
      window.fetch = function (input, init) {
        const reqUrl = typeof input === "string" ? input : (input && input.url) || "";
        const method = ((init && init.method) || (typeof Request !== "undefined" && input instanceof Request && input.method) || "GET").toUpperCase();
        captureStorageParams(reqUrl);
        const auth =
          extractAuthFromHeaders(init && init.headers) ||
          (typeof Request !== "undefined" && input instanceof Request ? extractAuthFromHeaders(input.headers) : "");
        if (auth) lastAuthHeader = auth;
        const p = origFetch(input, init);
        if (method === "PUT" && reqUrl.includes("/sources")) {
          setTimeout(logNativeTvShapes, 250);
        }
        if (isTplUrl(reqUrl)) {
          const shortUrl = reqUrl.slice(0, 160);
          if (!seenNetUrls.has(shortUrl)) {
            seenNetUrls.add(shortUrl);
            nllLog(`TV fetch (${method}): ${shortUrl}`);
          }
          p.then((resp) => {
            if (!resp || !resp.ok) {
              nllLog(`TV fetch HTTP ${resp ? resp.status : "err"} (${shortUrl})`);
              return;
            }
            resp.clone().json().then((data) => handleTemplatePayload(reqUrl, data)).catch(() => {});
          }).catch(() => {});
        }
        return p;
      };
    }

    const origOpen = XMLHttpRequest.prototype.open;
    const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this.__nllMethod = String(method || "GET").toUpperCase();
      this.__nllUrl = typeof url === "string" ? url : "";
      captureStorageParams(this.__nllUrl);
      return origOpen.apply(this, [method, url, ...rest]);
    };
    XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
      if (String(k).toLowerCase() === "authorization" && v) lastAuthHeader = String(v);
      return origSetHeader.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function (...args) {
      if (this.__nllUrl && isTplUrl(this.__nllUrl)) {
        const shortUrl = this.__nllUrl.slice(0, 160);
        if (!seenNetUrls.has(shortUrl)) {
          seenNetUrls.add(shortUrl);
          nllLog(`TV XHR (${this.__nllMethod || "GET"}): ${shortUrl}`);
        }
        this.addEventListener("load", function () {
          try {
            if (this.status >= 200 && this.status < 300 && this.responseText) {
              handleTemplatePayload(this.__nllUrl, JSON.parse(this.responseText));
            } else {
              nllLog(`TV XHR HTTP ${this.status} (${shortUrl})`);
            }
          } catch {}
        });
      }
      return origSend.apply(this, args);
    };

    if (window === window.top && location.pathname.includes("/chart")) {
      setTimeout(() => {
        const autoTools = ["trend", "box", "fibo", "gannbox", "fibext", "hline", "hray", "ray", "ext", "arrow", "channel", "long", "short", "text"];
        let idx = 0;
        const step = () => {
          if (idx >= autoTools.length) return;
          const tid = autoTools[idx++];
          window.__nllSyncCloudTemplates(tid).finally(() => {
            setTimeout(step, 160);
          });
        };
        step();
      }, 2500);
    }
  })();

  function syncTvTemplates() {
    let added = 0;
    let existing = {};
    try {
      existing = JSON.parse(localStorage.getItem("tv_draw_templates_v1") || "{}");
    } catch {}
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const kl = k.toLowerCase();
        if (!kl.includes("template")) continue;
        if (kl === "tv_draw_templates_v1") continue;
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        let parsed = null;
        try { parsed = JSON.parse(raw); } catch { continue; }
        if (!parsed || typeof parsed !== "object") continue;
        const keyTool = mapTvToolId(k);
        const entries = Array.isArray(parsed)
          ? parsed.map((it) => [it?.name, it?.content || it?.properties || it, mapTvToolId(it?.tool || it?.type || k)])
          : Object.entries(parsed).map(([name, val]) => [name, val?.content || val?.properties || val, mapTvToolId(val?.tool || val?.type || k)]);
        for (const [name, content, tid] of entries) {
          const toolId = tid || keyTool;
          if (!name || !toolId || !content || typeof content !== "object") continue;
          const mapped = tvPropsToOverlayProps(content, toolId);
          if (!mapped) continue;
          if (!existing[toolId]) existing[toolId] = {};
          if (!existing[toolId][name]) {
            existing[toolId][name] = mapped;
            added++;
          }
        }
      }
      if (added > 0) {
        localStorage.setItem("tv_draw_templates_v1", JSON.stringify(existing));
      }
    } catch {}
    return added;
  }

  function syncTvPresets() {
    const TV_TOOL_MAP = {
      trendline: "trend",
      ray: "ray",
      extended: "ext",
      arrow: "arrow",
      horzline: "hline",
      horzray: "hray",
      vertline: "vline",
      crossline: "cross",
      fibretracement: "fibo",
      rectangle: "box",
      parallelchannel: "channel",
      riskrewardlong: "long",
      riskrewardshort: "short",
      pricerange: "measure",
      brush: "brush",
      path: "path",
      polyline: "polyline",
      curve: "curve",
      doublecurve: "doublecurve",
      arc: "arc",
      rotatedrectangle: "rotatedrect",
      text: "text",
    };

    const presets = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const kl = k.toLowerCase();
        for (const [tvKey, toolId] of Object.entries(TV_TOOL_MAP)) {
          if (!kl.includes(tvKey)) continue;
          const raw = localStorage.getItem(k);
          if (!raw) continue;
          try {
            const obj = JSON.parse(raw);
            const mapped = tvPropsToOverlayProps(obj, toolId);
            if (mapped) {
              presets[toolId] = Object.assign(presets[toolId] || {}, mapped);
            }
          } catch {}
        }
      }
    } catch {}
    let savedPresets = {};
    try {
      savedPresets = JSON.parse(localStorage.getItem(PRESETS_STORAGE_KEY) || "{}");
    } catch {}
    state.toolPresets = Object.assign({}, presets, savedPresets);
    syncTvTemplates();
    return Object.keys(state.toolPresets).length;
  }

  function mapTvToolId(raw) {
    const s = String(raw || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!s) return null;
    if (s.includes("infoline")) return "infoline";
    if (s.includes("trendangle")) return "trendangle";
    if (s.includes("horzray") || s.includes("horizontalray")) return "hray";
    if (s.includes("horzline") || s.includes("horizontalline")) return "hline";
    if (s.includes("vertline") || s.includes("verticalline")) return "vline";
    if (s.includes("crossline")) return "cross";
    if (s.includes("extended") || s === "linetoolextended") return "ext";
    if (s.includes("linetoolray") || s === "ray") return "ray";
    if (s.includes("trendline")) return "trend";
    if (s.includes("flattop") || s.includes("flatbottom") || s.includes("flatchannel")) return "flatchannel";
    if (s.includes("disjoint")) return "disjointchannel";
    if (s.includes("regression")) return "regression";
    if (s.includes("parallelchannel")) return "channel";
    if (s.includes("modifiedschiff") || s.includes("schiffpitchfork2") || s.includes("modschiff")) return "modschiff";
    if (s.includes("insidepitchfork") || s === "inside") return "inside";
    if (s.includes("schiff")) return "schiff";
    if (s.includes("pitchfork")) return "pitchfork";
    if (s.includes("fibextension") || s.includes("trendbasedfibextension")) return "fibext";
    if (s.includes("trendbasedfibtime") || s.includes("fibtimeext")) return "fibtimeext";
    if (s.includes("fibspiral")) return "fibspiral";
    if (s.includes("fibwedge")) return "fibwedge";
    if (s.includes("fibchannel")) return "fibchannel";
    if (s.includes("fibspeedresistancefan")) return "fibfan";
    if (s.includes("fibspeedresistancearcs")) return "fibarcs";
    if (s.includes("fibcircles")) return "fibcircles";
    if (s.includes("pitchfan")) return "pitchfan";
    if (s.includes("sineline")) return "sineline";
    if (s.includes("timecycles")) return "timecycles";
    if (s.includes("fibtimezone")) return "fibtime";
    if (s.includes("fib")) return "fibo";
    if (s.includes("gannfan")) return "gannfan";
    if (s.includes("gannfixed")) return "gannfixed";
    if (s.includes("ganncomplex")) return "gannsquare";
    if (s.includes("gann")) return "gannbox";
    if (s.includes("cyclic") || s.includes("circlelines")) return "cyclic";
    if (s.includes("xabcd") || s.includes("5pointspattern")) return "xabcd";
    if (s.includes("cypher")) return "cypher";
    if (s.includes("abcd")) return "abcd";
    if (s.includes("headandshoulders")) return "headshoulders";
    if (s.includes("threedrives") || s.includes("threedrivers") || s.includes("3divers")) return "threedrives";
    if (s.includes("elliottimpulse")) return "elliott12345";
    if (s.includes("elliottcorrection")) return "elliottabc";
    if (s.includes("elliotttriangle")) return "elliottabcde";
    if (s.includes("elliottdouble")) return "elliottwxy";
    if (s.includes("elliotttriple")) return "elliottwxyxz";
    if (s.includes("sector")) return "sector";
    if (s.includes("anchoredvwap")) return "anchoredvwap";
    if (s.includes("barspattern")) return "barspattern";
    if (s.includes("ghostfeed")) return "ghostfeed";
    if (s.includes("forecast")) return "forecast";
    if (s.includes("fixedrangevolumeprofile")) return "frvp";
    if (s.includes("anchoredvolumeprofile") || s.includes("volumeprofile")) return "anchoredvp";
    if (s.includes("elliott") || s.includes("pattern")) return "pattern";
    if (s.includes("longposition") || s.includes("riskrewardlong")) return "long";
    if (s.includes("shortposition") || s.includes("riskrewardshort")) return "short";
    if (s.includes("dateandprice")) return "datepricerange";
    if (s.includes("daterange")) return "daterange";
    if (s.includes("pricerange") || s.includes("measure")) return "measure";
    if (s.includes("highlighter")) return "highlighter";
    if (s.includes("brush")) return "brush";
    if (s.includes("arrowmarkup")) return "arrowup";
    if (s.includes("arrowmarkdown")) return "arrowdown";
    if (s.includes("arrow")) return "arrow";
    if (s.includes("triangle")) return "triangle";
    if (s.includes("circle")) return "circle";
    if (s.includes("ellipse")) return "ellipse";
    if (s.includes("rotatedrectangle") || s.includes("rotatedrect")) return "rotatedrect";
    if (s.includes("rectangle") || s.includes("rect")) return "box";
    if (s.includes("doublecurve")) return "doublecurve";
    if (s.includes("curve")) return "curve";
    if (s.includes("arc")) return "arc";
    if (s.includes("polyline")) return "polyline";
    if (s.includes("path")) return "path";
    if (s.includes("pricelabel")) return "pricelabel";
    if (s.includes("pricenote")) return "pricenote";
    if (s.includes("textnote")) return "textnote";
    if (s.includes("signpost")) return "signpost";
    if (s.includes("flagmark") || s === "flag") return "flag";
    if (s.includes("comment")) return "comment";
    if (s.includes("callout")) return "callout";
    if (s.includes("table")) return "table";
    if (s.includes("note")) return "note";
    if (s.includes("text")) return "text";
    return null;
  }

  function syncTvFavorites() {
    const found = [];
    const addId = (id) => {
      if (id && id !== "cursor" && !found.includes(id)) found.push(id);
    };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (!k.toLowerCase().includes("favoritedrawings")) continue;
        const arr = JSON.parse(localStorage.getItem(k) || "[]");
        if (Array.isArray(arr)) {
          for (const item of arr) addId(mapTvToolId(item));
        }
      }
    } catch {}
    try {
      const domBtns = document.querySelectorAll('[data-name="favorite-drawings-toolbar"] button, [data-name="favorite-drawings-toolbar"] [role="button"], [class*="floating-toolbar" i] button, [class*="favorite" i] [data-name]');
      for (const b of domBtns) {
        const raw = [b.getAttribute("data-name"), b.getAttribute("aria-label"), b.getAttribute("data-tooltip"), b.getAttribute("title")].join(" ");
        addId(mapTvToolId(raw));
      }
    } catch {}
    if (!found.length) return false;
    state.config.favorites = found;
    saveConfig();
    return true;
  }

  const PRESET_SKIP_KEYS = new Set(["id", "tool", "pts", "text", "locked", "visible", "timeframes", "name"]);

  function clonePresetVal(v) {
    if (Array.isArray(v)) return v.map(clonePresetVal);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v)) out[k] = clonePresetVal(v[k]);
      return out;
    }
    return v;
  }

  function rememberToolPreset(shape) {
    if (!shape || !shape.tool) return;
    const p = Object.assign({}, state.toolPresets[shape.tool] || {});
    for (const k of Object.keys(shape)) {
      if (PRESET_SKIP_KEYS.has(k) || shape[k] === undefined) continue;
      p[k] = clonePresetVal(shape[k]);
    }
    state.toolPresets[shape.tool] = p;
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(state.toolPresets));
    } catch {}
  }

  const ANNOTATION_DEFAULTS = {
    text: { color: "#707070", fillColor: "#2962ff", fillOpacity: 0.25, fillBackground: false, drawBorder: false, fontSize: 16, textColor: "#d1d4dc", wordWrap: false, wordWrapWidth: 220 },
    textnote: { color: "#787b86", fillColor: "#ffffff", fillOpacity: 1, drawBackground: true, drawBorder: false, borderColor: "#ebebeb", textColor: "#131722", fontSize: 14, lineWidth: 1 },
    pricenote: { color: "#2962ff", fillColor: "#2962ff", fillOpacity: 1, textColor: "#ffffff", fontSize: 13, lineWidth: 1 },
    note: { color: "#2962ff", fillColor: "#ffffff", fillOpacity: 1, drawBackground: true, drawBorder: false, borderColor: "#ebebeb", textColor: "#131722", fontSize: 14 },
    table: { color: "#dbdbdb", fillColor: "#ffffff", fillOpacity: 1, textColor: "#131722", fontSize: 14, rowsCount: 3, colsCount: 3, horzAlign: "left" },
    callout: { color: "#0097a7", fillColor: "#0097a7", fillOpacity: 0.7, textColor: "#ffffff", fontSize: 14, lineWidth: 2, wordWrap: false, wordWrapWidth: 220 },
    comment: { color: "#2962ff", fillColor: "#2962ff", fillOpacity: 1, textColor: "#ffffff", fontSize: 15 },
    pricelabel: { color: "#2962ff", fillColor: "#2962ff", fillOpacity: 1, textColor: "#ffffff", fontSize: 14, boldText: true },
    signpost: { color: "#2962ff", fillColor: "#ffffff", fillOpacity: 1, textColor: "#131722", fontSize: 13 },
    flag: { color: "#2962ff", fillColor: "#2962ff", fillOpacity: 1 },
  };

  function buildShapeFromPreset(tool, pts, extra) {
    const p = clonePresetVal(state.toolPresets[tool] || {});
    const td = ANNOTATION_DEFAULTS[tool] || {};
    const s = Object.assign({}, td, p, {
      id: Date.now() + Math.random(),
      tool,
      color: p.color || td.color || state.config.color,
      fillColor: p.fillColor || td.fillColor || state.config.fillColor,
      fillOpacity: p.fillOpacity ?? td.fillOpacity ?? state.config.fillOpacity,
      lineOpacity: p.lineOpacity ?? state.config.lineOpacity,
      lineStyle: p.lineStyle || state.config.lineStyle,
      lineWidth: p.lineWidth || td.lineWidth || state.config.lineWidth,
      extendLeft: p.extendLeft ?? state.config.extendLeft,
      extendRight: p.extendRight ?? state.config.extendRight,
      showMidline: p.showMidline ?? state.config.showMidline,
      rrRatio: p.rrRatio || state.config.rrRatio,
      fontSize: p.fontSize || td.fontSize || state.config.fontSize,
      textColor: p.textColor || td.textColor || state.config.textColor,
      pts,
    });
    if (tool === "table" && !Array.isArray(s.cells)) {
      const rows = s.rowsCount || 3;
      const cols = s.colsCount || 3;
      s.cells = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ""));
      s.columnWidths = Array.from({ length: cols }, () => 96);
      s.rowHeights = Array.from({ length: rows }, () => 0);
    }
    if (extra) Object.assign(s, extra);
    return s;
  }

  let saveDbTimer = null;

  function saveDb() {
    if (saveDbTimer) {
      clearTimeout(saveDbTimer);
      saveDbTimer = null;
    }
    const raw = JSON.stringify(state.db);
    try {
      localStorage.setItem(STORAGE_KEY, raw);
    } catch {}
    if (typeof window.tvDrawBridge === "function") {
      try {
        window.tvDrawBridge(raw);
      } catch {}
    }
    if (typeof scheduleSyncPush === "function") {
      try {
        scheduleSyncPush();
      } catch {}
    }
  }

  function scheduleSaveDb(delayMs = 120) {
    if (saveDbTimer) clearTimeout(saveDbTimer);
    saveDbTimer = setTimeout(() => {
      saveDbTimer = null;
      saveDb();
    }, delayMs);
  }

  window.addEventListener("beforeunload", () => {
    if (saveDbTimer) saveDb();
  });

  function getShapes() {
    if (!Array.isArray(state.db[state.ticker])) state.db[state.ticker] = [];
    return state.db[state.ticker];
  }

  function getSelectedShape() {
    if (!state.selectedId) return null;
    return getShapes().find((s) => s.id === state.selectedId) || null;
  }

  function getSelectedShapes() {
    const shapes = getShapes();
    if (state.selectedIds.size > 0) {
      return shapes.filter((s) => state.selectedIds.has(s.id));
    }
    return state.selectedId ? shapes.filter((s) => s.id === state.selectedId) : [];
  }

  function clearSelection() {
    state.selectedId = null;
    state.selectedIds.clear();
  }

  function setSingleSelection(id) {
    state.selectedId = id;
    state.selectedIds.clear();
    if (id !== null && id !== undefined) state.selectedIds.add(id);
  }

