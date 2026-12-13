  function tvChart() {
    try {
      const c = window.TradingViewApi && window.TradingViewApi.activeChart && window.TradingViewApi.activeChart();
      if (!c || (c.hasModel && !c.hasModel())) return null;
      const model = c.chartModel();
      const series = model.mainSeries();
      const ts = model.timeScale();
      const ps = series.priceScale();
      const fv = series.firstValue();
      if (fv === null || fv === undefined || ts.isEmpty?.()) return null;
      return { c, model, series, ts, ps, fv };
    } catch {
      return null;
    }
  }

  function resolutionSeconds(res) {
    const s = String(res || "").toUpperCase();
    const n = parseInt(s, 10) || 1;
    if (/^\d+$/.test(s)) return n * 60;
    if (s.endsWith("S")) return n;
    if (s.endsWith("H")) return n * 3600;
    if (s.endsWith("D")) return n * 86400;
    if (s.endsWith("W")) return n * 604800;
    if (s.endsWith("M")) return n * 2592000;
    return 60;
  }

  function detectTicker() {
    const tv = tvChart();
    if (tv) {
      try {
        return tv.c.symbol();
      } catch {}
    }
    return state.ticker || "DEFAULT";
  }

  function timeAtIndex(tv, idx) {
    const t = tv.ts.indexToTimePoint(idx);
    return typeof t === "number" ? t : null;
  }

  function clampTimeToBarIndex(tv, t) {
    const bars = tv.series.bars();
    const firstIdx = bars.firstIndex();
    const lastIdx = bars.lastIndex();
    const firstT = timeAtIndex(tv, firstIdx);
    const lastT = timeAtIndex(tv, lastIdx);
    const sec = resolutionSeconds(tv.c.resolution());
    if (firstT !== null && t < firstT) {
      return { clamped: true, idx: firstIdx - (firstT - t) / sec, firstIdx, lastIdx, firstT, lastT, sec };
    }
    if (lastT !== null && t >= lastT + sec) {
      return { clamped: true, idx: lastIdx + (t - lastT) / sec, firstIdx, lastIdx, firstT, lastT, sec };
    }
    if (lastT !== null && t >= lastT) {
      return { clamped: false, idx: lastIdx, t0: lastT, firstIdx, lastIdx, firstT, lastT, sec };
    }
    let idx = tv.ts.timePointToIndex(t);
    if (idx === null || idx === undefined) return null;
    let t0 = timeAtIndex(tv, idx);
    if (t0 !== null && t0 > t) {
      idx -= 1;
      t0 = timeAtIndex(tv, idx);
    }
    return { clamped: false, idx, t0, firstIdx, lastIdx, firstT, lastT, sec };
  }

  function timeToX(tv, t, subBar = false) {
    const info = clampTimeToBarIndex(tv, t);
    if (!info) return null;
    const spacing = tv.ts.barSpacing();
    if (info.clamped) {
      if (subBar) {
        if (info.firstT !== null && t < info.firstT) {
          return tv.ts.indexToCoordinate(info.firstIdx) + ((t - info.firstT) / info.sec - 0.5) * spacing;
        }
        return tv.ts.indexToCoordinate(info.lastIdx) + ((t - info.lastT) / info.sec - 0.5) * spacing;
      }
      if (info.firstT !== null && t < info.firstT) {
        return tv.ts.indexToCoordinate(info.firstIdx) - Math.ceil((info.firstT - t) / info.sec) * spacing;
      }
      return tv.ts.indexToCoordinate(info.lastIdx) + Math.floor((t - info.lastT) / info.sec) * spacing;
    }
    if (!subBar) {
      return tv.ts.indexToCoordinate(info.idx);
    }
    const t1 = info.idx < info.lastIdx ? timeAtIndex(tv, info.idx + 1) : (info.t0 !== null ? info.t0 + info.sec : null);
    let frac = 0.5;
    if (info.t0 !== null && t1 !== null && t1 > info.t0) {
      frac = Math.max(0, Math.min(1, (t - info.t0) / (t1 - info.t0)));
    }
    return tv.ts.indexToCoordinate(info.idx) + (frac - 0.5) * spacing;
  }

  function xToTime(tv, x) {
    const fi = tv.ts.coordinateToFloatIndex(x);
    const shifted = fi + 0.5;
    const bars = tv.series.bars();
    const firstIdx = bars.firstIndex();
    const lastIdx = bars.lastIndex();
    const firstT = timeAtIndex(tv, firstIdx);
    const lastT = timeAtIndex(tv, lastIdx);
    const sec = resolutionSeconds(tv.c.resolution());
    if (lastT !== null && shifted >= lastIdx + 1) {
      return lastT + (shifted - lastIdx) * sec;
    }
    if (firstT !== null && shifted <= firstIdx) {
      return firstT - (firstIdx - shifted) * sec;
    }
    const idx = Math.floor(shifted);
    const frac = shifted - idx;
    const t0 = timeAtIndex(tv, idx);
    const t1 = idx < lastIdx ? timeAtIndex(tv, idx + 1) : (t0 !== null ? t0 + sec : null);
    if (t0 !== null && t1 !== null) return t0 + frac * (t1 - t0);
    if (t0 !== null) return t0 + frac * sec;
    if (firstT !== null) return firstT + (shifted - firstIdx) * sec;
    return null;
  }

  function timeToBarIndex(tv, t) {
    if (!tv || t == null || !Number.isFinite(t)) return null;
    const info = clampTimeToBarIndex(tv, t);
    return info ? Math.round(info.idx) : null;
  }

  function barIndexToTime(tv, barIdx) {
    if (!tv || barIdx == null || !Number.isFinite(barIdx)) return null;
    const idx = Math.round(barIdx);
    const bars = tv.series.bars();
    const firstIdx = bars.firstIndex();
    const lastIdx = bars.lastIndex();
    const sec = resolutionSeconds(tv.c.resolution());
    if (idx < firstIdx) {
      const firstT = timeAtIndex(tv, firstIdx);
      return firstT !== null ? firstT - (firstIdx - idx) * sec : null;
    }
    if (idx > lastIdx) {
      const lastT = timeAtIndex(tv, lastIdx);
      return lastT !== null ? lastT + (idx - lastIdx) * sec : null;
    }
    return timeAtIndex(tv, idx);
  }

  let frameTv = null;
  let lastScreenCache = new WeakMap();

  function toChartPt(sx, sy) {
    const tv = frameTv || tvChart();
    if (!tv) return { time: null, price: null };
    return { time: xToTime(tv, sx), price: tv.ps.coordinateToPrice(sy, tv.fv) };
  }

  function toScreenPt(pt, opts) {
    const tv = frameTv || tvChart();
    const subBar = Boolean(opts && typeof opts === "object" && opts.subBar);
    if (tv && pt.time != null && pt.price != null) {
      const x = timeToX(tv, pt.time, subBar);
      const y = tv.ps.priceToCoordinate(pt.price, tv.fv);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        const p = { x, y };
        lastScreenCache.set(pt, p);
        return p;
      }
    }
    return lastScreenCache.get(pt) || { x: -99999, y: -99999 };
  }

  function toShapeScreenPts(shape) {
    const subBar = Boolean(shape && (shape.tool === "brush" || shape.tool === "highlighter"));
    return subBar ? shape.pts.map((pt) => toScreenPt(pt, { subBar: true })) : shape.pts.map(toScreenPt);
  }

  function magnetPoint(sx, sy) {
    const tv = frameTv || tvChart();
    if (!tv) return null;
    const idx = Math.round(tv.ts.coordinateToFloatIndex(sx));
    const bar = tv.series.bars().valueAt(idx);
    if (!bar) return null;
    const bx = tv.ts.indexToCoordinate(idx);
    if (!Number.isFinite(bx)) return null;
    const ys = [bar[1], bar[2], bar[3], bar[4]]
      .map((p) => tv.ps.priceToCoordinate(p, tv.fv))
      .filter((y) => Number.isFinite(y));
    if (!ys.length) return null;
    const yHigh = Math.min(...ys);
    const yLow = Math.max(...ys);
    if (sy <= yHigh) return { x: bx, y: yHigh };
    if (sy >= yLow) return { x: bx, y: yLow };
    let bestY = ys[0];
    let bestDy = Math.abs(ys[0] - sy);
    for (let i = 1; i < ys.length; i++) {
      const dy = Math.abs(ys[i] - sy);
      if (dy < bestDy) {
        bestDy = dy;
        bestY = ys[i];
      }
    }
    return { x: bx, y: bestY };
  }

  function migrateLegacyShapes() {
    const tv = tvChart();
    if (!tv) return false;
    let changed = false;
    for (const key of Object.keys(state.db)) {
      const arr = state.db[key];
      if (!Array.isArray(arr)) continue;
      for (const s of arr) {
        if (!s || !Array.isArray(s.pts)) continue;
        for (const pt of s.pts) {
          if (pt.time === undefined && pt.x !== undefined) {
            pt.time = xToTime(tv, pt.x);
            if (pt.price == null) pt.price = tv.ps.coordinateToPrice((pt.yNorm || 0.5) * tv.ps.height(), tv.fv);
            delete pt.x;
            delete pt.yNorm;
            changed = true;
          }
        }
      }
    }
    const sym = detectTicker();
    for (const legacyKey of ["LIVE", "DEFAULT"]) {
      if (legacyKey !== sym && Array.isArray(state.db[legacyKey]) && state.db[legacyKey].length) {
        if (!Array.isArray(state.db[sym])) state.db[sym] = [];
        state.db[sym] = state.db[sym].concat(state.db[legacyKey]);
        delete state.db[legacyKey];
        changed = true;
      }
    }
    if (changed) saveDb();
    return true;
  }

  function mapTvApiNameToTool(name) {
    const n = String(name || "").toLowerCase();
    if (n.includes("info_line")) return "infoline";
    if (n.includes("trend_angle")) return "trendangle";
    if (n.includes("horizontal_ray") || n.includes("horz_ray")) return "hray";
    if (n.includes("horizontal_line") || n.includes("horz_line")) return "hline";
    if (n.includes("vertical_line") || n.includes("vert_line")) return "vline";
    if (n.includes("cross_line")) return "cross";
    if (n.includes("extended")) return "ext";
    if (n.includes("ray")) return "ray";
    if (n.includes("trend_line")) return "trend";
    if (n.includes("flat")) return "flatchannel";
    if (n.includes("disjoint")) return "disjointchannel";
    if (n.includes("regression")) return "regression";
    if (n.includes("parallel_channel")) return "channel";
    if (n.includes("schiff_pitchfork_2") || n.includes("modified_schiff")) return "modschiff";
    if (n.includes("inside_pitchfork")) return "inside";
    if (n.includes("schiff")) return "schiff";
    if (n.includes("pitchfork")) return "pitchfork";
    if (n.includes("fib_trend_ext") || n.includes("fib_extension")) return "fibext";
    if (n.includes("fib_channel")) return "fibchannel";
    if (n.includes("fib_speed_resist_fan") || n.includes("fib_speed_resistance_fan")) return "fibfan";
    if (n.includes("fib_speed_resist_arcs") || n.includes("fib_speed_resistance_arcs")) return "fibarcs";
    if (n.includes("fib_circles")) return "fibcircles";
    if (n.includes("pitchfan")) return "pitchfan";
    if (n.includes("sine")) return "sineline";
    if (n.includes("time_cycles")) return "timecycles";
    if (n.includes("trend_based_fib_time") || n.includes("fib_time_ext")) return "fibtimeext";
    if (n.includes("fib_spiral")) return "fibspiral";
    if (n.includes("fib_wedge")) return "fibwedge";
    if (n.includes("fib_time")) return "fibtime";
    if (n.includes("fib")) return "fibo";
    if (n.includes("gannbox_fan") || n.includes("gann_fan")) return "gannfan";
    if (n.includes("gann")) return "gannbox";
    if (n.includes("cyclic")) return "cyclic";
    if (n.includes("xabcd") || n.includes("5points_pattern")) return "xabcd";
    if (n.includes("cypher")) return "cypher";
    if (n.includes("abcd")) return "abcd";
    if (n.includes("head_and_shoulders")) return "headshoulders";
    if (n.includes("three_drives")) return "threedrives";
    if (n.includes("elliott_impulse")) return "elliott12345";
    if (n.includes("elliott_correction")) return "elliottabc";
    if (n.includes("elliott_triangle")) return "elliottabcde";
    if (n.includes("elliott_double")) return "elliottwxy";
    if (n.includes("elliott_triple")) return "elliottwxyxz";
    if (n.includes("sector")) return "sector";
    if (n.includes("anchored_vwap")) return "anchoredvwap";
    if (n.includes("bars_pattern")) return "barspattern";
    if (n.includes("ghost_feed")) return "ghostfeed";
    if (n.includes("pattern") || n.includes("elliott")) return "pattern";
    if (n.includes("long_position") || n.includes("risk_reward_long")) return "long";
    if (n.includes("short_position") || n.includes("risk_reward_short")) return "short";
    if (n.includes("date_and_price")) return "datepricerange";
    if (n.includes("date_range")) return "daterange";
    if (n.includes("price_range")) return "measure";
    if (n.includes("highlighter")) return "highlighter";
    if (n.includes("brush")) return "brush";
    if (n.includes("arrow_up")) return "arrowup";
    if (n.includes("arrow_down")) return "arrowdown";
    if (n.includes("arrow")) return "arrow";
    if (n.includes("triangle")) return "triangle";
    if (n.includes("circle")) return "circle";
    if (n.includes("ellipse")) return "ellipse";
    if (n.includes("rectangle") || n.includes("rect")) return "box";
    if (n.includes("path") || n.includes("polyline") || n.includes("curve")) return "path";
    if (n.includes("price_label")) return "pricelabel";
    if (n.includes("price_note")) return "pricenote";
    if (n.includes("text_note")) return "textnote";
    if (n.includes("signpost")) return "signpost";
    if (n.includes("flag")) return "flag";
    if (n.includes("comment")) return "comment";
    if (n.includes("callout")) return "callout";
    if (n.includes("table")) return "table";
    if (n.includes("note")) return "note";
    if (n.includes("text")) return "text";
    return "trend";
  }

  function importFromTradingView(removeOriginals = false) {
    const tv = tvChart();
    if (!tv) return { imported: 0, skipped: 0 };
    const all = tv.c.getAllShapes ? tv.c.getAllShapes() : [];
    const shapes = getShapes();
    const existingTvIds = new Set(shapes.map((s) => s.tvNativeId).filter(Boolean));
    let imported = 0;
    let skipped = 0;
    const toRemove = [];

    for (const item of all) {
      if (existingTvIds.has(item.id)) {
        skipped++;
        if (removeOriginals) toRemove.push(item.id);
        continue;
      }
      try {
        const sh = tv.c.getShapeById(item.id);
        if (!sh) continue;
        const rawPts = sh.getPoints ? sh.getPoints() : [];
        if (!rawPts || !rawPts.length) continue;
        const props = sh.getProperties ? sh.getProperties() : {};
        const tool = mapTvApiNameToTool(item.name);

        const pts = rawPts.map((p) => ({
          time: p.time ?? p.timestamp ?? null,
          price: p.price ?? null,
        }));
        if (pts.some((p) => p.time == null || p.price == null)) continue;

        const mapped = tvPropsToOverlayProps(props, tool) || {};
        let rrRatio = state.config.rrRatio;
        if ((tool === "long" || tool === "short") && typeof props.profitLevel === "number" && typeof props.stopLevel === "number" && props.stopLevel > 0) {
          rrRatio = Math.max(0.1, Number((props.profitLevel / props.stopLevel).toFixed(2)));
        }

        const baseShape = {
          id: Date.now() + Math.random(),
          tvNativeId: item.id,
          tool,
          color: state.config.color,
          fillColor: props.linecolor || props.color || state.config.fillColor,
          fillOpacity: state.config.fillOpacity,
          lineStyle: "solid",
          lineWidth: state.config.lineWidth,
          extendLeft: !!props.extendLeft,
          extendRight: !!props.extendRight,
          showMidline: props.showMidline !== false && props.middleLine !== false,
          showMidpoint: !!props.showMiddlePoint,
          leftEnd: props.leftEnd === 1 ? "arrow" : "normal",
          rightEnd: props.rightEnd === 1 ? "arrow" : "normal",
          text: props.text || "",
          textColor: "#d1d4dc",
          fontSize: 14,
          boldText: !!props.bold,
          italicText: !!props.italic,
          rrRatio,
          pts,
        };
        shapes.push(Object.assign(baseShape, mapped));
        imported++;
        if (removeOriginals) toRemove.push(item.id);
      } catch {}
    }

    if (removeOriginals) {
      for (const id of toRemove) {
        try { tv.c.removeEntity(id); } catch {}
      }
    }
    if (imported > 0) {
      saveDb();
      refreshStatus();
      refreshPropBar();
      if (typeof window.tvDrawLog === "function") {
        window.tvDrawLog(`Imported ${imported} drawing(s) from TradingView`);
      }
    }
    return { imported, skipped };
  }

  const overlay = document.createElement("canvas");
  overlay.id = "tv-draw-overlay";
  Object.assign(overlay.style, {
    position: "fixed",
    zIndex: "5",
    pointerEvents: "none",
    left: "0px",
    top: "0px",
  });
  document.body.appendChild(overlay);
  const ctx = overlay.getContext("2d");

  const axisOverlay = document.createElement("canvas");
  axisOverlay.id = "tv-draw-axis-overlay";
  Object.assign(axisOverlay.style, {
    position: "fixed",
    zIndex: "5",
    pointerEvents: "none",
    left: "0px",
    top: "0px",
  });
  document.body.appendChild(axisOverlay);
  const axisCtx = axisOverlay.getContext("2d");

  let chartPane = null;
  let axisPane = null;
  let chartRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  let axisRect = { left: 0, top: 0, width: 0, height: 0 };
  let lastOverlayBox = "";
  let lastAxisBox = "";
  let lastPaneScanAt = 0;

  function isMatchingAxisRect(r, paneRect) {
    return (
      r.width >= 24 &&
      r.width <= 180 &&
      Math.abs(r.top - paneRect.top) <= 3 &&
      Math.abs(r.height - paneRect.height) <= 3 &&
      Math.abs(r.left - paneRect.right) <= 4
    );
  }

  function scanCanvases() {
    const tv = frameTv || tvChart();
    const canvases = document.querySelectorAll("canvas");
    let w = 0;
    let h = 0;
    if (tv) {
      try {
        w = tv.ts.width();
        h = tv.model.panes()[0].height();
      } catch {}
    }
    let best = null;
    let bestArea = 0;
    let bestRect = null;
    const rects = [];
    for (const c of canvases) {
      if (c === overlay || c === axisOverlay) continue;
      const r = c.getBoundingClientRect();
      rects.push([c, r]);
      if (!bestRect && w && h && Math.abs(r.width - w) < 2 && Math.abs(r.height - h) < 2) {
        best = c;
        bestRect = r;
      } else if (!bestRect && r.width > 250 && r.height > 180 && r.width * r.height > bestArea) {
        bestArea = r.width * r.height;
        best = c;
      }
    }
    chartPane = best;
    if (!best) return { paneRect: null, axRect: null };
    const paneRect = bestRect || best.getBoundingClientRect();
    let axCanvas = null;
    let axRect = null;
    for (const [c, r] of rects) {
      if (isMatchingAxisRect(r, paneRect)) {
        axCanvas = c;
        axRect = r;
        break;
      }
    }
    axisPane = axCanvas;
    return { paneRect, axRect };
  }

  function applyCanvasBox(el, c, r, prevKey, dpr) {
    const key = `${r.left}|${r.top}|${r.width}|${r.height}|${dpr}`;
    if (key !== prevKey) {
      el.style.left = `${r.left}px`;
      el.style.top = `${r.top}px`;
      el.style.width = `${r.width}px`;
      el.style.height = `${r.height}px`;
      const targetW = Math.round(r.width * dpr);
      const targetH = Math.round(r.height * dpr);
      if (el.width !== targetW || el.height !== targetH) {
        el.width = targetW;
        el.height = targetH;
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return key;
  }

  function syncOverlayBounds() {
    let r = null;
    let ax = null;
    if (chartPane && chartPane.isConnected) {
      const cr = chartPane.getBoundingClientRect();
      if (cr.width > 100 && cr.height > 100) {
        r = cr;
        if (axisPane && axisPane.isConnected) {
          const ar = axisPane.getBoundingClientRect();
          if (isMatchingAxisRect(ar, r)) ax = ar;
          else axisPane = null;
        }
      } else {
        chartPane = null;
      }
    }
    if (!r || (!axisPane && performance.now() - lastPaneScanAt > 500)) {
      lastPaneScanAt = performance.now();
      const scanned = scanCanvases();
      r = scanned.paneRect;
      ax = scanned.axRect;
    }
    if (!r) return;
    chartRect = r;
    const dpr = window.devicePixelRatio || 1;
    lastOverlayBox = applyCanvasBox(overlay, ctx, r, lastOverlayBox, dpr);
    if (ax) {
      axisRect = ax;
      if (axisOverlay.style.display !== "block") axisOverlay.style.display = "block";
      lastAxisBox = applyCanvasBox(axisOverlay, axisCtx, ax, lastAxisBox, dpr);
    } else {
      axisRect = { left: r.right, top: r.top, width: 0, height: r.height };
      if (axisOverlay.style.display !== "none") axisOverlay.style.display = "none";
      lastAxisBox = "";
    }
  }

  function isInsideChart(clientX, clientY) {
    return (
      clientX >= chartRect.left &&
      clientX <= chartRect.right &&
      clientY >= chartRect.top &&
      clientY <= chartRect.bottom
    );
  }

