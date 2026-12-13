function mapTvControl(el, clientX) {
  if (!el || typeof el.closest !== "function") return null;
  const menuContainerSel = '[data-name="menu-inner"], [role="menu"], [class*="drawer" i], [role="dialog"], [class*="menuWrap" i]';
  if (!el.closest(menuContainerSel)) {
    if (el.closest('[data-name="arrow"], [data-role="arrow"], [class*="arrow" i], [class*="Arrow"]')) return null;
  }
  if (el.closest(menuContainerSel) && el.closest('[class*="favorite" i], [class*="star" i], [class*="help" i], [class*="question" i]')) {
    if (typeof syncTvFavorites === "function") {
      setTimeout(() => {
        if (syncTvFavorites() && typeof refreshFavBar === "function") refreshFavBar();
      }, 180);
    }
    return null;
  }

  const btn = el.closest('button, [role="button"], [role="menuitem"], [data-name^="LineTool"], [class*="item-" i]') || el.closest('[data-name]');
  if (!btn) return null;

  const leftToolbar = btn.closest('[data-name="left-toolbar"], .layout__area--left, [class*="drawingToolbar"]');
  const inLeftToolbar = leftToolbar !== null;
  const inPopupOrFav = btn.closest('[class*="floating-toolbar" i], [class*="favorite" i], [data-name="favorite-drawings-toolbar"], [data-name="menu-inner"], [role="menu"], [class*="menuWrap" i], [class*="drawer" i], [role="dialog"]') !== null;
  if (!inLeftToolbar && !inPopupOrFav) return null;

  if (inLeftToolbar && typeof clientX === "number") {
    const r = btn.getBoundingClientRect();
    if (r.width <= 18 || (r.width > 20 && clientX >= r.right - 14)) return null;
    const ltRect = leftToolbar.getBoundingClientRect();
    if (clientX >= ltRect.right - 12) return null;
  }

  const namedEl = el.closest('[data-name]') || btn.querySelector('[data-name]');
  const labeledEl = el.closest('[aria-label], [data-tooltip], [title]') || btn.querySelector('[aria-label], [data-tooltip], [title]');
  const candidates = [
    btn.getAttribute("aria-label"),
    btn.getAttribute("data-tooltip"),
    btn.getAttribute("title"),
    labeledEl && labeledEl.getAttribute("aria-label"),
    labeledEl && labeledEl.getAttribute("data-tooltip"),
    labeledEl && labeledEl.getAttribute("title"),
    namedEl && namedEl !== btn && namedEl.getAttribute("data-name"),
    btn.getAttribute("data-name"),
  ].filter(Boolean);
  if (btn.textContent) candidates.push(btn.textContent);

  const attrs = candidates
    .join(" ")
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (attrs.includes("stay-in-drawing") || attrs.includes("stay in drawing") || attrs.includes("keep drawing") || attrs.includes("drawginmode")) return { action: "stay" };
  if (attrs.includes("strong-magnet") || attrs.includes("strong magnet")) return { action: "magnetStrong" };
  if (attrs.includes("weak-magnet") || attrs.includes("weak magnet")) return { action: "magnetWeak" };
  if (attrs.includes("magnet")) return { action: "magnet" };
  if (attrs.includes("lock-all") || attrs.includes("lock all drawing") || attrs.includes("lock drawings")) return { action: "lockAll" };
  if (attrs.includes("hide-all") || attrs.includes("hide all drawing")) return { action: "hideAll" };
  if (attrs.includes("remove-all") || attrs.includes("remove drawings") || attrs.includes("remove all drawing") || attrs.includes("remove objects")) return { action: "clearAll" };

  if (attrs.includes("cursor") || attrs.includes("crosshair") || attrs.includes("dot")) return { tool: "cursor", passThrough: true };
  if (attrs.includes("eraser")) return { tool: "eraser" };

  for (const c of candidates) {
    const toolId = mapTvToolId(c);
    if (toolId) return { tool: toolId };
  }

  return null;
}

function handleTvToolbarEvent(e) {
  if (state.nativeTvMode || isUiTarget(e.target)) return;
  const mapped = mapTvControl(e.target, e.clientX);
  if (!mapped) return;

  if (mapped.tool && mapped.passThrough) {
    if (e.type === "click") selectTool(mapped.tool);
    return;
  }

  e.stopImmediatePropagation();
  e.preventDefault();

  const inMenu = e.target.closest('[data-name="menu-inner"], [role="menu"], [class*="drawer" i], [role="dialog"]') !== null;

  if (e.type !== "click" && (inMenu || e.type !== "pointerdown")) return;
  if (inMenu && e.type !== "click") return;

  if (mapped.action === "stay") {
    if (e.type === "pointerdown") {
      state.config.stayInDrawingMode = !state.config.stayInDrawingMode;
      saveConfig();
      refreshStatus();
      nllLog(`Stay in drawing mode: ${state.config.stayInDrawingMode ? "on" : "off"}`);
    }
    return;
  }
  if (mapped.action === "magnetWeak") {
    if (e.type === "click" || e.type === "pointerdown") {
      state.magnet = true;
      state.magnetMode = "weak";
      refreshStatus();
      nllLog("Magnet: weak");
    }
    return;
  }
  if (mapped.action === "magnetStrong") {
    if (e.type === "click" || e.type === "pointerdown") {
      state.magnet = true;
      state.magnetMode = "strong";
      refreshStatus();
      nllLog("Magnet: strong");
    }
    return;
  }
  if (mapped.action === "magnet") {
    if (e.type === "pointerdown") {
      state.magnet = !state.magnet;
      if (!state.magnetMode) state.magnetMode = "weak";
      refreshStatus();
      nllLog(`Magnet: ${state.magnet ? state.magnetMode : "off"}`);
    }
    return;
  }
  if (mapped.action === "lockAll") {
    if (e.type === "pointerdown") {
      state.config.lockAll = !state.config.lockAll;
      saveConfig();
      refreshStatus();
      nllLog(`Lock all: ${state.config.lockAll ? "on" : "off"}`);
    }
    return;
  }
  if (mapped.action === "hideAll") {
    if (e.type === "pointerdown") {
      state.drawingsHidden = !state.drawingsHidden;
      refreshStatus();
    }
    return;
  }
  if (mapped.action === "clearAll") {
    if (e.type === "click") {
      if (confirm(`Remove all overlay drawings on ${state.ticker}?`)) {
        state.db[state.ticker] = [];
        state.selectedId = null;
        saveDb();
        refreshStatus();
        refreshPropBar();
        nllLog("Deleted 1 shape(s)");
      }
    }
    return;
  }
  if (mapped.tool) {
    const menu = e.target.closest('[data-name="menu-inner"], [role="menu"], [class*="drawer" i], [role="dialog"]');
    if (menu) {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      const tvBackdrop = document.querySelector('[data-name="drawer-backdrop"], [class*="backdrop" i]');
      if (tvBackdrop && tvBackdrop !== modalBackdrop) {
        tvBackdrop.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        tvBackdrop.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        tvBackdrop.click();
      }
      if (menu.isConnected) {
        const wrapper = menu.closest('[data-name="menu-inner"], [class*="drawer" i], [role="dialog"]') || menu;
        wrapper.style.display = "none";
        setTimeout(() => {
          if (wrapper.isConnected) wrapper.style.display = "";
        }, 350);
      }
    }
    selectTool(mapped.tool);
  }
}

for (const evtName of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
  window.addEventListener(evtName, handleTvToolbarEvent, true);
}

function selectTool(id) {
  if (state.tool !== id) nllLog(`Tool: ${id}`);
  state.tool = id;
  state.pathDraft = null;
  state.draft = null;
  state.drag = null;
  overlay.style.pointerEvents = id === "cursor" ? "none" : "auto";
  overlay.style.touchAction = id === "cursor" ? "auto" : "none";
  overlay.style.cursor = id === "cursor" ? "default" : id === "eraser" ? "not-allowed" : "crosshair";
  refreshStatus();
  if (typeof refreshFavBar === "function") refreshFavBar();
}

function refreshStatus() {
  const toolLabel = state.nativeTvMode ? "TradingView" : trTool(state.tool);
  const count = getShapes().length;
  const activeCol = state.nativeTvMode ? "#ff9800" : state.tool === "cursor" ? "#e0e3eb" : "#5b9cf6";
  pillText.innerHTML = `<span style="color:${activeCol}">${toolLabel}</span> <span class="tvd-pill-sub">(${count})</span>`;
  pillText.title = `${state.ticker} · ${count} ${tr("drawingsCountUnit")}`;
  modeSwitchBtn.textContent = state.nativeTvMode ? "TV" : "Overlay";
  modeSwitchBtn.style.background = state.nativeTvMode ? "rgba(255, 152, 0, 0.18)" : "rgba(41, 98, 255, 0.2)";
  modeSwitchBtn.style.color = state.nativeTvMode ? "#ff9800" : "#6897ff";
  pillMagBtn.classList.toggle("active", !!state.magnet);
  pillMagBtn.style.color = !state.magnet ? "#8a8f9b" : state.magnetMode === "strong" ? "#ff9800" : "#6897ff";
  pillMagBtn.style.background = !state.magnet ? "transparent" : state.magnetMode === "strong" ? "rgba(255, 152, 0, 0.18)" : "rgba(41, 98, 255, 0.2)";
  pillMagBtn.title = !state.magnet ? tr("magnetOff") : state.magnetMode === "strong" ? tr("magnetStrong") : tr("magnetWeak");
  stayToggleBtn.textContent = tr("stayBadge");
  stayToggleBtn.title = tr("stayMode");
  stayToggleBtn.style.background = state.config.stayInDrawingMode ? "rgba(41, 98, 255, 0.2)" : "transparent";
  stayToggleBtn.style.color = state.config.stayInDrawingMode ? "#6897ff" : "#8a8f9b";
  if (typeof pillHideBtn !== "undefined") {
    const hidden = !!state.drawingsHidden;
    pillHideBtn.classList.toggle("active", hidden);
    pillHideBtn.innerHTML = hidden ? EYE_OFF_SVG : EYE_OPEN_SVG;
    pillHideBtn.style.color = hidden ? "#f23645" : "#8a8f9b";
    pillHideBtn.style.background = hidden ? "rgba(242, 54, 69, 0.16)" : "transparent";
    pillHideBtn.title = hidden ? tr("showDrawings") : tr("hideDrawings");
  }
  if (typeof pillQrBtn !== "undefined" && typeof syncState !== "undefined") {
    const qrLive = !!(syncState.active && syncState.mode === "live");
    pillQrBtn.classList.toggle("active", qrLive);
    pillQrBtn.style.color = qrLive ? "#089981" : "#8a8f9b";
    pillQrBtn.style.background = qrLive ? "rgba(8, 153, 129, 0.18)" : "transparent";
    if (typeof pillSyncBackBtn !== "undefined") {
      const awayFromSync = !!(qrLive && syncState.ticker && !(typeof sameTicker === "function" ? sameTicker(state.ticker, syncState.ticker) : state.ticker === syncState.ticker));
      pillSyncBackBtn.style.display = awayFromSync ? "inline-flex" : "none";
      if (awayFromSync) {
        pillSyncBackBtn.textContent = `↩ ${syncState.ticker}`;
        pillSyncBackBtn.title = `${tr("qrBackToChart")}: ${syncState.ticker}`;
      }
    }
  }
  if (window.__TV_DRAW_MOBILE__) statusPill.style.display = "none";
  emitMobileState();
}

