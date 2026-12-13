  const SYNC_WORKER_URL = "https://nolinelimit-downloads.tv-draw-injector.workers.dev";
  const SYNC_STORAGE_KEY = "tv_draw_sync_v1";
  const SYNC_CID_KEY = "tv_draw_sync_cid_v1";
  const SYNC_NICK_KEY = "tv_draw_sync_nick_v1";

  function getSyncClientId() {
    try {
      let cid = localStorage.getItem(SYNC_CID_KEY);
      if (!cid) {
        cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem(SYNC_CID_KEY, cid);
      }
      return cid;
    } catch {
      return "cid_" + Math.random().toString(36).slice(2, 10);
    }
  }

  const syncClientId = getSyncClientId();

  function getSyncNickname() {
    try {
      return (localStorage.getItem(SYNC_NICK_KEY) || "").trim();
    } catch {
      return "";
    }
  }

  function setSyncNickname(name) {
    try {
      localStorage.setItem(SYNC_NICK_KEY, String(name || "").trim().slice(0, 24));
    } catch {}
  }

  function getSyncDeviceLabel() {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
    if (typeof window !== "undefined" && window.__TV_DRAW_MOBILE__) {
      if (/android/i.test(ua)) return "Mobile · Android";
      if (/iphone|ipad|ipod/i.test(ua)) return "Mobile · iOS";
      return "Mobile";
    }
    if (/windows/i.test(ua)) return "Desktop · Windows";
    if (/macintosh|mac os/i.test(ua)) return "Desktop · macOS";
    if (/linux/i.test(ua)) return "Desktop · Linux";
    return "Desktop";
  }

  function getSyncClientLabel() {
    const nick = getSyncNickname();
    const dev = getSyncDeviceLabel();
    return nick ? `${nick} (${dev})` : dev;
  }

  function shortTicker(t) {
    const s = String(t || "").trim().toUpperCase();
    const idx = s.indexOf(":");
    return idx >= 0 ? s.slice(idx + 1) : s;
  }

  function sameTicker(a, b) {
    const sa = String(a || "").trim().toUpperCase();
    const sb = String(b || "").trim().toUpperCase();
    if (!sa || !sb) return false;
    return sa === sb || shortTicker(sa) === shortTicker(sb);
  }

  function switchToTicker(targetTicker) {
    if (!targetTicker || sameTicker(targetTicker, state.ticker)) return false;
    try {
      const c = window.TradingViewApi && window.TradingViewApi.activeChart && window.TradingViewApi.activeChart();
      if (c && typeof c.setSymbol === "function") {
        c.setSymbol(targetTicker);
        return true;
      }
    } catch {}
    return false;
  }

  const QR_GF_EXP = new Uint8Array(512);
  const QR_GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      QR_GF_EXP[i] = x;
      QR_GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  })();

  function qrGfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
  }

  function qrRsGenPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = QR_GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= qrGfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function qrRsCompute(data, ecLen) {
    const gen = qrRsGenPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= qrGfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  const QR_M_SPECS = [
    null,
    { ver: 1, dataBytes: 16, ecPerBlock: 10, blocks: [16], align: [] },
    { ver: 2, dataBytes: 28, ecPerBlock: 16, blocks: [28], align: [6, 18] },
    { ver: 3, dataBytes: 44, ecPerBlock: 26, blocks: [44], align: [6, 22] },
    { ver: 4, dataBytes: 64, ecPerBlock: 18, blocks: [32, 32], align: [6, 26] },
    { ver: 5, dataBytes: 86, ecPerBlock: 24, blocks: [43, 43], align: [6, 30] },
    { ver: 6, dataBytes: 108, ecPerBlock: 16, blocks: [27, 27, 27, 27], align: [6, 34] },
    { ver: 7, dataBytes: 124, ecPerBlock: 18, blocks: [31, 31, 31, 31], align: [6, 22, 38] },
  ];

  function qrFormatBits(mask) {
    const data = mask & 7;
    let rem = data << 10;
    const gen = 0x537;
    for (let i = 14; i >= 10; i--) {
      if (rem & (1 << i)) rem ^= gen << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function qrPenaltyScore(mat, n) {
    let score = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) score += 3;
      }
    }
    let dark = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) if (mat[r][c]) dark++;
    }
    const pct = (dark * 100) / (n * n);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encodeQrMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || ""));
    let spec = null;
    for (let v = 1; v < QR_M_SPECS.length; v++) {
      if (bytes.length + 2 <= QR_M_SPECS[v].dataBytes) {
        spec = QR_M_SPECS[v];
        break;
      }
    }
    if (!spec) throw new Error("QR payload too long");

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const maxBits = spec.dataBytes * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    let padToggle = 0;
    while (bits.length < maxBits) {
      pushBits(padToggle ? 0x11 : 0xec, 8);
      padToggle ^= 1;
    }

    const dataCodewords = new Uint8Array(spec.dataBytes);
    for (let i = 0; i < spec.dataBytes; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      dataCodewords[i] = b;
    }

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const bLen of spec.blocks) {
      const slice = dataCodewords.slice(offset, offset + bLen);
      offset += bLen;
      dataBlocks.push(slice);
      ecBlocks.push(qrRsCompute(slice, spec.ecPerBlock));
    }

    const interleaved = [];
    const maxDataLen = Math.max(...spec.blocks);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) interleaved.push(blk[i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (const blk of ecBlocks) interleaved.push(blk[i]);
    }

    const n = spec.ver * 4 + 17;
    const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

    const setFunc = (r, c, v) => {
      if (r < 0 || r >= n || c < 0 || c >= n) return;
      mat[r][c] = v ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark =
            inBox &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r, c, dark ? 1 : 0);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    for (let i = 8; i < n - 8; i++) {
      setFunc(6, i, i % 2 === 0 ? 1 : 0);
      setFunc(i, 6, i % 2 === 0 ? 1 : 0);
    }

    if (spec.align.length >= 2) {
      for (const r of spec.align) {
        for (const c of spec.align) {
          if (isFunc[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
              setFunc(r + dr, c + dc, dark ? 1 : 0);
            }
          }
        }
      }
    }

    setFunc(4 * spec.ver + 9, 8, 1);

    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        if (!isFunc[8][i]) setFunc(8, i, 0);
        if (!isFunc[i][8]) setFunc(i, 8, 0);
      }
      if (i < 8) {
        if (!isFunc[8][n - 1 - i]) setFunc(8, n - 1 - i, 0);
        if (!isFunc[n - 1 - i][8]) setFunc(n - 1 - i, 8, 0);
      }
    }

    if (spec.ver >= 7) {
      let rem = spec.ver << 12;
      const gen = 0x1f25;
      for (let i = 17; i >= 12; i--) {
        if (rem & (1 << i)) rem ^= gen << (i - 12);
      }
      const vbits = (spec.ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (vbits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = n - 11 + (i % 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    const totalBits = [];
    for (const cw of interleaved) {
      for (let b = 7; b >= 0; b--) totalBits.push((cw >> b) & 1);
    }

    let bitIdx = 0;
    let dir = -1;
    for (let c = n - 1; c >= 1; c -= 2) {
      if (c === 6) c--;
      for (let step = 0; step < n; step++) {
        const r = dir === -1 ? n - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const cc = c - dx;
          if (!isFunc[r][cc]) {
            mat[r][cc] = bitIdx < totalBits.length ? totalBits[bitIdx++] : 0;
          }
        }
      }
      dir = -dir;
    }

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMat = null;
    for (let mask = 0; mask < 8; mask++) {
      const cand = mat.map((row) => row.slice());
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (isFunc[r][c]) continue;
          let inv = false;
          if (mask === 0) inv = (r + c) % 2 === 0;
          else if (mask === 1) inv = r % 2 === 0;
          else if (mask === 2) inv = c % 3 === 0;
          else if (mask === 3) inv = (r + c) % 3 === 0;
          else if (mask === 4) inv = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
          else if (mask === 5) inv = ((r * c) % 2 + (r * c) % 3) === 0;
          else if (mask === 6) inv = (((r * c) % 2 + (r * c) % 3) % 2) === 0;
          else inv = (((r + c) % 2 + (r * c) % 3) % 2) === 0;
          if (inv) cand[r][c] ^= 1;
        }
      }
      const fbits = qrFormatBits(mask);
      for (let i = 0; i < 15; i++) {
        const bit = (fbits >> i) & 1;
        if (i < 6) cand[i][8] = bit;
        else if (i < 8) cand[i + 1][8] = bit;
        else cand[n - 15 + i][8] = bit;
        if (i < 8) cand[8][n - 1 - i] = bit;
        else if (i < 9) cand[8][15 - i] = bit;
        else cand[8][14 - i] = bit;
      }
      const sc = qrPenaltyScore(cand, n);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = mask;
        bestMat = cand;
      }
    }
    return bestMat;
  }

  function renderQrToCanvas(canvas, text, sizePx = 220) {
    const mat = encodeQrMatrix(text);
    const n = mat.length;
    const quiet = 4;
    const total = n + quiet * 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(sizePx * dpr);
    canvas.height = Math.round(sizePx * dpr);
    canvas.style.width = `${sizePx}px`;
    canvas.style.height = `${sizePx}px`;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000000";
    const cell = canvas.width / total;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) {
          const x = Math.floor((c + quiet) * cell);
          const y = Math.floor((r + quiet) * cell);
          const w = Math.ceil((c + quiet + 1) * cell) - x;
          const h = Math.ceil((r + quiet + 1) * cell) - y;
          ctx.fillRect(x, y, w, h);
        }
      }
    }
  }

  let syncPollTimer = null;
  let syncPushTimer = null;
  let syncApplyingRemote = false;
  let onSyncStateChange = null;

  function loadSyncState() {
    try {
      const raw = JSON.parse(localStorage.getItem(SYNC_STORAGE_KEY) || "{}");
      return {
        active: !!raw.active,
        id: typeof raw.id === "string" ? raw.id : "",
        ticker: typeof raw.ticker === "string" ? raw.ticker : "",
        mode: raw.mode === "snapshot" ? "snapshot" : "live",
        version: Number(raw.version) || 0,
        updatedAt: Number(raw.updatedAt) || 0,
        url: typeof raw.url === "string" ? raw.url : "",
        hostToken: typeof raw.hostToken === "string" ? raw.hostToken : "",
        myRole: raw.myRole === "host" || raw.myRole === "edit" ? raw.myRole : "view",
        joinRole: raw.joinRole === "edit" ? "edit" : "view",
        shareScope: raw.shareScope === "session" ? "session" : "all",
        sessionBaseIds: Array.isArray(raw.sessionBaseIds) ? raw.sessionBaseIds : [],
        locked: !!raw.locked,
        peerConnected: !!raw.peerConnected,
        peers: Array.isArray(raw.peers) ? raw.peers : [],
        status: "idle",
        error: "",
      };
    } catch {
      return {
        active: false,
        id: "",
        ticker: "",
        mode: "live",
        version: 0,
        updatedAt: 0,
        url: "",
        hostToken: "",
        myRole: "view",
        joinRole: "view",
        shareScope: "all",
        sessionBaseIds: [],
        locked: false,
        peerConnected: false,
        peers: [],
        status: "idle",
        error: "",
      };
    }
  }

  const syncState = loadSyncState();

  function saveSyncState() {
    try {
      localStorage.setItem(
        SYNC_STORAGE_KEY,
        JSON.stringify({
          active: syncState.active,
          id: syncState.id,
          ticker: syncState.ticker,
          mode: syncState.mode,
          version: syncState.version,
          updatedAt: syncState.updatedAt,
          url: syncState.url,
          hostToken: syncState.hostToken,
          myRole: syncState.myRole,
          joinRole: syncState.joinRole,
          shareScope: syncState.shareScope,
          sessionBaseIds: Array.isArray(syncState.sessionBaseIds) ? syncState.sessionBaseIds : [],
          locked: !!syncState.locked,
          peerConnected: !!syncState.peerConnected,
          peers: Array.isArray(syncState.peers) ? syncState.peers : [],
        })
      );
    } catch {}
    if (typeof onSyncStateChange === "function") onSyncStateChange();
  }

  function extractRoomId(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const mUrl = s.match(/\/sync\/([a-zA-Z0-9_-]{4,32})/);
    if (mUrl) return mUrl[1];
    const mQuery = s.match(/[?&]id=([a-zA-Z0-9_-]{4,32})/);
    if (mQuery) return mQuery[1];
    if (/^[a-zA-Z0-9_-]{4,32}$/.test(s)) return s;
    return "";
  }

  function stopSyncPolling() {
    if (syncPollTimer) {
      clearInterval(syncPollTimer);
      syncPollTimer = null;
    }
    if (syncPushTimer) {
      clearTimeout(syncPushTimer);
      syncPushTimer = null;
    }
  }

  function startSyncPolling() {
    stopSyncPolling();
    if (!syncState.active || syncState.mode !== "live" || !syncState.id) return;
    syncPollTimer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      pollSyncRoom();
    }, 5000);
  }

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && syncState.active && syncState.mode === "live" && syncState.id) {
        pollSyncRoom();
      }
    });
  }

  function filterSessionShapes(shapes) {
    if (syncState.shareScope !== "session" || syncState.myRole !== "host") return shapes;
    const baseSet = new Set(Array.isArray(syncState.sessionBaseIds) ? syncState.sessionBaseIds : []);
    return (Array.isArray(shapes) ? shapes : []).filter((s) => s && !baseSet.has(s.id));
  }

  function mergeSessionShapes(targetTicker, remoteShapes) {
    if (syncState.shareScope !== "session" || syncState.myRole !== "host") return remoteShapes;
    const baseSet = new Set(Array.isArray(syncState.sessionBaseIds) ? syncState.sessionBaseIds : []);
    const localCur = Array.isArray(state.db[targetTicker])
      ? state.db[targetTicker]
      : (Array.isArray(state.db[state.ticker]) ? state.db[state.ticker] : []);
    const keptOld = localCur.filter((s) => s && baseSet.has(s.id));
    return [...keptOld, ...(Array.isArray(remoteShapes) ? remoteShapes : [])];
  }

  async function pollSyncRoom() {
    if (!syncState.active || syncState.mode !== "live" || !syncState.id) return;
    try {
      const res = await fetch(
        `${SYNC_WORKER_URL}/sync/${encodeURIComponent(syncState.id)}?format=json&cid=${encodeURIComponent(syncClientId)}&clabel=${encodeURIComponent(getSyncClientLabel())}`,
        { cache: "no-store" }
      );
      if (res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        stopSyncPolling();
        syncState.active = false;
        syncState.status = "error";
        syncState.error = errData.error || "Access denied";
        saveSyncState();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.shapes)) return;
      const peerNow = !!data.peerConnected;
      const peersNow = Array.isArray(data.peers) ? data.peers : syncState.peers;
      const myRoleNow = data.myRole || syncState.myRole;
      const joinRoleNow = data.joinRole === "edit" ? "edit" : "view";
      const lockedNow = !!data.locked;
      const metaChanged =
        JSON.stringify(peersNow) !== JSON.stringify(syncState.peers) ||
        myRoleNow !== syncState.myRole ||
        joinRoleNow !== syncState.joinRole ||
        lockedNow !== syncState.locked;
      const remoteVer = Number(data.version) || 0;
      if (remoteVer > syncState.version) {
        syncApplyingRemote = true;
        try {
          if (typeof pushHistory === "function") pushHistory();
          const targetTicker = data.ticker || syncState.ticker || state.ticker;
          const mergedShapes = mergeSessionShapes(targetTicker, data.shapes);
          state.db[targetTicker] = mergedShapes;
          if (sameTicker(state.ticker, targetTicker) && state.ticker !== targetTicker) {
            state.db[state.ticker] = mergedShapes;
          }
          syncState.version = remoteVer;
          syncState.updatedAt = Number(data.updatedAt) || Date.now();
          syncState.peerConnected = peerNow || syncState.peerConnected;
          syncState.peers = peersNow;
          syncState.myRole = myRoleNow;
          syncState.joinRole = joinRoleNow;
          syncState.locked = lockedNow;
          syncState.status = "synced";
          syncState.error = "";
          saveDb();
          if (typeof refreshStatus === "function") refreshStatus();
          if (typeof refreshPropBar === "function") refreshPropBar();
          saveSyncState();
        } finally {
          syncApplyingRemote = false;
        }
      } else if ((peerNow && !syncState.peerConnected) || metaChanged) {
        if (peerNow) syncState.peerConnected = true;
        syncState.peers = peersNow;
        syncState.myRole = myRoleNow;
        syncState.joinRole = joinRoleNow;
        syncState.locked = lockedNow;
        saveSyncState();
      }
    } catch {}
  }

  async function createSyncShare(mode = "live", joinRole = "view", shareScope = "all") {
    syncState.status = "syncing";
    syncState.error = "";
    if (typeof onSyncStateChange === "function") onSyncStateChange();
    const scope = shareScope === "session" ? "session" : "all";
    const curShapes = getShapes();
    const baseIds = scope === "session" ? curShapes.map((s) => s && s.id).filter((id) => id !== undefined && id !== null) : [];
    const initialShapes = scope === "session" ? [] : curShapes;
    try {
      const res = await fetch(`${SYNC_WORKER_URL}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticker: state.ticker,
          shapes: initialShapes,
          mode: mode === "snapshot" ? "snapshot" : "live",
          joinRole: joinRole === "edit" ? "edit" : "view",
          clientId: syncClientId,
          clientLabel: getSyncClientLabel(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      syncState.active = true;
      syncState.id = data.id;
      syncState.ticker = data.ticker;
      syncState.mode = data.mode;
      syncState.hostToken = data.hostToken || "";
      syncState.myRole = "host";
      syncState.joinRole = data.joinRole === "edit" ? "edit" : "view";
      syncState.shareScope = scope;
      syncState.sessionBaseIds = baseIds;
      syncState.locked = !!data.locked;
      syncState.version = Number(data.version) || 1;
      syncState.updatedAt = Number(data.updatedAt) || Date.now();
      syncState.url = data.url || `${SYNC_WORKER_URL}/sync/${data.id}`;
      syncState.peerConnected = false;
      syncState.peers = Array.isArray(data.peers) ? data.peers : [];
      syncState.status = "synced";
      syncState.error = "";
      saveSyncState();
      if (syncState.mode === "live") startSyncPolling();
      else stopSyncPolling();
      return data;
    } catch (e) {
      syncState.status = "error";
      syncState.error = e && e.message ? e.message : String(e);
      if (typeof onSyncStateChange === "function") onSyncStateChange();
      return null;
    }
  }

  async function joinSyncRoom(idOrUrl) {
    const id = extractRoomId(idOrUrl);
    if (!id) {
      syncState.status = "error";
      syncState.error = tr("qrInvalidRoom");
      if (typeof onSyncStateChange === "function") onSyncStateChange();
      return null;
    }
    syncState.status = "syncing";
    syncState.error = "";
    if (typeof onSyncStateChange === "function") onSyncStateChange();
    try {
      const res = await fetch(
        `${SYNC_WORKER_URL}/sync/${encodeURIComponent(id)}?format=json&cid=${encodeURIComponent(syncClientId)}&clabel=${encodeURIComponent(getSyncClientLabel())}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok || !data.ok || !Array.isArray(data.shapes)) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      syncApplyingRemote = true;
      try {
        pushHistory();
        const targetTicker = data.ticker || state.ticker;
        state.db[targetTicker] = data.shapes;
        if (sameTicker(state.ticker, targetTicker) && state.ticker !== targetTicker) {
          state.db[state.ticker] = data.shapes;
        }
        syncState.active = data.mode === "live";
        syncState.id = data.id;
        syncState.ticker = targetTicker;
        syncState.mode = data.mode === "snapshot" ? "snapshot" : "live";
        syncState.hostToken = "";
        syncState.myRole = data.myRole || "view";
        syncState.joinRole = data.joinRole === "edit" ? "edit" : "view";
        syncState.shareScope = "all";
        syncState.sessionBaseIds = [];
        syncState.locked = !!data.locked;
        syncState.version = Number(data.version) || 1;
        syncState.updatedAt = Number(data.updatedAt) || Date.now();
        syncState.url = `${SYNC_WORKER_URL}/sync/${data.id}`;
        syncState.peerConnected = data.mode === "live";
        syncState.peers = Array.isArray(data.peers) ? data.peers : [];
        syncState.status = "synced";
        syncState.error = "";
        saveDb();
        if (targetTicker && !sameTicker(targetTicker, state.ticker)) {
          switchToTicker(targetTicker);
        }
        if (typeof refreshStatus === "function") refreshStatus();
        if (typeof refreshPropBar === "function") refreshPropBar();
        saveSyncState();
        if (syncState.active) startSyncPolling();
        else stopSyncPolling();
        return data;
      } finally {
        syncApplyingRemote = false;
      }
    } catch (e) {
      syncState.status = "error";
      syncState.error = e && e.message ? e.message : String(e);
      if (typeof onSyncStateChange === "function") onSyncStateChange();
      return null;
    }
  }

  async function manageSyncRoom(payload) {
    if (!syncState.id || !syncState.hostToken) return null;
    try {
      const res = await fetch(`${SYNC_WORKER_URL}/sync/${encodeURIComponent(syncState.id)}/manage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Host-Token": syncState.hostToken,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return null;
      syncState.joinRole = data.joinRole === "edit" ? "edit" : "view";
      syncState.locked = !!data.locked;
      if (Array.isArray(data.peers)) syncState.peers = data.peers;
      saveSyncState();
      return data;
    } catch {
      return null;
    }
  }

  function scheduleSyncPush() {
    if (syncApplyingRemote) return;
    if (!syncState.active || syncState.mode !== "live" || !syncState.id) return;
    if (syncState.myRole !== "host" && syncState.myRole !== "edit") return;
    if (!sameTicker(state.ticker, syncState.ticker)) return;
    if (syncPushTimer) clearTimeout(syncPushTimer);
    syncPushTimer = setTimeout(async () => {
      syncPushTimer = null;
      if (!syncState.active || syncState.mode !== "live" || !syncState.id) return;
      if (syncState.myRole !== "host" && syncState.myRole !== "edit") return;
      if (!sameTicker(state.ticker, syncState.ticker)) return;
      try {
        syncState.status = "syncing";
        if (typeof onSyncStateChange === "function") onSyncStateChange();
        const rawShapes = Array.isArray(state.db[state.ticker])
          ? state.db[state.ticker]
          : (Array.isArray(state.db[syncState.ticker]) ? state.db[syncState.ticker] : []);
        if (syncState.ticker !== state.ticker) state.db[syncState.ticker] = rawShapes;
        const shapesToPush = filterSessionShapes(rawShapes);
        const res = await fetch(`${SYNC_WORKER_URL}/sync/${encodeURIComponent(syncState.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ticker: syncState.ticker,
            shapes: shapesToPush,
            mode: "live",
            clientId: syncClientId,
            clientLabel: getSyncClientLabel(),
          }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          syncState.version = Math.max(syncState.version, Number(data.version) || syncState.version);
          syncState.updatedAt = Number(data.updatedAt) || Date.now();
          if (data.peerConnected) syncState.peerConnected = true;
          if (Array.isArray(data.peers)) syncState.peers = data.peers;
          if (data.myRole) syncState.myRole = data.myRole;
          syncState.status = "synced";
          syncState.error = "";
          saveSyncState();
        } else if (res.status === 403) {
          syncState.myRole = "view";
          syncState.status = "synced";
          saveSyncState();
        }
      } catch {}
    }, 1000);
  }

  function stopSyncShare() {
    stopSyncPolling();
    syncState.active = false;
    syncState.id = "";
    syncState.ticker = "";
    syncState.hostToken = "";
    syncState.myRole = "view";
    syncState.joinRole = "view";
    syncState.shareScope = "all";
    syncState.sessionBaseIds = [];
    syncState.locked = false;
    syncState.version = 0;
    syncState.updatedAt = 0;
    syncState.url = "";
    syncState.peerConnected = false;
    syncState.peers = [];
    syncState.status = "idle";
    syncState.error = "";
    saveSyncState();
  }

  function backToSyncChart() {
    if (!syncState.ticker) return false;
    return switchToTicker(syncState.ticker);
  }

  if (syncState.active && syncState.mode === "live" && syncState.id) {
    startSyncPolling();
  }
