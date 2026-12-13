  function hitRadius(base) {
    const mobile =
      Boolean(window.__TV_DRAW_MOBILE__) ||
      (typeof navigator !== "undefined" &&
        navigator.maxTouchPoints > 0 &&
        window.matchMedia &&
        window.matchMedia("(pointer: coarse)").matches);
    return mobile ? base + 10 : base;
  }

  function setLineDash(style) {
    if (style === "dash") ctx.setLineDash([6, 4]);
    else if (style === "dot") ctx.setLineDash([2, 3]);
    else ctx.setLineDash([]);
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  const BOX_HANDLE_TOOLS = new Set(["box", "ellipse", "fibo", "gannbox", "gannfixed", "gannsquare", "measure", "daterange", "datepricerange"]);

  function getBoxHandleDefs(shape) {
    const pts = toShapeScreenPts(shape);
    const a = pts[0];
    const b = pts[1] || a;
    const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
    const minY = Math.min(a.y, b.y), maxY = Math.max(a.y, b.y);
    const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
    return [
      { key: "nw", x: minX, y: minY, kind: "corner" },
      { key: "n",  x: midX, y: minY, kind: "edge" },
      { key: "ne", x: maxX, y: minY, kind: "corner" },
      { key: "w",  x: minX, y: midY, kind: "edge" },
      { key: "e",  x: maxX, y: midY, kind: "edge" },
      { key: "sw", x: minX, y: maxY, kind: "corner" },
      { key: "s",  x: midX, y: maxY, kind: "edge" },
      { key: "se", x: maxX, y: maxY, kind: "corner" },
    ];
  }

  function hitTestBoxHandle(shape, sx, sy) {
    if (shape.tool === "table" && shape._tableHandles) {
      for (const h of shape._tableHandles) {
        if (Math.hypot(sx - h.x, sy - h.y) <= hitRadius(10)) return h;
      }
      return null;
    }
    if (!BOX_HANDLE_TOOLS.has(shape.tool)) return null;
    for (const h of getBoxHandleDefs(shape)) {
      if (Math.hypot(sx - h.x, sy - h.y) <= hitRadius(10)) return h;
    }
    return null;
  }

  function hitTestTableCell(shape, sx, sy) {
    if (shape.tool !== "table" || !shape._tableCells) return null;
    for (const cell of shape._tableCells) {
      if (sx >= cell.x && sx <= cell.x + cell.w && sy >= cell.y && sy <= cell.y + cell.h) {
        return { r: cell.r, c: cell.c };
      }
    }
    return null;
  }

  const SINGLE_PT_MOVE_TOOLS = new Set(["text", "note", "comment", "pricelabel", "signpost", "flag", "table"]);

  const BOX_BOUNDS_TOOLS = new Set(["box", "circle", "ellipse", "measure", "daterange", "datepricerange", "fibo", "gannbox", "gannfixed", "gannsquare"]);

  function getLongShortBounds(a, b, rrRatio, isLong) {
    const x = Math.min(a.x, b.x);
    const w = Math.max(Math.abs(b.x - a.x), 2);
    const riskPx = Math.max(Math.abs(b.y - a.y), 1);
    const tpPx = riskPx * (rrRatio || 1);
    const topY = isLong ? a.y - tpPx : a.y - riskPx;
    const botY = isLong ? a.y + riskPx : a.y + tpPx;
    return { x, w, riskPx, tpPx, topY, botY };
  }

  function getChannelGeometry(shape, a, b, c) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    let p2a, p2b;
    if (shape.tool === "channel" || shape.tool === "fibchannel") {
      const lineYAtC = Math.abs(dx) > 1 ? a.y + (dy * (c.x - a.x)) / dx : a.y;
      const dyOff = c.y - lineYAtC;
      p2a = { x: a.x, y: a.y + dyOff };
      p2b = { x: b.x, y: b.y + dyOff };
    } else {
      p2a = { x: a.x, y: c.y };
      p2b = { x: b.x, y: shape.tool === "flatchannel" ? c.y : c.y - dy };
    }
    const m1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const m2 = { x: (p2a.x + p2b.x) / 2, y: (p2a.y + p2b.y) / 2 };
    return { p2a, p2b, m1, m2 };
  }

  function hitTestPoint(shape, sx, sy) {
    if (SINGLE_PT_MOVE_TOOLS.has(shape.tool)) return -1;
    if (shape.tool === "regression" && shape._regHandles) {
      for (let i = 0; i < shape._regHandles.length; i++) {
        const hp = shape._regHandles[i];
        if (Math.hypot(sx - hp.x, sy - hp.y) <= hitRadius(12)) return i;
      }
      return -1;
    }
    if (shape.tool === "sector" && shape._sectorHandles) {
      for (let i = 0; i < shape._sectorHandles.length; i++) {
        const hp = shape._sectorHandles[i];
        if (Math.hypot(sx - hp.x, sy - hp.y) <= hitRadius(12)) return i;
      }
      return -1;
    }
    const pts = toShapeScreenPts(shape);
    const ptR = hitRadius(10);
    if (["channel", "flatchannel", "disjointchannel", "fibchannel"].includes(shape.tool) && pts.length >= 3) {
      const a = pts[0], b = pts[1], c = pts[2];
      const { p2a, p2b, m1, m2 } = getChannelGeometry(shape, a, b, c);
      if (shape.tool === "channel" || shape.tool === "fibchannel") {
        if (Math.hypot(sx - m1.x, sy - m1.y) <= ptR) return "m1";
        if (Math.hypot(sx - m2.x, sy - m2.y) <= ptR) return "m2";
      }
      if (Math.hypot(sx - a.x, sy - a.y) <= ptR) return 0;
      if (Math.hypot(sx - b.x, sy - b.y) <= ptR) return 1;
      if (Math.hypot(sx - p2a.x, sy - p2a.y) <= ptR) return "p2a";
      if (Math.hypot(sx - p2b.x, sy - p2b.y) <= ptR) return "p2b";
      return -1;
    }
    if (shape.tool === "long" || shape.tool === "short") {
      const a = pts[0];
      const b = pts[1] || a;
      const { x, w, riskPx, tpPx } = getLongShortBounds(a, b, shape.rrRatio, shape.tool === "long");
      const isLong = shape.tool === "long";
      const tpY = isLong ? a.y - tpPx : a.y + tpPx;
      const slY = isLong ? a.y + riskPx : a.y - riskPx;
      const candidates = [
        { key: 0, hx: a.x, hy: a.y },
        { key: "sl", hx: a.x, hy: slY },
        { key: "tp", hx: a.x, hy: tpY },
        { key: "lsWidth", hx: x + w, hy: a.y },
      ];
      let bestKey = -1;
      let bestDist = ptR;
      for (const c of candidates) {
        const d = Math.hypot(sx - c.hx, sy - c.hy);
        if (d <= bestDist) {
          bestDist = d;
          bestKey = c.key;
        }
      }
      return bestKey;
    }
    for (let i = 0; i < pts.length; i++) {
      if (Math.hypot(sx - pts[i].x, sy - pts[i].y) <= ptR) return i;
    }
    return -1;
  }

  function hitTest(shape, sx, sy) {
    const pts = toShapeScreenPts(shape);
    if (!pts.length) return false;
    const a = pts[0];
    const b = pts[1] || a;
    if (shape.tool === "regression" && shape._regBounds) {
      const rb = shape._regBounds;
      return sx >= rb.minX - 6 && sx <= rb.maxX + 6 && sy >= rb.minY - 6 && sy <= rb.maxY + 6;
    }
    if (BOX_BOUNDS_TOOLS.has(shape.tool)) {
      const minX = Math.min(a.x, b.x) - 6;
      const maxX = Math.max(a.x, b.x) + 6;
      const minY = Math.min(a.y, b.y) - 6;
      const maxY = Math.max(a.y, b.y) + 6;
      return sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
    }
    if (shape.tool === "long" || shape.tool === "short") {
      const ls = getLongShortBounds(a, b, shape.rrRatio, shape.tool === "long");
      return sx >= ls.x - 6 && sx <= ls.x + ls.w + 6 && sy >= ls.topY - 6 && sy <= ls.botY + 6;
    }
    if (shape.tool === "hline") return Math.abs(sy - a.y) < 8;
    if (shape.tool === "hray") return Math.abs(sy - a.y) < 8 && sx >= a.x - 6;
    if (shape.tool === "vline" || shape.tool === "fibtime" || shape.tool === "cyclic" || shape.tool === "fibtimeext") return Math.abs(sx - a.x) < 10 || Math.abs(sx - b.x) < 10;
    if (shape.tool === "anchoredvwap" || shape.tool === "anchoredvp") return Math.hypot(sx - a.x, sy - a.y) < 18 || (sx >= a.x - 6 && Math.abs(sy - a.y) < 36);
    if (shape.tool === "sector") {
      const c = pts[2] || { x: b.x, y: b.y + 40 };
      const r = Math.max(12, Math.hypot(b.x - a.x, b.y - a.y));
      const d = Math.hypot(sx - a.x, sy - a.y);
      if (d > r + 8) return false;
      if (d <= 10) return true;
      const ang1 = Math.atan2(b.y - a.y, b.x - a.x);
      const ang2 = Math.atan2(c.y - a.y, c.x - a.x);
      const sweep = Math.atan2(Math.sin(ang2 - ang1), Math.cos(ang2 - ang1));
      const angP = Math.atan2(sy - a.y, sx - a.x);
      const rel = Math.atan2(Math.sin(angP - ang1), Math.cos(angP - ang1));
      if (sweep >= 0) return rel >= -0.08 && rel <= sweep + 0.08;
      return rel <= 0.08 && rel >= sweep - 0.08;
    }
    if (shape.tool === "ghostfeed") {
      for (let i = 0; i < pts.length - 1; i++) {
        if (distToSegment(sx, sy, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) < 26) return true;
      }
      return Math.hypot(sx - a.x, sy - a.y) < 18;
    }
    if (shape.tool === "barspattern" && shape._bpBounds) {
      const bb = shape._bpBounds;
      return sx >= bb.minX - 10 && sx <= bb.maxX + 10 && sy >= bb.minY - 10 && sy <= bb.maxY + 10;
    }
    if (shape.tool === "forecast") {
      const cp = { x: b.x, y: a.y };
      let px = a.x, py = a.y;
      for (let t = 1; t <= 12; t++) {
        const u = t / 12;
        const m = 1 - u;
        const nx = m * m * a.x + 2 * m * u * cp.x + u * u * b.x;
        const ny = m * m * a.y + 2 * m * u * cp.y + u * u * b.y;
        if (distToSegment(sx, sy, px, py, nx, ny) < 12) return true;
        px = nx;
        py = ny;
      }
      return (Math.abs(sx - a.x) < 70 && sy >= a.y - 44 && sy <= a.y + 10) || (Math.abs(sx - b.x) < 95 && sy >= b.y - 10 && sy <= b.y + 72);
    }
    if (shape.tool === "frvp") {
      const minX = Math.min(a.x, b.x) - 8, maxX = Math.max(a.x, b.x) + 8;
      const minY = Math.min(a.y, b.y) - 8, maxY = Math.max(a.y, b.y) + 8;
      return sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
    }
    if (shape.tool === "fibspiral" || shape.tool === "fibwedge" || shape.tool === "barspattern") {
      const c = pts[2] || b;
      const minX = Math.min(a.x, b.x, c.x) - 16, maxX = Math.max(a.x, b.x, c.x) + 16;
      const minY = Math.min(a.y, b.y, c.y) - 16, maxY = Math.max(a.y, b.y, c.y) + 16;
      return sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
    }
    if (shape.tool === "cross") return Math.abs(sx - a.x) < 8 || Math.abs(sy - a.y) < 8;
    if (["text", "textnote", "pricenote", "note", "table", "callout", "comment", "pricelabel", "signpost", "flag"].includes(shape.tool)) {
      if (shape._hitRects) {
        for (const r of shape._hitRects) {
          if (sx >= r.x - 6 && sx <= r.x + r.w + 6 && sy >= r.y - 6 && sy <= r.y + r.h + 6) return true;
        }
      }
      if (["textnote", "pricenote", "callout"].includes(shape.tool) && pts.length >= 2) {
        if (distToSegment(sx, sy, a.x, a.y, b.x, b.y) < 10) return true;
      }
      return Math.hypot(sx - a.x, sy - a.y) < 24;
    }
    if (["arrowup", "arrowdown"].includes(shape.tool)) return Math.hypot(sx - a.x, sy - a.y) < 32;
    if (["channel", "flatchannel", "disjointchannel", "fibchannel"].includes(shape.tool)) {
      const c = pts[2] || { x: b.x, y: a.y + 50 };
      const { p2a, p2b } = getChannelGeometry(shape, a, b, c);
      if (distToSegment(sx, sy, a.x, a.y, b.x, b.y) < 8 || distToSegment(sx, sy, p2a.x, p2a.y, p2b.x, p2b.y) < 8) return true;
      const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
      const minY = Math.min(a.y, b.y, p2a.y, p2b.y), maxY = Math.max(a.y, b.y, p2a.y, p2b.y);
      return sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
    }
    if (["fibfan", "fibarcs", "fibcircles", "sineline", "timecycles"].includes(shape.tool)) {
      if (shape.tool === "fibarcs" || shape.tool === "fibcircles") {
        const r = Math.hypot(b.x - a.x, b.y - a.y);
        const center = shape.tool === "fibarcs" ? b : a;
        return Math.hypot(sx - center.x, sy - center.y) <= r * 1.65 + 8;
      }
      if (shape.tool === "timecycles") return Math.abs(sy - a.y) < 40;
      const minX = Math.min(a.x, b.x) - 10, maxX = Math.max(a.x, b.x) + 10;
      const minY = Math.min(a.y, b.y) - 10, maxY = Math.max(a.y, b.y) + 10;
      return sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
    }
    if (shape.tool === "pitchfan") {
      const c = pts[2] || { x: b.x, y: b.y + 40 };
      for (const f of [0, 0.5, 1]) {
        const tx = b.x + (c.x - b.x) * f, ty = b.y + (c.y - b.y) * f;
        const rdx = tx - a.x, rdy = ty - a.y;
        const rk = 4000 / (Math.hypot(rdx, rdy) || 1);
        if (distToSegment(sx, sy, a.x, a.y, a.x + rdx * rk, a.y + rdy * rk) < 8) return true;
      }
      return distToSegment(sx, sy, b.x, b.y, c.x, c.y) < 8;
    }
    if (shape.tool === "regression") {
      const minX = Math.min(a.x, b.x) - 6, maxX = Math.max(a.x, b.x) + 6;
      const minY = Math.min(a.y, b.y) - 40, maxY = Math.max(a.y, b.y) + 40;
      return sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
    }
    if (["pitchfork", "schiff", "modschiff", "inside"].includes(shape.tool)) {
      const c = pts[2] || { x: b.x, y: b.y + 40 };
      let origin = a, tine1 = b, tine2 = c, mid = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
      if (shape.tool === "schiff") origin = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      else if (shape.tool === "modschiff") origin = { x: a.x, y: (a.y + b.y) / 2 };
      else if (shape.tool === "inside") {
        origin = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        tine1 = a; tine2 = b; mid = c;
      }
      const dx = mid.x - origin.x, dy = mid.y - origin.y;
      const k = 4000 / (Math.hypot(dx, dy) || 1);
      if (distToSegment(sx, sy, tine1.x, tine1.y, tine2.x, tine2.y) < 8) return true;
      if (distToSegment(sx, sy, origin.x, origin.y, mid.x + dx * k, mid.y + dy * k) < 8) return true;
      if (distToSegment(sx, sy, tine1.x, tine1.y, tine1.x + dx * k, tine1.y + dy * k) < 8) return true;
      if (distToSegment(sx, sy, tine2.x, tine2.y, tine2.x + dx * k, tine2.y + dy * k) < 8) return true;
      return false;
    }
    if (shape.tool === "ray" || shape.tool === "ext") {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const k = 4000 / len;
      const p1 = shape.tool === "ext" ? { x: a.x - dx * k, y: a.y - dy * k } : a;
      const p2 = { x: b.x + dx * k, y: b.y + dy * k };
      return distToSegment(sx, sy, p1.x, p1.y, p2.x, p2.y) < 8;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      if (distToSegment(sx, sy, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) < 8) return true;
    }
    if (["trend", "infoline", "box", "circle", "ellipse", "triangle", "channel", "hline", "hray", "vline"].includes(shape.tool)) {
      if ((shape.text || shape.id === state.hoverId || shape.id === state.selectedId) && hitTestShapeText(shape, sx, sy)) {
        return true;
      }
    }
    return false;
  }

  function shapeIntersectsBox(shape, minX, maxX, minY, maxY) {
    const pts = toShapeScreenPts(shape);
    if (!pts.length) return false;
    const a = pts[0];
    const b = pts[1] || a;
    if (shape.tool === "hline") return a.y >= minY && a.y <= maxY;
    if (shape.tool === "hray") return a.y >= minY && a.y <= maxY && maxX >= a.x;
    if (shape.tool === "vline") return a.x >= minX && a.x <= maxX;
    if (shape.tool === "cross") return (a.x >= minX && a.x <= maxX) || (a.y >= minY && a.y <= maxY);
    if (shape.tool === "regression" && shape._regBounds) {
      const rb = shape._regBounds;
      return rb.maxX >= minX && rb.minX <= maxX && rb.maxY >= minY && rb.minY <= maxY;
    }
    if (BOX_BOUNDS_TOOLS.has(shape.tool)) {
      const sx1 = Math.min(a.x, b.x), sx2 = Math.max(a.x, b.x);
      const sy1 = Math.min(a.y, b.y), sy2 = Math.max(a.y, b.y);
      return sx2 >= minX && sx1 <= maxX && sy2 >= minY && sy1 <= maxY;
    }
    if (shape.tool === "long" || shape.tool === "short") {
      const ls = getLongShortBounds(a, b, shape.rrRatio, shape.tool === "long");
      return ls.x + ls.w >= minX && ls.x <= maxX && ls.botY >= minY && ls.topY <= maxY;
    }
    if (shape._hitRects && shape._hitRects.length) {
      for (const r of shape._hitRects) {
        if (r.x + r.w >= minX && r.x <= maxX && r.y + r.h >= minY && r.y <= maxY) return true;
      }
    }
    for (const p of pts) {
      if (p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) return true;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i], p2 = pts[i + 1];
      for (let k = 1; k <= 10; k++) {
        const t = k / 11;
        const sx = p1.x + (p2.x - p1.x) * t;
        const sy = p1.y + (p2.y - p1.y) * t;
        if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) return true;
      }
    }
    return false;
  }

  function drawArrowHead(x1, y1, x2, y2, col) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const len = 10;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - len * Math.cos(ang - Math.PI / 6), y2 - len * Math.sin(ang - Math.PI / 6));
    ctx.lineTo(x2 - len * Math.cos(ang + Math.PI / 6), y2 - len * Math.sin(ang + Math.PI / 6));
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }

  function getShapeTextLayout(shape, cx, cy, angleRad = 0, pStart = null, pEnd = null, showPlaceholder = false) {
    const raw = shape.text || (showPlaceholder ? "+ Add text" : "");
    if (!raw) return null;
    const hAlign = shape.textAlign || "center";
    const vAlign = shape.textVAlign || "top";
    let tx = cx, ty = cy;
    if (pStart && pEnd) {
      const leftPt = pStart.x <= pEnd.x ? pStart : pEnd;
      const rightPt = pStart.x <= pEnd.x ? pEnd : pStart;
      const segDx = rightPt.x - leftPt.x;
      const segDy = rightPt.y - leftPt.y;
      const segLen = Math.hypot(segDx, segDy);
      const t = segLen > 1 ? Math.min(0.25, 10 / segLen) : 0;
      if (hAlign === "left") { tx = leftPt.x + segDx * t; ty = leftPt.y + segDy * t; }
      else if (hAlign === "right") { tx = rightPt.x - segDx * t; ty = rightPt.y - segDy * t; }
      else { tx = (leftPt.x + rightPt.x) / 2; ty = (leftPt.y + rightPt.y) / 2; }
    }
    let rot = angleRad || 0;
    if (rot > Math.PI / 2 || rot < -Math.PI / 2) rot += Math.PI;
    const fSize = shape.fontSize || 14;
    const font = `${shape.italicText ? "italic " : ""}${shape.boldText ? "bold " : ""}${fSize}px ${UI_FONT_STACK}`;
    ctx.save();
    ctx.font = font;
    const lines = String(raw).split("\n");
    const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width), 4);
    ctx.restore();
    const lh = fSize * 1.25;
    const totalH = lines.length * lh;
    const yOff = vAlign === "bottom" ? 6 : vAlign === "middle" ? 0 : -6;
    const boxLeft = hAlign === "left" ? 0 : hAlign === "right" ? -maxW : -maxW / 2;
    const boxTop = vAlign === "bottom" ? yOff : vAlign === "middle" ? -totalH / 2 : yOff - totalH;
    return { raw, isPlaceholder: !shape.text, hAlign, vAlign, tx, ty, rot, fSize, font, lines, lh, yOff, boxLeft, boxTop, maxW, totalH };
  }

  function strokeLineWithTextGap(shape, x1, y1, x2, y2, cx, cy, angleRad, pStart, pEnd, showPlaceholder) {
    const lay = getShapeTextLayout(shape, cx, cy, angleRad, pStart, pEnd, showPlaceholder);
    ctx.save();
    if (lay && lay.vAlign === "middle") {
      ctx.beginPath();
      ctx.rect(-5000, -5000, 10000 + chartRect.width, 10000 + chartRect.height);
      const padX = 4, padY = 3;
      const cos = Math.cos(lay.rot), sin = Math.sin(lay.rot);
      const corners = [
        [lay.boxLeft - padX, lay.boxTop - padY],
        [lay.boxLeft + lay.maxW + padX, lay.boxTop - padY],
        [lay.boxLeft + lay.maxW + padX, lay.boxTop + lay.totalH + padY],
        [lay.boxLeft - padX, lay.boxTop + lay.totalH + padY],
      ].map(([lx, ly]) => [lay.tx + lx * cos - ly * sin, lay.ty + lx * sin + ly * cos]);
      ctx.moveTo(corners[0][0], corners[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i][0], corners[i][1]);
      ctx.closePath();
      ctx.clip("evenodd");
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
    if (lay) drawShapeTextLayout(shape, lay);
  }

  function drawShapeTextLayout(shape, lay) {
    const textCol = shape.textColor || (state.toolPresets[shape.tool] && state.toolPresets[shape.tool].textColor) || state.config.textColor || "#d1d4dc";
    shape._textEditRect = {
      x: lay.tx + lay.boxLeft,
      y: lay.ty + lay.boxTop,
      w: lay.maxW,
      h: lay.totalH,
      tx: lay.tx,
      ty: lay.ty,
      rot: lay.rot || 0,
      boxLeft: lay.boxLeft,
      boxTop: lay.boxTop,
      align: lay.hAlign,
      vAlign: lay.vAlign,
      font: lay.font,
      fSize: lay.fSize,
      lh: lay.lh,
      color: textCol,
    };
    if (shape._editingText) return;
    ctx.save();
    ctx.translate(lay.tx, lay.ty);
    if (lay.rot) ctx.rotate(lay.rot);
    ctx.setLineDash([]);
    ctx.globalAlpha = lay.isPlaceholder ? 0.78 : 1;
    ctx.font = lay.font;
    ctx.fillStyle = textCol;
    ctx.textAlign = lay.hAlign;
    ctx.textBaseline = lay.vAlign === "bottom" ? "top" : lay.vAlign === "middle" ? "middle" : "bottom";
    lay.lines.forEach((line, i) => {
      const dy = lay.vAlign === "bottom" ? lay.yOff + i * lay.lh : lay.vAlign === "middle" ? (i - (lay.lines.length - 1) / 2) * lay.lh : lay.yOff - (lay.lines.length - 1 - i) * lay.lh;
      ctx.fillText(line, 0, dy);
    });
    ctx.restore();
  }

  function drawShapeText(shape, cx, cy, angleRad = 0, pStart = null, pEnd = null, showPlaceholder = false) {
    const lay = getShapeTextLayout(shape, cx, cy, angleRad, pStart, pEnd, showPlaceholder);
    if (lay) drawShapeTextLayout(shape, lay);
  }

  function hitTestShapeText(shape, sx, sy) {
    const pts = toShapeScreenPts(shape);
    if (!pts.length) return false;
    if (["text", "textnote", "pricenote", "note", "callout", "comment", "signpost"].includes(shape.tool)) {
      return hitTest(shape, sx, sy);
    }
    const a = pts[0];
    const b = pts[1] || a;
    let lay = null;
    if (shape.tool === "trend" || shape.tool === "infoline") {
      lay = getShapeTextLayout(shape, (a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(b.y - a.y, b.x - a.x), a, b, true);
    } else if (shape.tool === "hline") {
      lay = getShapeTextLayout(shape, chartRect.width * 0.5, a.y, 0, { x: 0, y: a.y }, { x: chartRect.width, y: a.y }, true);
    } else if (shape.tool === "hray") {
      lay = getShapeTextLayout(shape, Math.min(chartRect.width - 60, a.x + 80), a.y, 0, a, { x: chartRect.width, y: a.y }, true);
    } else if (shape.tool === "vline") {
      lay = getShapeTextLayout(shape, a.x, chartRect.height * 0.3, -Math.PI / 2, null, null, true);
    } else if (shape.tool === "box") {
      const x = shape.extendLeft ? 0 : Math.min(a.x, b.x);
      const right = shape.extendRight ? chartRect.width : Math.max(a.x, b.x);
      const y = Math.min(a.y, b.y);
      const w = right - x;
      const h = Math.abs(b.y - a.y);
      const hAlign = shape.textAlign || "center";
      const vAlign = shape.textVAlign || "middle";
      const boxShape = { ...shape, textAlign: hAlign, textVAlign: vAlign };
      if (vAlign === "middle") {
        lay = getShapeTextLayout(boxShape, x + w / 2, y + h / 2, 0, { x, y: y + h / 2 }, { x: right, y: y + h / 2 }, true);
      } else {
        const tx = hAlign === "left" ? x + 8 : hAlign === "right" ? right - 8 : x + w / 2;
        const ty = vAlign === "top" ? y : y + h;
        lay = getShapeTextLayout(boxShape, tx, ty, 0, null, null, true);
      }
    } else if (shape.tool === "circle") {
      lay = getShapeTextLayout(shape, a.x, a.y, 0, null, null, true);
    } else if (shape.tool === "ellipse") {
      lay = getShapeTextLayout(shape, (a.x + b.x) / 2, (a.y + b.y) / 2, 0, null, null, true);
    } else if (shape.tool === "triangle") {
      const c = pts[2] || { x: a.x, y: b.y };
      lay = getShapeTextLayout(shape, (a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, 0, null, null, true);
    } else if (["channel", "flatchannel", "disjointchannel"].includes(shape.tool)) {
      const c = pts[2] || { x: b.x, y: a.y + 50 };
      const { p2a, p2b } = getChannelGeometry(shape, a, b, c);
      const mLeft = { x: (a.x + p2a.x) / 2, y: (a.y + p2a.y) / 2 };
      const mRight = { x: (b.x + p2b.x) / 2, y: (b.y + p2b.y) / 2 };
      const cx = (a.x + b.x + p2a.x + p2b.x) / 4;
      const cy = (a.y + b.y + p2a.y + p2b.y) / 4;
      let rot = Math.atan2(mRight.y - mLeft.y, mRight.x - mLeft.x);
      if (rot > Math.PI / 2) rot -= Math.PI;
      else if (rot < -Math.PI / 2) rot += Math.PI;
      lay = getShapeTextLayout(shape, cx, cy, rot, mLeft, mRight, true);
    }
    if (!lay) return false;
    const dx = sx - lay.tx;
    const dy = sy - lay.ty;
    const cos = Math.cos(-lay.rot);
    const sin = Math.sin(-lay.rot);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    return lx >= lay.boxLeft - 14 && lx <= lay.boxLeft + lay.maxW + 14 && ly >= lay.boxTop - 10 && ly <= lay.boxTop + lay.totalH + 10;
  }