function emitMobileState() {
  if (typeof window.tvDrawStateChanged !== "function") return;
  try {
    const sel = getSelectedShape();
    window.tvDrawStateChanged(JSON.stringify({
      tool: state.tool,
      visible: state.visible,
      nativeTvMode: state.nativeTvMode,
      magnet: state.magnet,
      magnetMode: state.magnetMode,
      stayInDrawingMode: !!state.config.stayInDrawingMode,
      lockAll: !!state.config.lockAll,
      drawingsHidden: !!state.drawingsHidden,
      ticker: state.ticker,
      count: getShapes().length,
      selectedId: sel ? sel.id : null,
      selectedLocked: !!(sel && sel.locked),
      isDrafting: Boolean(state.draft || state.pathDraft),
      isPathDraft: Boolean(state.pathDraft),
      replayActive: Boolean(state.replay && state.replay.active),
      language: state.config.language || "en",
      favorites: Array.isArray(state.config.favorites) ? state.config.favorites : [],
      syncActive: typeof syncState !== "undefined" ? !!(syncState.active && syncState.mode === "live") : false,
      syncTicker: typeof syncState !== "undefined" ? (syncState.ticker || "") : "",
      syncPeerConnected: typeof syncState !== "undefined" ? !!syncState.peerConnected : false,
    }));
  } catch {}
}

function refreshPropBar() {
  const s = getSelectedShape();
  emitMobileState();
  if (!s || !state.visible || state.drawingsHidden) {
    propBar.style.display = "none";
    return;
  }
  propBar.style.display = "flex";
  propColorSwatch.style.background = s.color || state.config.color;
  const hasFill = ["box", "circle", "ellipse", "triangle", "sector", "channel", "flatchannel", "disjointchannel", "regression", "fibo", "fibext", "fibchannel", "fibfan", "fibwedge", "gannbox", "pitchfork", "schiff", "modschiff", "inside", "xabcd", "cypher", "headshoulders", "threedrives", "long", "short", "text", "textnote", "pricenote", "note", "table", "callout", "comment", "pricelabel", "signpost"].includes(s.tool);
  propFillBtn.style.display = hasFill ? "inline-flex" : "none";
  propFillSwatch.style.background = s.fillColor || s.color || state.config.fillColor;
  propTextSwatch.style.background = s.textColor || "#d1d4dc";
  propWidthBtn.textContent = `— ${s.lineWidth || 2}px`;
  const st = s.lineStyle || "solid";
  propStyleBtn.textContent = st === "solid" ? "━━" : st === "dash" ? "╌╌" : "┄┄";
  propLockBtn.classList.toggle("active", !!s.locked);
}

function localXY(e) {
  return { x: e.clientX - chartRect.left, y: e.clientY - chartRect.top };
}

function clampToChart(x, y) {
  const w = chartRect.width || 1;
  const h = chartRect.height || 1;
  return {
    x: Math.max(0, Math.min(w, x)),
    y: Math.max(0, Math.min(h, y)),
  };
}

const TOOL_POINT_COUNTS = {
  channel: 3, flatchannel: 3, disjointchannel: 3, fibchannel: 3, fibtimeext: 3, fibwedge: 3,
  pitchfork: 3, schiff: 3, modschiff: 3, inside: 3, pitchfan: 3, fibext: 3, triangle: 3,
  sector: 3, curve: 3, arc: 3, rotatedrect: 3,
  abcd: 4, elliottabc: 4, elliottwxy: 4, doublecurve: 4,
  xabcd: 5, cypher: 5,
  elliott12345: 6, elliottabcde: 6, elliottwxyxz: 6,
  headshoulders: 7, threedrives: 7,
};

function applyMagnet(x, y, forceMagnet) {
  if (!state.magnet && !forceMagnet) return { x, y, snapped: false };
  const isStrong = (state.magnet && state.magnetMode === "strong") || (!state.magnet && forceMagnet);
  let bestX = x;
  let bestY = y;
  let snapped = false;
  const ohlc = magnetPoint(x, y);
  if (ohlc) {
    const d = Math.hypot(ohlc.x - x, ohlc.y - y);
    if (isStrong || d <= 32) {
      bestX = ohlc.x;
      bestY = ohlc.y;
      snapped = true;
    }
  }
  let bestPtDist = isStrong ? 28 : 18;
  for (const s of getShapes()) {
    if (state.drag && s === state.drag.shape) continue;
    for (const p of s.pts) {
      const sp = toScreenPt(p);
      const d = Math.hypot(sp.x - x, sp.y - y);
      if (d < bestPtDist) {
        bestPtDist = d;
        bestX = sp.x;
        bestY = sp.y;
        snapped = true;
      }
    }
  }
  return { x: bestX, y: bestY, snapped };
}

function snapXToCandle(x) {
  const tv = tvChart();
  if (!tv) return x;
  const idx = Math.round(tv.ts.coordinateToFloatIndex(x));
  const bx = tv.ts.indexToCoordinate(idx);
  return Number.isFinite(bx) ? bx : x;
}

function snapSignpostToCandle(sx, sy) {
  const tv = tvChart();
  if (!tv) return { x: sx, y: sy, snapped: false };
  try {
    const bars = tv.series.bars();
    let idx = Math.round(tv.ts.coordinateToFloatIndex(sx));
    let bar = bars.valueAt(idx);
    if (!bar) {
      const firstIdx = typeof bars.firstIndex === "function" ? bars.firstIndex() : null;
      const lastIdx = typeof bars.lastIndex === "function" ? bars.lastIndex() : null;
      if (firstIdx != null && idx < firstIdx) idx = firstIdx;
      else if (lastIdx != null && idx > lastIdx) idx = lastIdx;
      bar = bars.valueAt(idx);
    }
    if (!bar) return { x: snapXToCandle(sx), y: sy, snapped: false };
    const bx = tv.ts.indexToCoordinate(idx);
    const ys = [bar[1], bar[2], bar[3], bar[4]]
      .map((p) => tv.ps.priceToCoordinate(p, tv.fv))
      .filter((v) => Number.isFinite(v));
    if (!Number.isFinite(bx) || !ys.length) return { x: snapXToCandle(sx), y: sy, snapped: false };
    const yHigh = Math.min(...ys);
    return { x: bx, y: yHigh, snapped: true };
  } catch {
    return { x: snapXToCandle(sx), y: sy, snapped: false };
  }
}

function applyShiftSnap(anchor, rawX, rawY, mag, shiftKey, tool) {
  const mx = mag ? mag.x : rawX;
  const my = mag ? mag.y : rawY;
  const mSnapped = !!(mag && mag.snapped);
  if (!shiftKey || !["trend", "ray", "ext", "arrow", "infoline", "trendangle", "channel", "flatchannel", "disjointchannel", "fibchannel"].includes(tool)) {
    const fx = shiftKey && !mSnapped ? snapXToCandle(mx) : mx;
    return { x: fx, y: my, snapPt: mSnapped ? { x: fx, y: my } : null };
  }
  const dx = rawX - anchor.x;
  const dy = rawY - anchor.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) return { x: rawX, y: rawY, snapPt: null };
  const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  if (Math.abs(Math.sin(ang)) < 0.01) {
    const hx = mSnapped ? mx : snapXToCandle(rawX);
    return { x: hx, y: anchor.y, snapPt: mSnapped ? { x: hx, y: anchor.y } : null };
  }
  if (Math.abs(Math.cos(ang)) < 0.01) {
    const vy = mSnapped ? my : rawY;
    return { x: anchor.x, y: vy, snapPt: mSnapped ? { x: anchor.x, y: vy } : null };
  }
  const sx = mSnapped ? mx : snapXToCandle(rawX);
  const sy = anchor.y + Math.sign(dy || 1) * Math.abs(sx - anchor.x);
  return { x: sx, y: sy, snapPt: mSnapped ? { x: sx, y: sy } : null };
}

function isChartAreaTarget(target) {
  if (!target || isUiTarget(target)) return false;
  if (
    target.closest(
      '[data-name="left-toolbar"], .layout__area--left, .layout__area--right, .layout__area--top, .layout__area--bottom, [data-name="menu-inner"], [role="menu"], [role="dialog"], [class*="floating-toolbar"], [class*="menuWrap"], [class*="popup"], [class*="toast"], [data-name="legend"], [class*="toggleButton" i], [data-name*="toggle" i], [aria-label*="drawing toolbar" i], [data-tooltip*="drawing toolbar" i]'
    )
  ) {
    return false;
  }
  return true;
}

function isTvSidebarToggleAt(clientX, clientY) {
  if (clientX > chartRect.left + 28) return false;
  const els = document.elementsFromPoint(clientX, clientY);
  for (const el of els) {
    if (!el || el === overlay || el === axisOverlay || !el.closest || isUiTarget(el)) continue;
    if (
      el.closest(
        '[class*="toggleButton" i], [data-name*="toggle-left" i], [aria-label*="drawing toolbar" i], [data-tooltip*="drawing toolbar" i], [data-name="left-toolbar"], .layout__area--left, [class*="drawingToolbar" i]'
      )
    ) {
      return true;
    }
  }
  return false;
}
function isUiTarget(target) {
  if (target && target.closest && target.closest(".tvd-inline-ta")) return true;
  return (
    statusPill.contains(target) ||
    propBar.contains(target) ||
    popover.contains(target) ||
    modalBackdrop.contains(target)
  );
}

function removeDraftShape() {
  if (!state.draft) return;
  const arr = getShapes();
  const idx = arr.indexOf(state.draft.shape);
  if (idx !== -1) arr.splice(idx, 1);
  state.draft = null;
}

function tryStartHandleOrPointDrag(shape, rawX, rawY, shapes, selectOnHit) {
  if (shape.locked || state.config.lockAll) return false;
  const bh = hitTestBoxHandle(shape, rawX, rawY);
  if (bh) {
    if (selectOnHit) {
      setSingleSelection(shape.id);
      refreshPropBar();
    }
    if (shape.tool === "table" && shape._tableBounds) {
      state.drag = {
        mode: "tableHandle",
        shape,
        key: bh.key,
        origBounds: { ...shape._tableBounds },
        origColWidths: [...(shape._tableBounds.colWidths || [])],
        origRowHeights: [...(shape._tableBounds.rowHeights || [])],
        preDragSnap: JSON.stringify(shapes),
      };
    } else {
      const a = toScreenPt(shape.pts[0]);
      const b = toScreenPt(shape.pts[1] || shape.pts[0]);
      state.drag = {
        mode: "boxHandle",
        shape,
        key: bh.key,
        origMinX: Math.min(a.x, b.x),
        origMaxX: Math.max(a.x, b.x),
        origMinY: Math.min(a.y, b.y),
        origMaxY: Math.max(a.y, b.y),
        preDragSnap: JSON.stringify(shapes),
      };
    }
    setChartCursor(getBoxHandleCursor(bh.key));
    return true;
  }
  const ptIdx = hitTestPoint(shape, rawX, rawY);
  if (ptIdx === "tp" || ptIdx === "sl" || ptIdx === "lsWidth") {
    if (selectOnHit) {
      setSingleSelection(shape.id);
      refreshPropBar();
    }
    state.drag = { mode: ptIdx, shape, preDragSnap: JSON.stringify(shapes) };
    setChartCursor(ptIdx === "lsWidth" ? "ew-resize" : "ns-resize");
    return true;
  }
  if (["p2a", "p2b", "m1", "m2"].includes(ptIdx)) {
    if (selectOnHit) {
      setSingleSelection(shape.id);
      refreshPropBar();
    }
    state.drag = {
      mode: "channelHandle",
      shape,
      key: ptIdx,
      origPts: shape.pts.map(toScreenPt),
      preDragSnap: JSON.stringify(shapes),
    };
    setChartCursor(ptIdx === "m1" || ptIdx === "m2" ? "ns-resize" : "grabbing");
    return true;
  }
  if (ptIdx !== -1) {
    if (selectOnHit) {
      setSingleSelection(shape.id);
      refreshPropBar();
    }
    setChartCursor("grabbing");
    state.drag = { mode: "pt", shape, ptIdx, preDragSnap: JSON.stringify(shapes) };
    return true;
  }
  return false;
}

overlay.addEventListener("contextmenu", (e) => {
  if (state.tool !== "cursor") {
    e.preventDefault();
    e.stopPropagation();
    removeDraftShape();
    selectTool("cursor");
  }
});

overlay.addEventListener("mousedown", (e) => {
  if (e.button === 2 && state.tool !== "cursor") {
    e.preventDefault();
    e.stopPropagation();
    removeDraftShape();
    selectTool("cursor");
    return;
  }
  if (e.button !== 0) return;
  closePopover();
  const { x: rawX, y: rawY } = localXY(e);
  const { x, y } = applyMagnet(rawX, rawY, e.ctrlKey || e.metaKey);
  const shapes = getShapes();

  if (state.tool === "eraser") {
    for (let i = shapes.length - 1; i >= 0; i--) {
      if (hitTest(shapes[i], x, y)) {
        pushHistory();
        const removedId = shapes[i].id;
        shapes.splice(i, 1);
        if (state.selectedId === removedId) state.selectedId = null;
        saveDb();
        refreshStatus();
        refreshPropBar();
        nllLog("Deleted 1 shape(s)");
        break;
      }
    }
    return;
  }

  if (state.tool === "path" || state.tool === "polyline" || state.tool === "pattern" || state.tool === "ghostfeed") {
    if (!state.pathDraft) {
      pushHistory();
      state.pathDraft = buildShapeFromPreset(state.tool, [toChartPt(x, y), toChartPt(x, y)]);
      shapes.push(state.pathDraft);
    } else {
      state.pathDraft.pts.push(toChartPt(x, y));
    }
    saveDb();
    refreshStatus();
    return;
  }

  if (state.tool === "long" || state.tool === "short") {
    pushHistory();
    const isLong = state.tool === "long";
    const defW = Math.max(100, Math.min(200, chartRect.width * 0.16));
    const defH = Math.max(40, Math.min(90, chartRect.height * 0.12));
    const p0 = toChartPt(x, y);
    const p1 = toChartPt(x + defW, isLong ? y + defH : y - defH);
    const s = buildShapeFromPreset(state.tool, [p0, p1], { rrRatio: 1 });
    shapes.push(s);
    setSingleSelection(s.id);
    saveDb();
    refreshStatus();
    refreshPropBar();
    if (!state.config.stayInDrawingMode) selectTool("cursor");
    return;
  }

  if (["hline", "hray", "vline", "cross", "arrowup", "arrowdown", "pricelabel", "anchoredvwap", "anchoredvp", "text", "note", "comment", "signpost", "flag", "table"].includes(state.tool)) {
    pushHistory();
    const placePt = state.tool === "signpost" ? snapSignpostToCandle(rawX, rawY) : { x, y };
    const s = buildShapeFromPreset(state.tool, [toChartPt(placePt.x, placePt.y)]);
    if (s.tool === "table") s._activeCell = { r: 0, c: 0 };
    shapes.push(s);
    setSingleSelection(s.id);
    saveDb();
    refreshStatus();
    refreshPropBar();
    if (!state.config.stayInDrawingMode) selectTool("cursor");
    if (["text", "note", "comment", "signpost"].includes(s.tool)) {
      const cx = e.clientX;
      const cy = e.clientY;
      requestAnimationFrame(() => openInlineShapeTextEditor(s, cx, cy, { isNew: true }));
    }
    return;
  }

  if (state.draft) {
    const s = state.draft.shape;
    const reqPts = TOOL_POINT_COUNTS[s.tool] || 2;
    if (state.draft.step < reqPts - 1) {
      s.pts[state.draft.step] = toChartPt(x, y);
      s.pts[state.draft.step + 1] = toChartPt(x, y);
      state.draft.step += 1;
      return;
    }
    if (reqPts > 2) {
      s.pts[state.draft.step] = toChartPt(x, y);
    } else {
      const anchor = toScreenPt(s.pts[0]);
      const snapped = applyShiftSnap(anchor, rawX, rawY, mag, e.shiftKey, s.tool);
      s.pts[1] = toChartPt(snapped.x, snapped.y);
    }
    state.draft = null;
    saveDb();
    refreshStatus();
    refreshPropBar();
    if (!state.config.stayInDrawingMode) selectTool("cursor");
    if (["callout", "textnote"].includes(s.tool)) {
      const cx = e.clientX;
      const cy = e.clientY;
      requestAnimationFrame(() => openInlineShapeTextEditor(s, cx, cy, { isNew: true }));
    }
    return;
  }

  pushHistory();
  const pt = toChartPt(x, y);
  const s = buildShapeFromPreset(state.tool, [pt, { ...pt }]);
  shapes.push(s);
  setSingleSelection(s.id);
  if (state.tool === "brush" || state.tool === "highlighter") {
    state.drag = { mode: "new", shape: s };
  } else {
    state.draft = { shape: s, step: 1, startX: e.clientX, startY: e.clientY, startTime: Date.now(), moved: false };
  }
  refreshStatus();
  refreshPropBar();
});

overlay.addEventListener("dblclick", () => {
  if (state.pathDraft) {
    state.pathDraft.pts.pop();
    state.pathDraft = null;
    saveDb();
    refreshStatus();
    if (!state.config.stayInDrawingMode) selectTool("cursor");
  }
});

window.addEventListener(
  "mousedown",
  (e) => {
    if (popover.style.display === "block" && !popover.contains(e.target)) {
      closePopover();
    }
    if (!state.nativeTvMode && state.tool !== "cursor" && !isUiTarget(e.target) && !isInsideChart(e.clientX, e.clientY) && !mapTvControl(e.target, e.clientX)) {
      selectTool("cursor");
      return;
    }
    if (state.replay && state.replay.picking && e.button === 0 && isChartAreaTarget(e.target) && isInsideChart(e.clientX, e.clientY)) {
      const tv = tvChart();
      if (tv) {
        const { x: rawX } = localXY(e);
        const idx = Math.round(tv.ts.coordinateToFloatIndex(rawX));
        e.stopPropagation();
        e.preventDefault();
        setReplayCut(idx);
        return;
      }
    }
    if (state.nativeTvMode || state.tool !== "cursor" || e.button !== 0 || !state.visible || state.drawingsHidden) return;
    if (!isChartAreaTarget(e.target) || !isInsideChart(e.clientX, e.clientY)) return;

    const { x: rawX, y: rawY } = localXY(e);
    const isCtrl = e.ctrlKey || e.metaKey;
    const { x, y } = applyMagnet(rawX, rawY, isCtrl);
    const shapes = getShapes();

    if (isCtrl) {
      e.stopPropagation();
      e.preventDefault();
      for (let i = shapes.length - 1; i >= 0; i--) {
        if (hitTest(shapes[i], rawX, rawY)) {
          const id = shapes[i].id;
          if (state.selectedIds.has(id)) {
            state.selectedIds.delete(id);
            if (state.selectedId === id) state.selectedId = Array.from(state.selectedIds)[0] || null;
          } else {
            state.selectedIds.add(id);
            state.selectedId = id;
          }
          refreshPropBar();
          return;
        }
      }
      state.selectBox = { startX: rawX, startY: rawY, curX: rawX, curY: rawY, baseIds: e.shiftKey ? new Set(state.selectedIds) : new Set() };
      if (!e.shiftKey) clearSelection();
      refreshPropBar();
      return;
    }

    const sel = getSelectedShape();
    if (sel && state.selectedIds.size <= 1 && tryStartHandleOrPointDrag(sel, rawX, rawY, shapes, false)) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }

    const INLINE_TEXT_HINT_TOOLS = ["trend", "infoline", "box", "circle", "ellipse", "triangle", "channel", "flatchannel", "disjointchannel", "hline", "hray", "vline"];
    for (let i = shapes.length - 1; i >= 0; i--) {
      const hit = shapes[i];
      if (tryStartHandleOrPointDrag(hit, rawX, rawY, shapes, true)) {
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      const addTextHit =
        !hit.locked &&
        !state.config.lockAll &&
        state.selectedIds.has(hit.id) &&
        (hit.text || state.hoverId === hit.id) &&
        INLINE_TEXT_HINT_TOOLS.includes(hit.tool) &&
        typeof hitTestShapeText === "function" &&
        hitTestShapeText(hit, rawX, rawY);
      if (addTextHit) {
        e.stopPropagation();
        e.preventDefault();
        openInlineShapeTextEditor(hit, e.clientX, e.clientY);
        return;
      }
      if (hitTest(hit, rawX, rawY)) {
        e.stopPropagation();
        e.preventDefault();
        if (hit.tool === "table") {
          const cell = hitTestTableCell(hit, rawX, rawY);
          if (cell) hit._activeCell = cell;
        }
        if (e.altKey && ["trend", "infoline", "box", "circle", "ellipse", "triangle", "channel", "flatchannel", "disjointchannel", "hline", "hray", "vline", "text", "textnote", "pricenote", "note", "callout", "comment", "signpost", "table"].includes(hit.tool)) {
          setSingleSelection(hit.id);
          refreshPropBar();
          const cellOpts = hit.tool === "table" ? { row: hit._activeCell?.r ?? 0, col: hit._activeCell?.c ?? 0 } : undefined;
          openInlineShapeTextEditor(hit, e.clientX, e.clientY, cellOpts);
          return;
        }
        if (!state.selectedIds.has(hit.id)) {
          setSingleSelection(hit.id);
        } else {
          state.selectedId = hit.id;
        }
        refreshPropBar();
        const movingShapes = getSelectedShapes().filter((sh) => !sh.locked && !state.config.lockAll);
        if (movingShapes.length) {
          setChartCursor("grabbing");
          state.drag = {
            mode: "move",
            shape: hit,
            startX: rawX,
            startY: rawY,
            preDragSnap: JSON.stringify(shapes),
            origAll: movingShapes.map((sh) => ({ shape: sh, origScreenPts: toShapeScreenPts(sh) })),
          };
        }
        return;
      }
    }

    if (state.selectedId || state.selectedIds.size) {
      clearSelection();
      refreshPropBar();
    }
  },
  true
);

window.addEventListener(
  "dblclick",
  (e) => {
    if (state.nativeTvMode || state.tool !== "cursor" || !state.visible || state.drawingsHidden) return;
    if (!isChartAreaTarget(e.target) || !isInsideChart(e.clientX, e.clientY)) return;
    const { x: rawX, y: rawY } = localXY(e);
    const mag = applyMagnet(rawX, rawY, e.ctrlKey || e.metaKey);
    const x = mag.x;
    const y = mag.y;
    const shapes = getShapes();
    for (let i = shapes.length - 1; i >= 0; i--) {
      const sh = shapes[i];
      const textHit = ["trend", "infoline", "box", "circle", "ellipse", "triangle", "channel", "flatchannel", "disjointchannel", "hline", "hray", "vline", "text", "textnote", "pricenote", "note", "callout", "comment", "signpost"].includes(sh.tool) && hitTestShapeText(sh, rawX, rawY);
      if (hitTest(sh, x, y) || textHit) {
        e.stopPropagation();
        e.preventDefault();
        const hit = sh;
        setSingleSelection(hit.id);
        refreshPropBar();
        if (hit.tool === "table") {
          const cell = hitTestTableCell(hit, rawX, rawY) || { r: 0, c: 0 };
          hit._activeCell = cell;
          openInlineShapeTextEditor(hit, e.clientX, e.clientY, { row: cell.r, col: cell.c });
        } else if (textHit) {
          openInlineShapeTextEditor(hit, e.clientX, e.clientY);
        } else {
          openSettingsModal(hit);
        }
        return;
      }
    }
  },
  true
);

const cursorStyleEl = document.createElement("style");
cursorStyleEl.id = "tvd-cursor-style";
document.head.appendChild(cursorStyleEl);
let lastChartCursor = "";

function setChartCursor(cur) {
  if (cur === lastChartCursor) return;
  lastChartCursor = cur;
  cursorStyleEl.textContent = cur
    ? `.chart-gui-wrapper, .chart-gui-wrapper *, .layout__area--center canvas { cursor: ${cur} !important; }`
    : "";
}

function getBoxHandleCursor(key) {
  if (key === "nw" || key === "se") return "nwse-resize";
  if (key === "ne" || key === "sw") return "nesw-resize";
  if (key === "n" || key === "s") return "ns-resize";
  if (key === "w" || key === "e") return "ew-resize";
  return "pointer";
}

function getPointCursor(shape, ptIdx) {
  if (ptIdx === "tp" || ptIdx === "sl" || shape.tool === "hline" || shape.tool === "hray") return "ns-resize";
  if (ptIdx === "lsWidth") return "ew-resize";
  if (shape.tool === "vline" || shape.tool === "daterange") return "ew-resize";
  return "pointer";
}

function resolveHoverState(shapes, sx, sy) {
  const sel = getSelectedShape();
  if (sel && state.selectedIds.size <= 1 && !sel.locked && !state.config.lockAll) {
    const bh = hitTestBoxHandle(sel, sx, sy);
    if (bh) return { hoverId: sel.id, cursor: getBoxHandleCursor(bh.key) };
    const ptIdx = hitTestPoint(sel, sx, sy);
    if (ptIdx !== -1) return { hoverId: sel.id, cursor: getPointCursor(sel, ptIdx) };
  }
  for (let i = shapes.length - 1; i >= 0; i--) {
    const sh = shapes[i];
    if (!sh.locked && !state.config.lockAll) {
      const bh = hitTestBoxHandle(sh, sx, sy);
      if (bh) return { hoverId: sh.id, cursor: getBoxHandleCursor(bh.key) };
      const ptIdx = hitTestPoint(sh, sx, sy);
      if (ptIdx !== -1) return { hoverId: sh.id, cursor: getPointCursor(sh, ptIdx) };
    }
    const isShapeTextVisible = sh.text || (state.selectedIds.has(sh.id) && state.hoverId === sh.id);
    if (isShapeTextVisible && typeof hitTestShapeText === "function" && hitTestShapeText(sh, sx, sy) && !["text", "textnote", "pricenote", "note", "callout", "comment", "signpost"].includes(sh.tool)) {
      return { hoverId: sh.id, cursor: sh.locked || state.config.lockAll ? "default" : "text" };
    }
    if (hitTest(sh, sx, sy)) {
      return { hoverId: sh.id, cursor: sh.locked || state.config.lockAll ? "pointer" : "grab" };
    }
  }
  return { hoverId: null, cursor: "" };
}

window.addEventListener(
  "mousemove",
  (e) => {
    const raw = localXY(e);
    const rawX = raw.x;
    const rawY = raw.y;
    const clamped = clampToChart(rawX, rawY);
    if (state.replay && state.replay.picking) {
      const tv = tvChart();
      if (tv) {
        const bars = tv.series.bars();
        const idx = Math.max(bars.firstIndex(), Math.min(bars.lastIndex(), Math.round(tv.ts.coordinateToFloatIndex(clamped.x))));
        state.replay.hoverIdx = idx;
        setChartCursor("col-resize");
      }
      return;
    }
    const mag = applyMagnet(clamped.x, clamped.y, e.ctrlKey || e.metaKey);
    const x = mag.x;
    const y = mag.y;
    if (state.selectBox) {
      state.magnetSnap = null;
      state.selectBox.curX = rawX;
      state.selectBox.curY = rawY;
      const minX = Math.min(state.selectBox.startX, rawX);
      const maxX = Math.max(state.selectBox.startX, rawX);
      const minY = Math.min(state.selectBox.startY, rawY);
      const maxY = Math.max(state.selectBox.startY, rawY);
      const nextSet = new Set(state.selectBox.baseIds);
      for (const sh of getShapes()) {
        if (shapeIntersectsBox(sh, minX, maxX, minY, maxY)) nextSet.add(sh.id);
      }
      state.selectedIds = nextSet;
      state.selectedId = Array.from(nextSet)[0] || null;
      return;
    }
    if (state.pathDraft) {
      state.magnetSnap = mag.snapped ? { x, y } : null;
      const pts = state.pathDraft.pts;
      pts[pts.length - 1] = toChartPt(e.shiftKey ? snapXToCandle(x) : x, y);
      return;
    }
    if (state.draft) {
      const s = state.draft.shape;
      state.magnetSnap = mag.snapped ? { x, y } : null;
      const draftDist = Math.hypot(e.clientX - state.draft.startX, e.clientY - state.draft.startY);
      const draftElapsed = Date.now() - (state.draft.startTime || 0);
      if ((draftElapsed > 150 && draftDist > 14) || draftDist > 48) {
        state.draft.moved = true;
      }
      const reqPts = TOOL_POINT_COUNTS[s.tool] || 2;
      if (reqPts > 2 && state.draft.step >= 2) {
        s.pts[state.draft.step] = toChartPt(e.shiftKey ? snapXToCandle(x) : x, y);
      } else {
        const anchor = toScreenPt(s.pts[0]);
        const snapped = applyShiftSnap(anchor, clamped.x, clamped.y, mag, e.shiftKey, s.tool);
        state.magnetSnap = snapped.snapPt;
        s.pts[1] = toChartPt(snapped.x, snapped.y);
      }
      return;
    }
    if (state.drag) {
      const s = state.drag.shape;
      if (state.drag.mode === "new") {
        if (s.tool === "brush" || s.tool === "highlighter") {
          state.magnetSnap = null;
          const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
          for (const ce of evs) {
            const lp = clampToChart(ce.clientX - chartRect.left, ce.clientY - chartRect.top);
            const lastPt = s.pts[s.pts.length - 1];
            if (lastPt) {
              const lsp = toScreenPt(lastPt);
              if (Math.hypot(lp.x - lsp.x, lp.y - lsp.y) < 2.5) continue;
            }
            s.pts.push(toChartPt(lp.x, lp.y));
          }
        } else {
          const anchor = toScreenPt(s.pts[0]);
          const snapped = applyShiftSnap(anchor, clamped.x, clamped.y, mag, e.shiftKey, s.tool);
          state.magnetSnap = snapped.snapPt;
          s.pts[1] = toChartPt(snapped.x, snapped.y);
        }
      } else if (state.drag.mode === "tp") {
        state.magnetSnap = mag.snapped ? { x, y } : null;
        const a = toScreenPt(s.pts[0]);
        const b = toScreenPt(s.pts[1] || s.pts[0]);
        const riskPx = Math.max(Math.abs(b.y - a.y), 1);
        const tpPx = s.tool === "long" ? Math.max(2, a.y - y) : Math.max(2, y - a.y);
        s.rrRatio = Math.max(0.01, tpPx / riskPx);
      } else if (state.drag.mode === "sl") {
        state.magnetSnap = mag.snapped ? { x, y } : null;
        const a = toScreenPt(s.pts[0]);
        const b = toScreenPt(s.pts[1] || s.pts[0]);
        const entryP = s.pts[0]?.price;
        const oldSlP = s.pts[1]?.price;
        const oldTpDist = entryP != null && oldSlP != null ? Math.abs(entryP - oldSlP) * (s.rrRatio || 1) : null;
        const slY = s.tool === "long" ? Math.max(a.y + 2, y) : Math.min(a.y - 2, y);
        s.pts[1] = toChartPt(b.x, slY);
        const newSlP = s.pts[1]?.price;
        if (oldTpDist != null && oldTpDist > 0 && entryP != null && newSlP != null) {
          const newRisk = Math.abs(entryP - newSlP);
          if (newRisk > 0) {
            s.rrRatio = Math.max(0.01, oldTpDist / newRisk);
          }
        }
      } else if (state.drag.mode === "lsWidth") {
        state.magnetSnap = null;
        const a = toScreenPt(s.pts[0]);
        const b = toScreenPt(s.pts[1] || s.pts[0]);
        const nx = Math.max(a.x + 8, x);
        s.pts[1] = toChartPt(nx, b.y);
      } else if (state.drag.mode === "tableHandle") {
        state.magnetSnap = null;
        const ob = state.drag.origBounds;
        const k = state.drag.key;
        let nx = ob.x;
        let ny = ob.y;
        let nw = ob.w;
        let nh = ob.h;
        if (k.includes("e")) nw = Math.max(90, rawX - ob.x);
        if (k.includes("w")) {
          const right = ob.x + ob.w;
          nx = Math.min(rawX, right - 90);
          nw = right - nx;
        }
        if (k.includes("s")) nh = Math.max(48, rawY - ob.y);
        if (k.includes("n")) {
          const bot = ob.y + ob.h;
          ny = Math.min(rawY, bot - 48);
          nh = bot - ny;
        }
        const scaleX = nw / Math.max(1, ob.w);
        const scaleY = nh / Math.max(1, ob.h);
        s.columnWidths = state.drag.origColWidths.map((w) => Math.max(32, Math.round(w * scaleX)));
        s.rowHeights = state.drag.origRowHeights.map((h) => Math.max(24, Math.round(h * scaleY)));
        s.pts[0] = toChartPt(nx, ny);
      } else if (state.drag.mode === "boxHandle") {
        state.magnetSnap = mag.snapped ? { x, y } : null;
        let x1 = state.drag.origMinX;
        let x2 = state.drag.origMaxX;
        let y1 = state.drag.origMinY;
        let y2 = state.drag.origMaxY;
        const k = state.drag.key;
        if (k.includes("w")) x1 = e.shiftKey ? snapXToCandle(x) : x;
        if (k.includes("e")) x2 = e.shiftKey ? snapXToCandle(x) : x;
        if (k.includes("n")) y1 = y;
        if (k.includes("s")) y2 = y;
        s.pts[0] = toChartPt(x1, y1);
        s.pts[1] = toChartPt(x2, y2);
      } else if (state.drag.mode === "channelHandle") {
        const [oa, ob, oc] = state.drag.origPts;
        const key = state.drag.key;
        state.magnetSnap = mag.snapped ? { x, y } : null;
        if (s.tool === "channel" || s.tool === "fibchannel") {
          if (key === "m1") {
            const deltaY = y - (oa.y + ob.y) / 2;
            s.pts[0] = toChartPt(oa.x, oa.y + deltaY);
            s.pts[1] = toChartPt(ob.x, ob.y + deltaY);
          } else if (key === "m2") {
            const { p2a, p2b } = getChannelGeometry(s, oa, ob, oc);
            const deltaY = y - (p2a.y + p2b.y) / 2;
            s.pts[2] = toChartPt(oc.x, oc.y + deltaY);
          } else if (key === "p2a") {
            s.pts[0] = toChartPt(x, oa.y);
            s.pts[2] = toChartPt(x, y);
          } else if (key === "p2b") {
            s.pts[1] = toChartPt(x, ob.y);
            s.pts[2] = toChartPt(x, y);
          }
        } else if (s.tool === "flatchannel") {
          if (key === "p2a") {
            s.pts[0] = toChartPt(x, oa.y);
            s.pts[2] = toChartPt(x, y);
          } else if (key === "p2b") {
            s.pts[1] = toChartPt(x, ob.y);
            s.pts[2] = toChartPt(x, y);
          }
        } else if (s.tool === "disjointchannel") {
          if (key === "p2a") {
            s.pts[0] = toChartPt(x, oa.y);
            s.pts[2] = toChartPt(x, y);
          } else if (key === "p2b") {
            s.pts[1] = toChartPt(x, ob.y);
            s.pts[2] = toChartPt(oc.x, y + (ob.y - oa.y));
          }
        }
        setChartCursor(key === "m1" || key === "m2" ? "ns-resize" : "grabbing");
      } else if (state.drag.mode === "pt") {
        let nx = x, ny = y;
        if ((s.tool === "long" || s.tool === "short") && state.drag.ptIdx === 0 && s.pts.length >= 2) {
          state.magnetSnap = mag.snapped ? { x, y } : null;
          const isLong = s.tool === "long";
          const aOld = toScreenPt(s.pts[0]);
          const bOld = toScreenPt(s.pts[1]);
          const oldEntryP = s.pts[0]?.price;
          const slP = s.pts[1]?.price;
          const rr = s.rrRatio || 1;
          const oldTpP = oldEntryP != null && slP != null
            ? (isLong ? oldEntryP + Math.abs(oldEntryP - slP) * rr : oldEntryP - Math.abs(oldEntryP - slP) * rr)
            : null;
          const riskPx = Math.max(Math.abs(bOld.y - aOld.y), 1);
          const tpY = isLong ? aOld.y - riskPx * rr : aOld.y + riskPx * rr;
          const slY = isLong ? aOld.y + riskPx : aOld.y - riskPx;
          ny = isLong
            ? Math.max(tpY + 2, Math.min(slY - 2, ny))
            : Math.max(slY + 2, Math.min(tpY - 2, ny));
          s.pts[0] = toChartPt(nx, ny);
          const newEntryP = s.pts[0]?.price;
          if (oldTpP != null && newEntryP != null && slP != null) {
            const newRisk = Math.abs(newEntryP - slP);
            const newTpDist = Math.abs(oldTpP - newEntryP);
            if (newRisk > 0 && newTpDist > 0) {
              s.rrRatio = Math.max(0.01, newTpDist / newRisk);
            }
          }
          setChartCursor("grabbing");
        } else {
          if (s.pts.length >= 2 && (state.drag.ptIdx === 0 || state.drag.ptIdx === 1)) {
            const anchor = toScreenPt(s.pts[state.drag.ptIdx === 0 ? 1 : 0]);
            const snapped = applyShiftSnap(anchor, clamped.x, clamped.y, mag, e.shiftKey, s.tool);
            state.magnetSnap = snapped.snapPt;
            nx = snapped.x;
            ny = snapped.y;
          } else {
            state.magnetSnap = mag.snapped ? { x, y } : null;
            if (e.shiftKey) nx = snapXToCandle(x);
          }
          s.pts[state.drag.ptIdx] = toChartPt(nx, ny);
          if (s.tool === "barspattern") s.patternBars = null;
          setChartCursor("grabbing");
        }
      } else if (state.drag.mode === "move") {
        const dx = rawX - state.drag.startX;
        const dy = rawY - state.drag.startY;
        const moveItems = state.drag.origAll || [{ shape: s, origScreenPts: state.drag.origScreenPts }];
        const forceMag = e.ctrlKey || e.metaKey;
        if (moveItems.length === 1 && moveItems[0].origScreenPts.length === 1 && moveItems[0].shape.tool === "signpost") {
          const p0 = moveItems[0].origScreenPts[0];
          const snappedPt = snapSignpostToCandle(p0.x + dx, p0.y + dy);
          state.magnetSnap = snappedPt.snapped ? { x: snappedPt.x, y: snappedPt.y } : null;
          moveItems[0].shape.pts = [toChartPt(snappedPt.x, snappedPt.y)];
        } else if (moveItems.length === 1 && moveItems[0].origScreenPts.length === 1 && (state.magnet || forceMag)) {
          const p0 = moveItems[0].origScreenPts[0];
          const clampedPt = clampToChart(p0.x + dx, p0.y + dy);
          const snappedPt = applyMagnet(clampedPt.x, clampedPt.y, forceMag);
          state.magnetSnap = snappedPt.snapped ? { x: snappedPt.x, y: snappedPt.y } : null;
          moveItems[0].shape.pts = [toChartPt(snappedPt.x, snappedPt.y)];
        } else {
          state.magnetSnap = null;
          const tv = e.shiftKey ? tvChart() : null;
          const dBars = tv ? Math.round(tv.ts.coordinateToFloatIndex(rawX)) - Math.round(tv.ts.coordinateToFloatIndex(state.drag.startX)) : null;
          for (const item of moveItems) {
            item.shape.pts = item.origScreenPts.map((p) => {
              let nx = p.x + dx;
              if (tv && dBars !== null) {
                const bx = tv.ts.indexToCoordinate(Math.round(tv.ts.coordinateToFloatIndex(p.x)) + dBars);
                if (Number.isFinite(bx)) nx = bx;
              }
              return toChartPt(nx, p.y + dy);
            });
          }
        }
        setChartCursor("grabbing");
      }
      return;
    }
    if (!state.nativeTvMode && state.tool !== "cursor") {
      overlay.style.pointerEvents = isTvSidebarToggleAt(e.clientX, e.clientY) ? "none" : "auto";
    }
    if (!state.nativeTvMode && state.tool !== "cursor" && isInsideChart(e.clientX, e.clientY)) {
      if (state.tool === "signpost") {
        const sp = snapSignpostToCandle(rawX, rawY);
        state.magnetSnap = sp.snapped ? { x: sp.x, y: sp.y } : null;
      } else {
        state.magnetSnap = mag.snapped ? { x, y } : null;
      }
    } else {
      state.magnetSnap = null;
    }
    if (!state.nativeTvMode && state.tool === "cursor" && state.visible && !state.drawingsHidden && isInsideChart(e.clientX, e.clientY) && !isUiTarget(e.target)) {
      const hover = resolveHoverState(getShapes(), rawX, rawY);
      state.hoverId = hover.hoverId;
      setChartCursor(hover.cursor);
    } else {
      state.hoverId = null;
      setChartCursor("");
    }
  },
  true
);

window.addEventListener(
  "mouseup",
  () => {
    setChartCursor("");
    state.magnetSnap = null;
    if (state.selectBox) {
      state.selectBox = null;
      refreshPropBar();
      return;
    }
    if (state.draft && state.draft.moved && !(TOOL_POINT_COUNTS[state.draft.shape.tool] > 2)) {
      const doneShape = state.draft.shape;
      state.draft = null;
      saveDb();
      refreshStatus();
      refreshPropBar();
      if (!state.config.stayInDrawingMode) selectTool("cursor");
      if (["callout", "textnote"].includes(doneShape.tool)) {
        requestAnimationFrame(() => openInlineShapeTextEditor(doneShape, 0, 0, { isNew: true }));
      }
      return;
    }
    if (!state.drag) return;
    const mode = state.drag.mode;
    const preDragSnap = state.drag.preDragSnap;
    state.drag = null;
    if (preDragSnap && preDragSnap !== JSON.stringify(getShapes())) {
      pushHistory(preDragSnap);
    }
    saveDb();
    refreshStatus();
    refreshPropBar();
    if (mode === "new" && !state.config.stayInDrawingMode) {
      selectTool("cursor");
    }
  },
  true
);

window.addEventListener(
  "keydown",
  (e) => {
    if (!e.isTrusted) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable)) {
      if (e.key === "Escape" && modalCtx) closeSettingsModal(false);
      return;
    }
    const sc = state.config.shortcuts || DEFAULT_SHORTCUTS;
    const combo = formatShortcutCombo(e);
    const matchSc = (id) => combo && sc[id] && combo.toLowerCase() === sc[id].toLowerCase();

    if (matchSc("toggleMode")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.nativeTvMode = !state.nativeTvMode;
      if (state.nativeTvMode) selectTool("cursor");
      refreshStatus();
      return;
    }
    if (state.nativeTvMode) return;

    if (matchSc("openSettings")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openSettingsModal(null);
      return;
    }
    if (matchSc("toggleStay")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.config.stayInDrawingMode = !state.config.stayInDrawingMode;
      saveConfig();
      refreshStatus();
      return;
    }
    if (matchSc("toggleMagnet")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.magnet = !state.magnet;
      refreshStatus();
      return;
    }
    if (matchSc("toggleLockAll")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.config.lockAll = !state.config.lockAll;
      saveConfig();
      refreshStatus();
      return;
    }
    if (matchSc("toggleHideAll")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.drawingsHidden = !state.drawingsHidden;
      refreshStatus();
      return;
    }
    if (matchSc("cancelDraw") || e.key === "Escape") {
      if (modalCtx) {
        closeSettingsModal(false);
        return;
      }
      if (state.replay && state.replay.picking) {
        if (state.replay.cutTime != null) {
          state.replay.picking = false;
          refreshReplayBar();
        } else {
          stopReplay();
        }
        return;
      }
      removeDraftShape();
      state.selectBox = null;
      if (state.pathDraft && state.pathDraft.tool === "ghostfeed" && state.pathDraft.pts.length >= 3) {
        state.pathDraft.pts.pop();
        state.pathDraft = null;
        saveDb();
      } else {
        if (state.pathDraft) {
          const arr = getShapes();
          const idx = arr.indexOf(state.pathDraft);
          if (idx !== -1) arr.splice(idx, 1);
        }
        state.pathDraft = null;
      }
      clearSelection();
      refreshPropBar();
      selectTool("cursor");
      return;
    }
    if (state.replay && state.replay.active && !state.replay.picking && state.replay.cutTime != null && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.code === "Space") {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggleReplayPlay();
        return;
      }
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !state.selectedId && !state.selectedIds.size) {
        e.preventDefault();
        e.stopImmediatePropagation();
        stepReplay(e.key === "ArrowRight" ? 1 : -1);
        return;
      }
    }
    if ((matchSc("deleteSelected") || e.key === "Backspace") && (state.selectedId || state.selectedIds.size)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const delSet = new Set(getSelectedShapes().map((s) => s.id));
      if (delSet.size) {
        pushHistory();
        state.db[state.ticker] = getShapes().filter((x) => !delSet.has(x.id));
        clearSelection();
        saveDb();
        refreshStatus();
        refreshPropBar();
        nllLog("Deleted 1 shape(s)");
      }
      return;
    }
    if (matchSc("undo")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      undoAction();
      return;
    }
    const k = e.key.toLowerCase();
    if (matchSc("redo") || ((e.ctrlKey || e.metaKey) && k === "z" && e.shiftKey)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      redoAction();
      return;
    }
    if (matchSc("duplicate") && state.selectedId) {
      e.preventDefault();
      e.stopImmediatePropagation();
      propCloneBtn.click();
      return;
    }
    if (combo) {
      for (const [toolId, bound] of Object.entries(sc)) {
        if (GENERAL_SHORTCUT_IDS.includes(toolId) || !bound) continue;
        if (combo.toLowerCase() === bound.toLowerCase()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          selectTool(toolId);
          return;
        }
      }
    }
  },
  true
);

(function installTvSnapshotHook() {
  if (HTMLCanvasElement.prototype.__nllHooked) return;
  HTMLCanvasElement.prototype.__nllHooked = true;
  let snapshotPendingUntil = 0;
  let snapshotMenuOpenUntil = 0;

  document.addEventListener(
    "pointerdown",
    (e) => {
      const target = e.target;
      if (!target || !target.closest) return;
      if (target.closest('[data-name="take-a-snapshot"], [aria-label*="snapshot" i]')) {
        snapshotMenuOpenUntil = Date.now() + 10000;
        snapshotPendingUntil = Date.now() + 4500;
      } else if (Date.now() < snapshotMenuOpenUntil) {
        snapshotPendingUntil = Date.now() + 4500;
      }
    },
    true
  );

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.code === "KeyS" && (e.altKey || (e.ctrlKey && e.shiftKey))) {
        snapshotPendingUntil = Date.now() + 4500;
      }
    },
    true
  );

  function refineHorizontalOffset(tctx, targetCanvas, dx, dy, dw, dh) {
    if (!chartPane) return dx;
    let cctx = null;
    try { cctx = chartPane.getContext("2d"); } catch {}
    if (!cctx || !chartPane.width || !chartPane.height) return dx;
    const ratioX = dw / chartPane.width;
    const ratioY = dh / chartPane.height;
    if (Math.abs(ratioX - 1) > 0.08 || Math.abs(ratioY - 1) > 0.08) return dx;
    const pw = 48;
    const ph = 48;
    let bestSrc = null;
    let bestScore = -1;
    for (const fx of [0.35, 0.5, 0.65, 0.78]) {
      for (const fy of [0.35, 0.5, 0.65]) {
        const sx = Math.floor(chartPane.width * fx - pw / 2);
        const sy = Math.floor(chartPane.height * fy - ph / 2);
        if (sx < 0 || sy < 0 || sx + pw > chartPane.width || sy + ph > chartPane.height) continue;
        try {
          const data = cctx.getImageData(sx, sy, pw, ph).data;
          let score = 0;
          const r0 = data[0], g0 = data[1], b0 = data[2];
          for (let i = 0; i < data.length; i += 16) {
            score += Math.abs(data[i] - r0) + Math.abs(data[i + 1] - g0) + Math.abs(data[i + 2] - b0);
          }
          if (score > bestScore) {
            bestScore = score;
            bestSrc = { sx, sy, data };
          }
        } catch {
          return dx;
        }
      }
    }
    if (!bestSrc || bestScore < 400) return dx;
    const estX = Math.round(dx + bestSrc.sx * ratioX);
    const estY = Math.round(dy + bestSrc.sy * ratioY);
    const searchX = 16;
    const x0 = Math.max(0, estX - searchX);
    const x1 = Math.min(targetCanvas.width - pw, estX + searchX);
    if (x1 <= x0 || estY < 0 || estY + ph > targetCanvas.height) return dx;
    let tData = null;
    const tw = x1 - x0 + pw;
    try {
      tData = tctx.getImageData(x0, estY, tw, ph).data;
    } catch {
      return dx;
    }
    let bestSad = Infinity;
    let bestOx = 0;
    const sData = bestSrc.data;
    for (let cx = x0; cx <= x1; cx++) {
      let sad = 0;
      const ox = cx - x0;
      for (let py = 0; py < ph; py += 2) {
        const sRow = py * pw;
        const tRow = py * tw + ox;
        for (let px = 0; px < pw; px += 2) {
          const si = (sRow + px) * 4;
          const ti = (tRow + px) * 4;
          sad +=
            Math.abs(sData[si] - tData[ti]) +
            Math.abs(sData[si + 1] - tData[ti + 1]) +
            Math.abs(sData[si + 2] - tData[ti + 2]);
          if (sad >= bestSad) break;
        }
        if (sad >= bestSad) break;
      }
      if (sad < bestSad) {
        bestSad = sad;
        bestOx = cx - estX;
      }
    }
    return dx + bestOx;
  }

  function compositeOverlayOnto(targetCanvas) {
    if (!state.visible || state.drawingsHidden) return;
    if (!overlay || targetCanvas === overlay || targetCanvas.__nllComposited) return;
    if ("isConnected" in targetCanvas && targetCanvas.isConnected) return;
    if (Date.now() > snapshotPendingUntil) return;
    if (!chartRect.width || !chartRect.height || !overlay.width || !overlay.height) return;
    if (targetCanvas.width < chartRect.width * 0.8 || targetCanvas.height < chartRect.height * 0.8) return;
    const tctx = targetCanvas.getContext && targetCanvas.getContext("2d");
    if (!tctx) return;
    const oRect = overlay.getBoundingClientRect();
    if (!oRect.width || !oRect.height) return;
    let leftAxisWidth = 0;
    let topPaneTop = oRect.top;
    let bottomPaneBottom = oRect.bottom;
    for (const c of document.querySelectorAll("canvas")) {
      if (c === overlay || c === axisOverlay) continue;
      const cr = c.getBoundingClientRect();
      if (!cr.width || !cr.height) continue;
      if (
        cr.width >= 24 &&
        cr.width <= 180 &&
        Math.abs(cr.top - oRect.top) <= 3 &&
        Math.abs(cr.height - oRect.height) <= 3 &&
        Math.abs(cr.right - oRect.left) <= 4
      ) {
        leftAxisWidth = cr.width;
      }
      if (Math.abs(cr.left - oRect.left) <= 2 && Math.abs(cr.width - oRect.width) <= 2) {
        if (cr.top < topPaneTop) topPaneTop = cr.top;
        if (cr.bottom > bottomPaneBottom) bottomPaneBottom = cr.bottom;
      }
    }
    const rightAxisWidth = axisRect && axisRect.width ? axisRect.width : 0;
    const contentWidth = leftAxisWidth + oRect.width + rightAxisWidth;
    const contentHeight = Math.max(oRect.height, bottomPaneBottom - topPaneTop);
    const dpr = window.devicePixelRatio || 1;
    const rawScale = targetCanvas.width / contentWidth;
    const scale = Math.abs(rawScale - dpr) < 0.05 ? dpr : (Math.abs(rawScale - 1) < 0.05 ? 1 : rawScale);
    const extraH = targetCanvas.height / scale - contentHeight;
    let topOffsetPx = 0;
    if (extraH > 10) {
      topOffsetPx = Math.round((extraH >= 50 ? 27 : extraH * 0.4) * scale);
      try {
        const scanX = Math.floor(targetCanvas.width * 0.85);
        const startY = Math.max(2, Math.floor(14 * scale));
        const maxScanY = Math.min(Math.ceil(70 * scale), targetCanvas.height - 1);
        const img = tctx.getImageData(scanX, 0, 1, maxScanY).data;
        const baseIdx = 2 * 4;
        const r0 = img[baseIdx], g0 = img[baseIdx + 1], b0 = img[baseIdx + 2];
        for (let py = startY; py < maxScanY; py++) {
          const idx = py * 4;
          if (Math.abs(img[idx] - r0) + Math.abs(img[idx + 1] - g0) + Math.abs(img[idx + 2] - b0) > 4) {
            topOffsetPx = py;
            break;
          }
        }
      } catch {}
    }
    const dx = refineHorizontalOffset(tctx, targetCanvas, leftAxisWidth * scale, (oRect.top - topPaneTop) * scale + topOffsetPx, oRect.width * scale, oRect.height * scale);
    const dy = (oRect.top - topPaneTop) * scale + topOffsetPx;
    const dw = oRect.width * scale;
    const dh = oRect.height * scale;
    try {
      tctx.save();
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.drawImage(overlay, dx, dy, dw, dh);
      tctx.restore();
      targetCanvas.__nllComposited = true;
    } catch {}
  }

  const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function (...args) {
    compositeOverlayOnto(this);
    return origToDataURL.apply(this, args);
  };

  const origToBlob = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (...args) {
    compositeOverlayOnto(this);
    return origToBlob.apply(this, args);
  };

  if (typeof OffscreenCanvas !== "undefined" && OffscreenCanvas.prototype.convertToBlob) {
    const origConvertToBlob = OffscreenCanvas.prototype.convertToBlob;
    OffscreenCanvas.prototype.convertToBlob = function (...args) {
      compositeOverlayOnto(this);
      return origConvertToBlob.apply(this, args);
    };
  }
})();

const TV_AD_STYLE_ID = "tvd-block-ads-style";
const TV_PAYWALL_FLAG = "tvd_paid_only_access";
const TV_SAFE_DIALOGS = new Set([
  "chart-settings-dialog",
  "indicators-dialog",
  "symbol-search-dialog",
  "legend-settings-dialog",
  "source-properties-dialog",
  "save-layout-dialog",
  "load-layout-dialog",
  "alerts-dialog",
  "object-tree-dialog",
  "confirm-dialog",
  "rename-dialog",
]);

function syncTvPaywallFlag(enabled) {
  try {
    const ft = window.TradingView && window.TradingView.FeatureToggle;
    if (enabled) {
      localStorage.setItem(`forcefeaturetoggle.${TV_PAYWALL_FLAG}`, "false");
      if (ft && typeof ft.disableFeature === "function") ft.disableFeature(TV_PAYWALL_FLAG);
    } else {
      if (ft && typeof ft.resetFeature === "function") ft.resetFeature(TV_PAYWALL_FLAG);
      else localStorage.removeItem(`forcefeaturetoggle.${TV_PAYWALL_FLAG}`);
    }
  } catch {}
}

function hideTvAdElement(el) {
  if (!el || el.closest("#tvd-root, [class*='tvd-'], [id^='tvd-']") || (el.id && el.id.startsWith("tvd-"))) return;
  const closeBtn = el.querySelector('button[data-name="close"], button[aria-label="Close" i], [data-role="close-button"], [class*="close" i]');
  if (closeBtn && typeof closeBtn.click === "function") closeBtn.click();
  let target = el;
  for (let depth = 0; depth < 6; depth++) {
    const p = target.parentElement;
    if (!p || p === document.body || p === document.documentElement) break;
    if (p.querySelector(".layout__area--center, .chart-container, canvas")) break;
    const r = p.getBoundingClientRect();
    if (r.width > 720 || r.height > 420) break;
    target = p;
  }
  target.style.setProperty("display", "none", "important");
  el.style.setProperty("display", "none", "important");
}

function dismissTvPopupsAndAds() {
  if (state.config.blockTvAds === false) return;
  syncTvPaywallFlag(true);
  const nodes = document.querySelectorAll('[role="dialog"], [data-dialog-name], [data-name*="dialog" i], [data-role="toast-container"] > *, [class*="toast" i], [class*="promo" i], [class*="banner" i], [class*="adBadge" i], [class*="ad-badge" i]');
  for (const el of nodes) {
    if (el.closest("#tvd-root, [class*='tvd-'], [id^='tvd-']") || (el.id && el.id.startsWith("tvd-"))) continue;
    const dn = (el.getAttribute("data-dialog-name") || el.getAttribute("data-name") || "").toLowerCase();
    if (TV_SAFE_DIALOGS.has(dn)) continue;
    const isPromoAttr = /gopro|go-pro|trial|promo|upgrade|paywall|paid-only|black-friday|cyber-monday|special-offer|upsell|toast-ad/.test(dn);
    const hasPromoLink = !!el.querySelector('a[href*="/pricing"], a[href*="/gopro"], a[href*="/black-friday"], a[href*="/cyber-monday"]');
    const hasAdIframe = !!el.querySelector('iframe[src*="doubleclick"], iframe[src*="googlesyndication"], iframe[src*="adservice"], iframe[id*="google_ads"], iframe[title*="ad" i]');
    const rawTxt = (el.textContent || "").trim();
    const isToast = el.matches('[data-role="toast-container"] > *, [class*="toast" i]');
    let isEmptyAdToast = false;
    if (isToast && rawTxt.length <= 3 && el.querySelector('button, [role="button"], [class*="close" i]')) {
      const r = el.getBoundingClientRect();
      if (r.width >= 140 && r.height >= 50) isEmptyAdToast = true;
    }
    let isPromoText = false;
    if (!isPromoAttr && !hasPromoLink && !hasAdIframe && !isEmptyAdToast) {
      const txt = rawTxt.toLowerCase();
      if (txt.length > 0 && txt.length < 1500) {
        isPromoText = /desktop paid-only|paid-only access|30-day free trial|try free for 30 days|upgrade to a paid plan|more indicators per chart|unlock all features|black friday|cyber monday|get 30 days free|look first\s*\/\s*then leap|create a free account|join for free/.test(txt);
      }
    }
    if (!isPromoAttr && !hasPromoLink && !hasAdIframe && !isEmptyAdToast && !isPromoText) continue;
    hideTvAdElement(el);
  }
  try {
    const snap = document.evaluate(
      './/text()[normalize-space(.)="AD" or normalize-space(.)="Ad" or normalize-space(.)="ad" or normalize-space(.)="Sponsored"]',
      document.body,
      null,
      XPathResult.UNORDERED_NODE_SNAPSHOT_TYPE,
      null
    );
    for (let i = 0; i < snap.snapshotLength; i++) {
      let cur = snap.snapshotItem(i).parentElement;
      let card = null;
      for (let depth = 0; cur && depth < 10; depth++) {
        if (cur === document.body || cur.id === "tvd-root" || cur.classList.contains("layout__area--center")) break;
        const r = cur.getBoundingClientRect();
        if (r.width >= 160 && r.width <= 680 && r.height >= 50 && r.height <= 360 && cur.querySelector("button, a[href]")) {
          card = cur;
        }
        cur = cur.parentElement;
      }
      if (card) hideTvAdElement(card);
    }
  } catch {}
}

function applyTvAdBlocker() {
  const enabled = state.config.blockTvAds !== false;
  syncTvPaywallFlag(enabled);
  const existing = document.getElementById(TV_AD_STYLE_ID);
  if (!enabled) {
    if (existing) existing.remove();
    return;
  }
  if (!existing && (document.head || document.documentElement)) {
    const st = document.createElement("style");
    st.id = TV_AD_STYLE_ID;
    st.textContent = [
      '[data-name="gopro-dialog"]',
      '[data-dialog-name*="gopro" i]',
      '[data-dialog-name*="trial" i]',
      '[data-dialog-name*="promo" i]',
      '[data-dialog-name*="paywall" i]',
      '[data-name="toast-ad"]',
      '[class*="toast-ad" i]',
      '[class*="promoBanner" i]',
      '[class*="promo-banner" i]',
      '[class*="adBanner" i]',
      '[class*="ad-banner" i]',
      '[class*="upgradeBanner" i]',
      '[class*="upgrade-banner" i]',
      '[class*="trialBanner" i]',
      '[class*="trial-banner" i]',
      'iframe[src*="doubleclick"]',
      'iframe[src*="googlesyndication"]',
      '[data-role="toast-container"] > *:has(iframe[src*="doubleclick"])',
      '[data-role="toast-container"] > *:has(iframe[src*="googlesyndication"])',
      '[class*="toast" i]:has(iframe[src*="doubleclick"])',
      '[class*="toast" i]:has(iframe[src*="googlesyndication"])',
    ].join(",") + "{display:none!important;}";
    (document.head || document.documentElement).appendChild(st);
  }
  dismissTvPopupsAndAds();
}

loadDb();
try { syncTvPresets(); } catch {}
try { if (typeof syncTvFavorites === "function" && syncTvFavorites() && typeof refreshFavBar === "function") refreshFavBar(); } catch {}
try { applyTvAdBlocker(); } catch {}
let legacyMigrated = migrateLegacyShapes();
state.ticker = detectTicker();
refreshStatus();

if (typeof MutationObserver !== "undefined" && document.body) {
  let adCheckQueued = false;
  const adObs = new MutationObserver(() => {
    if (state.config.blockTvAds === false || adCheckQueued) return;
    adCheckQueued = true;
    setTimeout(() => {
      adCheckQueued = false;
      dismissTvPopupsAndAds();
    }, 150);
  });
  adObs.observe(document.body, { childList: true, subtree: true });
}

setInterval(() => {
  if (!legacyMigrated) legacyMigrated = migrateLegacyShapes();
  dismissTvPopupsAndAds();
  const t = detectTicker();
  if (t !== state.ticker) {
    state.ticker = t;
    state.selectedId = null;
    if (
      typeof syncState !== "undefined" &&
      syncState.active &&
      syncState.ticker &&
      typeof sameTicker === "function" &&
      sameTicker(t, syncState.ticker) &&
      t !== syncState.ticker &&
      Array.isArray(state.db[syncState.ticker])
    ) {
      state.db[t] = state.db[syncState.ticker];
    }
    refreshStatus();
    refreshPropBar();
  }
}, 400);

function getChartBgColor(tv) {
  try {
    const bg = tv.model.properties().childs().paneProperties.childs().background.value();
    if (bg && typeof bg === "string") return bg;
  } catch {}
  const el = document.querySelector(".layout__area--center") || document.body;
  const c = getComputedStyle(el).backgroundColor;
  return c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent" ? c : "#131722";
}

function drawReplayMask() {
  if (!state.replay || !state.replay.active || !frameTv) return;
  const targetIdx = state.replay.picking
    ? state.replay.hoverIdx
    : (state.replay.cutTime != null ? timeToBarIndex(frameTv, state.replay.cutTime) : null);
  if (targetIdx == null) return;
  const barX = frameTv.ts.indexToCoordinate(targetIdx);
  if (!Number.isFinite(barX)) return;
  const spacing = frameTv.ts.barSpacing();
  const cutX = barX + spacing * 0.5;
  ctx.save();
  if (state.replay.picking && cutX < chartRect.width) {
    const maskX = Math.max(0, cutX);
    ctx.fillStyle = "rgba(41, 98, 255, 0.08)";
    ctx.fillRect(maskX, 0, chartRect.width - maskX, chartRect.height);
  } else if (!state.replay.picking && state.replay.hideIndicators !== false && cutX < chartRect.width) {
    const maskX = Math.max(0, cutX);
    ctx.fillStyle = getChartBgColor(frameTv);
    ctx.fillRect(maskX, 0, chartRect.width - maskX, chartRect.height);
  } else if (!state.replay.picking) {
    const bars = frameTv.series.bars();
    const bg = getChartBgColor(frameTv);
    const firstVis = Math.max(targetIdx + 1, Math.floor(frameTv.ts.coordinateToFloatIndex(0)) - 1);
    const lastVis = Math.min(bars.lastIndex(), Math.ceil(frameTv.ts.coordinateToFloatIndex(chartRect.width)) + 1);
    const halfW = spacing * 0.55;
    ctx.fillStyle = bg;
    for (let idx = firstVis; idx <= lastVis; idx++) {
      const bar = bars.valueAt(idx);
      if (!bar) continue;
      const bx = frameTv.ts.indexToCoordinate(idx);
      if (!Number.isFinite(bx)) continue;
      const ys = [bar[1], bar[2], bar[3], bar[4]]
        .map((p) => frameTv.ps.priceToCoordinate(p, frameTv.fv))
        .filter((y) => Number.isFinite(y));
      if (!ys.length) continue;
      const yTop = Math.max(0, Math.min(...ys) - 2);
      const yBot = Math.min(chartRect.height, Math.max(...ys) + 2);
      if (yBot > yTop) {
        ctx.fillRect(bx - halfW, yTop, halfW * 2 + 1, yBot - yTop);
      }
    }
  }
  if (cutX >= 0 && cutX <= chartRect.width) {
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.moveTo(cutX, 0);
    ctx.lineTo(cutX, chartRect.height);
    ctx.strokeStyle = state.replay.picking ? "#2962ff" : "rgba(41, 98, 255, 0.55)";
    ctx.lineWidth = state.replay.picking ? 1.5 : 1;
    ctx.stroke();
  }
  if (!state.replay.picking) {
    const bar = frameTv.series.bars().valueAt(targetIdx);
    if (bar && Number.isFinite(bar[4])) {
      const py = frameTv.ps.priceToCoordinate(bar[4], frameTv.fv);
      if (Number.isFinite(py)) {
        const lineStart = Math.max(0, cutX);
        if (lineStart < chartRect.width) {
          ctx.beginPath();
          ctx.setLineDash([2, 3]);
          ctx.moveTo(lineStart, py);
          ctx.lineTo(chartRect.width, py);
          ctx.strokeStyle = "rgba(41, 98, 255, 0.45)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        if (typeof drawAxisPriceTag === "function") drawAxisPriceTag(py, bar[4], "#2962ff");
      }
    }
  }
  ctx.restore();
}

let wasOverlayCleared = false;

function frame() {
  if (!state.visible || state.drawingsHidden) {
    if (!wasOverlayCleared) {
      ctx.clearRect(0, 0, chartRect.width, chartRect.height);
      if (axisRect.width > 0) axisCtx.clearRect(0, 0, axisRect.width, axisRect.height);
      wasOverlayCleared = true;
    }
    requestAnimationFrame(frame);
    return;
  }
  wasOverlayCleared = false;
  frameTv = tvChart();
  if (!legacyMigrated && frameTv) legacyMigrated = migrateLegacyShapes();
  syncOverlayBounds();
  ctx.clearRect(0, 0, chartRect.width, chartRect.height);
  if (axisRect.width > 0) axisCtx.clearRect(0, 0, axisRect.width, axisRect.height);
  try { drawReplayMask(); } catch {}
  for (const s of getShapes()) {
    drawShape(s, s.id === state.selectedId || state.selectedIds.has(s.id), s.id === state.hoverId);
  }
  if (state.magnetSnap) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(state.magnetSnap.x, state.magnetSnap.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(41, 98, 255, 0.22)";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#2962ff";
    ctx.stroke();
    ctx.restore();
  }
  if (state.selectBox) {
    const bx = Math.min(state.selectBox.startX, state.selectBox.curX);
    const by = Math.min(state.selectBox.startY, state.selectBox.curY);
    const bw = Math.abs(state.selectBox.curX - state.selectBox.startX);
    const bh = Math.abs(state.selectBox.curY - state.selectBox.startY);
    ctx.save();
    ctx.fillStyle = "rgba(41, 98, 255, 0.12)";
    ctx.strokeStyle = "#2962ff";
    ctx.lineWidth = 1;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.restore();
  }
  frameTv = null;
  const tvDialogOpen = Boolean(
    document.querySelector(
      '[data-name="symbol-search-items-dialog"], [data-dialog-name], [role="dialog"]:not(#tv-draw-modal-backdrop *), [data-name="indicators-dialog"]'
    )
  );
  overlay.style.display = state.visible && !tvDialogOpen ? "block" : "none";
  axisOverlay.style.display = state.visible && !tvDialogOpen && axisRect.width > 0 ? "block" : "none";
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__TV_DRAW_PRO__ = {
  toggle: () => {
    state.visible = !state.visible;
    statusPill.style.display = state.visible && !window.__TV_DRAW_MOBILE__ ? "flex" : "none";
    overlay.style.display = state.visible ? "block" : "none";
    axisOverlay.style.display = state.visible && axisRect.width > 0 ? "block" : "none";
    if (!state.visible) {
      propBar.style.display = "none";
      closePopover();
    } else {
      refreshPropBar();
    }
    refreshStatus();
  },
  selectTool: (id) => {
    selectTool(id || "cursor");
  },
  undo: () => {
    undoAction();
  },
  redo: () => {
    redoAction();
  },
  toggleMagnet: () => {
    if (!state.magnet) {
      state.magnet = true;
      state.magnetMode = "weak";
    } else if (state.magnetMode !== "strong") {
      state.magnetMode = "strong";
    } else {
      state.magnet = false;
    }
    refreshStatus();
  },
  toggleStay: () => {
    state.config.stayInDrawingMode = !state.config.stayInDrawingMode;
    saveConfig();
    refreshStatus();
  },
  toggleLockAll: () => {
    state.config.lockAll = !state.config.lockAll;
    saveConfig();
    refreshStatus();
  },
  toggleHideAll: () => {
    state.drawingsHidden = !state.drawingsHidden;
    refreshStatus();
    refreshPropBar();
  },
  toggleNativeMode: () => {
    state.nativeTvMode = !state.nativeTvMode;
    if (state.nativeTvMode) {
      selectTool("cursor");
      clearSelection();
      refreshPropBar();
    }
    refreshStatus();
  },
  cycleMagnet: () => {
    if (!state.magnet) {
      state.magnet = true;
      state.magnetMode = "weak";
    } else if (state.magnetMode !== "strong") {
      state.magnetMode = "strong";
    } else {
      state.magnet = false;
    }
    refreshStatus();
  },
  toggleStayMode: () => {
    state.config.stayInDrawingMode = !state.config.stayInDrawingMode;
    saveConfig();
    refreshStatus();
  },
  toggleReplay: () => {
    if (state.replay && state.replay.active) stopReplay();
    else startReplayPick();
    emitMobileState();
  },
  toggleFavorite: (toolId) => {
    if (!toolId || toolId === "cursor") return;
    const cur = new Set(Array.isArray(state.config.favorites) ? state.config.favorites : []);
    if (cur.has(toolId)) cur.delete(toolId);
    else cur.add(toolId);
    state.config.favorites = Array.from(cur);
    saveConfig();
    if (typeof refreshFavBar === "function") refreshFavBar();
    emitMobileState();
  },
  cloneSelected: () => {
    const s = getSelectedShape();
    if (!s) return;
    pushHistory();
    const copy = cloneShape(s);
    copy.id = uid();
    for (const pt of copy.pts) {
      if (pt && typeof pt.price === "number") pt.price *= 1.002;
    }
    getShapes().push(copy);
    setSingleSelection(copy.id);
    saveDb();
    refreshStatus();
    refreshPropBar();
  },
  toggleSelectedLock: () => {
    const s = getSelectedShape();
    if (!s) return;
    pushHistory();
    s.locked = !s.locked;
    saveDb();
    refreshPropBar();
  },
  deleteSelected: () => {
    const selShapes = getSelectedShapes();
    if (!selShapes.length) return;
    pushHistory();
    const delSet = new Set(selShapes.map((x) => x.id));
    state.db[state.ticker] = getShapes().filter((x) => !delSet.has(x.id));
    clearSelection();
    saveDb();
    refreshStatus();
    refreshPropBar();
  },
  clearSelection: () => {
    clearSelection();
    refreshPropBar();
  },
  finishDraft: () => {
    if (state.pathDraft) {
      state.pathDraft = null;
    }
    state.draft = null;
    saveDb();
    refreshStatus();
    refreshPropBar();
    selectTool("cursor");
  },
  cancelDraft: () => {
    if (state.draft) {
      const shapes = getShapes();
      const idx = shapes.indexOf(state.draft.shape);
      if (idx !== -1) shapes.splice(idx, 1);
      state.draft = null;
    }
    if (state.pathDraft) {
      const shapes = getShapes();
      const idx = shapes.indexOf(state.pathDraft.shape);
      if (idx !== -1) shapes.splice(idx, 1);
      state.pathDraft = null;
    }
    saveDb();
    refreshStatus();
    refreshPropBar();
    selectTool("cursor");
  },
  openSettings: () => {
    openSettingsModal(getSelectedShape());
  },
  openQrShare: () => {
    if (typeof openQrShareModal === "function") openQrShareModal();
  },
  openQrModal: () => {
    if (typeof openQrShareModal === "function") openQrShareModal();
  },
  createSyncShare: (mode) => (typeof createSyncShare === "function" ? createSyncShare(mode) : null),
  joinSyncRoom: (idOrUrl) => (typeof joinSyncRoom === "function" ? joinSyncRoom(idOrUrl) : null),
  stopSyncShare: () => {
    if (typeof stopSyncShare === "function") stopSyncShare();
  },
  backToSyncChart: () => (typeof backToSyncChart === "function" ? backToSyncChart() : false),
  getSyncState: () => (typeof syncState !== "undefined" ? { ...syncState } : null),
  exportDrawings: () => JSON.stringify(state.db),
  importDrawings: (raw) => {
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
      pushHistory();
      for (const [k, v] of Object.entries(parsed)) {
        if (Array.isArray(v)) state.db[k] = v;
      }
      saveDb();
      refreshStatus();
      refreshPropBar();
      return true;
    } catch {
      return false;
    }
  },
  getState: () => ({
    tool: state.tool,
    visible: state.visible,
    nativeTvMode: state.nativeTvMode,
    magnet: state.magnet,
    magnetMode: state.magnetMode,
    stayInDrawingMode: !!state.config.stayInDrawingMode,
    lockAll: !!state.config.lockAll,
    drawingsHidden: !!state.drawingsHidden,
    selectedId: state.selectedId,
    ticker: state.ticker,
    count: getShapes().length,
  }),
};

(() => {
  let touchSession = null;
  let lastTap = { time: 0, x: 0, y: 0 };

  function emitMouse(target, type, clientX, clientY) {
    const evt = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      button: 0,
      buttons: type === "mouseup" ? 0 : 1,
    });
    target.dispatchEvent(evt);
  }

  function hasInteractiveShapeAt(clientX, clientY) {
    const rect = overlay.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const shapes = getShapes();
    const sel = getSelectedShape();
    if (sel && !sel.locked && !state.config.lockAll) {
      if (hitTestBoxHandle(sel, sx, sy) || hitTestPoint(sel, sx, sy) !== -1) return sel;
    }
    for (let i = shapes.length - 1; i >= 0; i--) {
      const sh = shapes[i];
      if (!sh.locked && !state.config.lockAll) {
        if (hitTestBoxHandle(sh, sx, sy) || hitTestPoint(sh, sx, sy) !== -1) return sh;
      }
      if (hitTest(sh, sx, sy)) return sh;
    }
    return null;
  }

  function clearTouchTimers() {
    if (touchSession && touchSession.longPressTimer) {
      clearTimeout(touchSession.longPressTimer);
      touchSession.longPressTimer = null;
    }
  }

  let savedTouchCss = null;

  function lockTouchScroll() {
    if (savedTouchCss) return;
    const docEl = document.documentElement;
    savedTouchCss = {
      touchAction: docEl.style.touchAction,
      overscrollBehavior: docEl.style.overscrollBehavior,
    };
    docEl.style.touchAction = "none";
    docEl.style.overscrollBehavior = "none";
  }

  function unlockTouchScroll() {
    if (!savedTouchCss) return;
    const docEl = document.documentElement;
    docEl.style.touchAction = savedTouchCss.touchAction;
    docEl.style.overscrollBehavior = savedTouchCss.overscrollBehavior;
    savedTouchCss = null;
  }

  function cancelTouchSession() {
    if (!touchSession) return;
    clearTouchTimers();
    unlockTouchScroll();
    if (touchSession.captured && !(touchSession.isDrawMode && state.draft)) {
      emitMouse(window, "mouseup", touchSession.lastX, touchSession.lastY);
    }
    touchSession = null;
  }

  window.addEventListener(
    "touchstart",
    (e) => {
      if (state.nativeTvMode || !state.visible || state.drawingsHidden) return;
      if (modalCtx || popover.contains(e.target) || isUiTarget(e.target)) return;
      if (e.target && e.target.closest && e.target.closest('[data-name="menu-inner"], [role="menu"], [class*="drawer" i], [role="dialog"], [class*="menuWrap" i]')) return;
      if (e.touches.length > 1) {
        cancelTouchSession();
        return;
      }
      const t = e.touches[0];
      if (!t || !isChartAreaTarget(e.target) || !isInsideChart(t.clientX, t.clientY)) return;

      const isDrawMode = state.tool !== "cursor";
      const hitShape = isDrawMode ? null : hasInteractiveShapeAt(t.clientX, t.clientY);
      const shouldCapture = isDrawMode || Boolean(hitShape);

      touchSession = {
        id: t.identifier,
        target: e.target,
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        lastY: t.clientY,
        startTime: Date.now(),
        moved: false,
        captured: shouldCapture,
        isDrawMode,
        hitShape,
        longPressed: false,
        longPressTimer: null,
      };

      if (shouldCapture) {
        lockTouchScroll();
        e.preventDefault();
        e.stopPropagation();
        emitMouse(isDrawMode ? overlay : (e.target || overlay), "mousedown", t.clientX, t.clientY);
        if (state.pathDraft || hitShape) {
          touchSession.longPressTimer = setTimeout(() => {
            if (!touchSession || touchSession.moved) return;
            touchSession.longPressed = true;
            if (state.pathDraft) {
              emitMouse(overlay, "dblclick", touchSession.lastX, touchSession.lastY);
            } else if (touchSession.hitShape) {
              setSingleSelection(touchSession.hitShape.id);
              refreshPropBar();
              openSettingsModal(touchSession.hitShape);
            }
          }, 480);
        }
      }
    },
    { passive: false, capture: true }
  );

  window.addEventListener(
    "touchmove",
    (e) => {
      if (!touchSession) return;
      if (e.touches.length > 1) {
        cancelTouchSession();
        return;
      }
      const t = Array.from(e.touches).find((item) => item.identifier === touchSession.id) || e.touches[0];
      if (!t) return;
      touchSession.lastX = t.clientX;
      touchSession.lastY = t.clientY;
      if (Math.hypot(t.clientX - touchSession.startX, t.clientY - touchSession.startY) > 8) {
        touchSession.moved = true;
        clearTouchTimers();
      }
      if (touchSession.captured) {
        e.preventDefault();
        e.stopPropagation();
        emitMouse(window, "mousemove", t.clientX, t.clientY);
      }
    },
    { passive: false, capture: true }
  );

  window.addEventListener(
    "touchend",
    (e) => {
      if (!touchSession) return;
      const session = touchSession;
      clearTouchTimers();
      unlockTouchScroll();
      touchSession = null;

      if (session.captured) {
        e.preventDefault();
        e.stopPropagation();
        if (!session.longPressed) {
          emitMouse(window, "mouseup", session.lastX, session.lastY);
          if (!session.isDrawMode && !session.moved) {
            const now = Date.now();
            if (now - lastTap.time < 320 && Math.hypot(session.lastX - lastTap.x, session.lastY - lastTap.y) < 24) {
              emitMouse(window, "dblclick", session.lastX, session.lastY);
              lastTap.time = 0;
            } else {
              lastTap = { time: now, x: session.lastX, y: session.lastY };
            }
          }
        }
      } else if (!session.moved && Date.now() - session.startTime < 260) {
        if (state.selectedId || state.selectedIds.size) {
          clearSelection();
          refreshPropBar();
        }
      }
    },
    { passive: false, capture: true }
  );

  window.addEventListener("touchcancel", cancelTouchSession, { capture: true });
})();
  }

if (document.body && document.head) {
  startOverlay();
} else {
  window.addEventListener("DOMContentLoaded", startOverlay, { once: true });
}
}) ();

