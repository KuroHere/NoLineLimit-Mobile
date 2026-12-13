  const uiSaved = loadUiState();
  const statusPill = document.createElement("div");
  statusPill.id = "tv-draw-status";
  statusPill.className = "tvd-bar";
  statusPill.style.left = uiSaved.pillLeft || "68px";
  statusPill.style.top = uiSaved.pillTop || "52px";

  const pillDrag = document.createElement("div");
  pillDrag.className = "tvd-drag";
  pillDrag.innerHTML = ICONS.drag;
  statusPill.appendChild(pillDrag);

  const pillText = document.createElement("span");
  pillText.className = "tvd-pill-text";
  statusPill.appendChild(pillText);

  const modeSwitchBtn = document.createElement("button");
  modeSwitchBtn.className = "tvd-prop-btn";
  modeSwitchBtn.style.cssText = "font-size:11px;font-weight:600;padding:0 7px;height:22px;border-radius:4px;";
  modeSwitchBtn.title = "Switch between Local Overlay (unlimited) and TradingView Native tools";
  modeSwitchBtn.onclick = () => {
    state.nativeTvMode = !state.nativeTvMode;
    if (state.nativeTvMode) {
      selectTool("cursor");
      state.selectedId = null;
      refreshPropBar();
    }
    refreshStatus();
  };
  statusPill.appendChild(modeSwitchBtn);

  const mkSep = () => {
    const d = document.createElement("span");
    d.className = "tvd-sep";
    return d;
  };
  const sep1 = mkSep();
  statusPill.appendChild(sep1);

  const pillMagBtn = document.createElement("button");
  pillMagBtn.className = "tvd-btn";
  pillMagBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5v7a7 7 0 0 0 14 0V5"/><path d="M5 5h4v7a3 3 0 0 0 6 0V5h4"/><line x1="5" y1="9" x2="9" y2="9"/><line x1="15" y1="9" x2="19" y2="9"/></svg>`;
  pillMagBtn.title = "Magnet (Off / Weak / Strong)";
  pillMagBtn.onclick = () => {
    if (!state.magnet) {
      state.magnet = true;
      state.magnetMode = "weak";
    } else if (state.magnetMode !== "strong") {
      state.magnetMode = "strong";
    } else {
      state.magnet = false;
    }
    refreshStatus();
  };
  statusPill.appendChild(pillMagBtn);

  const stayToggleBtn = document.createElement("button");
  stayToggleBtn.className = "tvd-prop-btn";
  stayToggleBtn.style.cssText = "font-size:11px;font-weight:600;padding:0 7px;height:24px;border-radius:5px;";
  stayToggleBtn.textContent = tr("stayBadge");
  stayToggleBtn.title = tr("stayMode");
  stayToggleBtn.onclick = () => {
    state.config.stayInDrawingMode = !state.config.stayInDrawingMode;
    refreshStatus();
  };
  statusPill.appendChild(stayToggleBtn);

  const EYE_OPEN_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const EYE_OFF_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
  const pillHideBtn = document.createElement("button");
  pillHideBtn.className = "tvd-btn";
  pillHideBtn.innerHTML = EYE_OPEN_SVG;
  pillHideBtn.title = "Hide Drawings";
  pillHideBtn.onclick = () => {
    state.drawingsHidden = !state.drawingsHidden;
    refreshStatus();
    refreshPropBar();
  };
  statusPill.appendChild(pillHideBtn);

  const sep2 = mkSep();
  statusPill.appendChild(sep2);

  const pillUndo = document.createElement("button");
  pillUndo.className = "tvd-btn";
  pillUndo.innerHTML = ICONS.undo;
  pillUndo.title = "Undo (Ctrl+Z)";
  pillUndo.onclick = () => {
    undoAction();
  };
  statusPill.appendChild(pillUndo);

  const pillRedo = document.createElement("button");
  pillRedo.className = "tvd-btn";
  pillRedo.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/></svg>`;
  pillRedo.title = "Redo (Ctrl+Y)";
  pillRedo.onclick = () => {
    redoAction();
  };
  statusPill.appendChild(pillRedo);

  const pillTrash = document.createElement("button");
  pillTrash.className = "tvd-btn danger";
  pillTrash.innerHTML = ICONS.trash;
  pillTrash.title = tr("removeSelected");
  pillTrash.onclick = (ev) => {
    ev.stopPropagation();
    const selShapes = getSelectedShapes();
    if (selShapes.length) {
      pushHistory();
      const delSet = new Set(selShapes.map((x) => x.id));
      state.db[state.ticker] = getShapes().filter((x) => !delSet.has(x.id));
      clearSelection();
      saveDb();
      refreshStatus();
      refreshPropBar();
      return;
    }
    popover.innerHTML = "";
    const count = getShapes().length;
    const item = document.createElement("div");
    item.className = "tvd-menu-item";
    item.style.color = count ? "#f23645" : "#6b707d";
    item.textContent = `${tr("removeAll")} (${count})`;
    item.onclick = (e2) => {
      e2.stopPropagation();
      if (!count) { closePopover(); return; }
      pushHistory();
      state.db[state.ticker] = [];
      clearSelection();
      saveDb();
      refreshStatus();
      refreshPropBar();
      closePopover();
    };
    popover.appendChild(item);
    positionPopover(pillTrash);
  };
  statusPill.appendChild(pillTrash);

  const sep3 = mkSep();
  statusPill.appendChild(sep3);

  const pillStarBtn = document.createElement("button");
  pillStarBtn.className = "tvd-btn";
  pillStarBtn.innerHTML = ICONS.star;
  pillStarBtn.title = tr("favoritesTitle");
  statusPill.appendChild(pillStarBtn);

  const pillReplayBtn = document.createElement("button");
  pillReplayBtn.className = "tvd-btn";
  pillReplayBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 19 2 12 11 5 11 19"/><polygon points="22 19 13 12 22 5 22 19"/></svg>`;
  pillReplayBtn.title = tr("replayTitle");
  pillReplayBtn.onclick = () => {
    if (state.replay.active) stopReplay();
    else startReplayPick();
  };
  statusPill.appendChild(pillReplayBtn);

  function captureChartCanvas() {
    const container =
      document.querySelector(".layout__area--center") ||
      document.querySelector(".chart-container") ||
      overlay.parentElement ||
      document.body;
    const cRect = container.getBoundingClientRect();
    if (!cRect.width || !cRect.height) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const out = document.createElement("canvas");
    out.width = Math.round(cRect.width * dpr);
    out.height = Math.round(cRect.height * dpr);
    const octx = out.getContext("2d");
    if (!octx) return null;
    const bg1 = getComputedStyle(container).backgroundColor;
    const bg2 = getComputedStyle(document.body).backgroundColor;
    octx.fillStyle = bg1 && bg1 !== "rgba(0, 0, 0, 0)" && bg1 !== "transparent" ? bg1 : (bg2 && bg2 !== "rgba(0, 0, 0, 0)" ? bg2 : "#131722");
    octx.fillRect(0, 0, out.width, out.height);
    const canvases = Array.from(container.querySelectorAll("canvas")).filter((c) => c !== overlay);
    for (const c of canvases) {
      const r = c.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || !c.width || !c.height) continue;
      try {
        octx.drawImage(
          c,
          (r.left - cRect.left) * dpr,
          (r.top - cRect.top) * dpr,
          r.width * dpr,
          r.height * dpr
        );
      } catch {}
    }
    const oRect = overlay.getBoundingClientRect();
    if (oRect.width > 0 && oRect.height > 0 && overlay.width && overlay.height) {
      try {
        octx.drawImage(
          overlay,
          (oRect.left - cRect.left) * dpr,
          (oRect.top - cRect.top) * dpr,
          oRect.width * dpr,
          oRect.height * dpr
        );
      } catch {}
    }
    return out;
  }

  function downloadCaptureCanvas(out) {
    const cleanTicker = String(state.ticker || "chart").replace(/[^a-zA-Z0-9_-]+/g, "_");
    const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `NoLineLimit_${cleanTicker}_${ts}.png`;
    a.click();
  }

  function flashCaptureStatus(msg) {
    const prev = pillText.textContent;
    pillText.textContent = msg;
    setTimeout(() => {
      if (pillText.textContent === msg) refreshStatus();
      else if (prev) refreshStatus();
    }, 1600);
  }

  const pillCamBtn = document.createElement("button");
  pillCamBtn.className = "tvd-btn";
  pillCamBtn.innerHTML = ICONS.camera;
  pillCamBtn.title = tr("captureBtn");
  pillCamBtn.onclick = (ev) => {
    ev.stopPropagation();
    popover.innerHTML = "";
    const actions = [
      {
        label: tr("captureCopy"),
        run: () => {
          const out = captureChartCanvas();
          if (!out) return;
          out.toBlob(async (blob) => {
            if (!blob) return;
            try {
              await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
              flashCaptureStatus(tr("captureCopied"));
            } catch {
              downloadCaptureCanvas(out);
              flashCaptureStatus(tr("captureSaved"));
            }
          }, "image/png");
        },
      },
      {
        label: tr("captureSave"),
        run: () => {
          const out = captureChartCanvas();
          if (!out) return;
          downloadCaptureCanvas(out);
          flashCaptureStatus(tr("captureSaved"));
        },
      },
      {
        label: tr("captureOpen"),
        run: () => {
          const out = captureChartCanvas();
          if (!out) return;
          out.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            window.open(url, "_blank");
            setTimeout(() => URL.revokeObjectURL(url), 60000);
          }, "image/png");
        },
      },
    ];
    for (const act of actions) {
      const item = document.createElement("div");
      item.className = "tvd-menu-item";
      item.textContent = act.label;
      item.onclick = (e2) => {
        e2.stopPropagation();
        closePopover();
        act.run();
      };
      popover.appendChild(item);
    }
    positionPopover(pillCamBtn);
  };
  statusPill.appendChild(pillCamBtn);

  const pillCfg = document.createElement("button");
  pillCfg.className = "tvd-btn";
  pillCfg.innerHTML = ICONS.settings;
  pillCfg.title = tr("settingsTitle");
  pillCfg.onclick = () => openSettingsModal(null);
  statusPill.appendChild(pillCfg);

  const pillCollapseBtn = document.createElement("button");
  pillCollapseBtn.className = "tvd-btn";
  pillCollapseBtn.title = "Collapse Toolbar";
  pillCollapseBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
  statusPill.appendChild(pillCollapseBtn);

  const pillLogoBtn = document.createElement("button");
  pillLogoBtn.className = "tvd-logo-btn";
  pillLogoBtn.title = tr("openApp");
  pillLogoBtn.innerHTML = ICONS.logo;
  pillLogoBtn.style.display = "none";
  statusPill.appendChild(pillLogoBtn);

  const favBar = document.createElement("div");
  favBar.id = "tv-draw-favbar";
  favBar.className = "tvd-bar";
  favBar.style.cssText = "display:none;padding:6px 10px;gap:4px;";
  document.body.appendChild(favBar);

  let favOpen = !!uiSaved.favOpen;
  let pillCollapsed = uiSaved.pillCollapsed !== undefined ? !!uiSaved.pillCollapsed : !state.config.autoStartExpanded;
  const pillExpandedChildren = [pillDrag, pillText, modeSwitchBtn, sep1, pillMagBtn, stayToggleBtn, sep2, pillUndo, pillRedo, pillTrash, sep3, pillStarBtn, pillCamBtn, pillCfg, pillCollapseBtn];

  function positionFavBar() {
    if (!favOpen || pillCollapsed) {
      favBar.style.display = "none";
      return;
    }
    const r = statusPill.getBoundingClientRect();
    favBar.style.display = "flex";
    favBar.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 320))}px`;
    favBar.style.top = `${Math.min(r.bottom + 6, window.innerHeight - 44)}px`;
  }

  function refreshFavBar() {
    favBar.innerHTML = "";
    const favs = Array.isArray(state.config.favorites) ? state.config.favorites : [];
    let suppressFavClick = false;
    for (const tid of favs) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.tid = tid;
      b.className = "tvd-btn" + (state.tool === tid ? " active" : "");
      b.title = trTool(tid);
      b.innerHTML = getToolIconSvg(tid);
      b.onclick = () => {
        if (suppressFavClick) {
          suppressFavClick = false;
          return;
        }
        selectTool(tid);
      };
      b.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        let dragging = false;
        const holdTimer = setTimeout(() => {
          dragging = true;
          b.classList.add("tvd-fav-dragging");
          favBar.style.cursor = "grabbing";
        }, 180);
        const onMove = (me) => {
          if (!dragging) return;
          const items = Array.from(favBar.querySelectorAll("button[data-tid]"));
          for (const item of items) {
            if (item === b) continue;
            const r = item.getBoundingClientRect();
            const mid = r.left + r.width / 2;
            const bIdx = items.indexOf(b);
            const tIdx = items.indexOf(item);
            if (bIdx < tIdx && me.clientX > mid) {
              favBar.insertBefore(b, item.nextSibling);
              break;
            }
            if (bIdx > tIdx && me.clientX < mid) {
              favBar.insertBefore(b, item);
              break;
            }
          }
        };
        const onUp = () => {
          clearTimeout(holdTimer);
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
          b.classList.remove("tvd-fav-dragging");
          favBar.style.cursor = "";
          if (dragging) {
            suppressFavClick = true;
            const newOrder = Array.from(favBar.querySelectorAll("button[data-tid]")).map((el) => el.dataset.tid);
            state.config.favorites = newOrder;
            saveConfig();
            refreshFavBar();
          }
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
      favBar.appendChild(b);
    }
    const favSep = document.createElement("div");
    favSep.className = "tvd-sep";
    favBar.appendChild(favSep);
    const addFavBtn = document.createElement("button");
    addFavBtn.type = "button";
    addFavBtn.className = "tvd-btn";
    addFavBtn.title = tr("editFavorites");
    addFavBtn.style.cssText = "font-size:18px;font-weight:600;color:var(--tvd-text);line-height:1;";
    addFavBtn.textContent = "+";
    addFavBtn.onclick = (ev) => {
      ev.stopPropagation();
      popover.innerHTML = "";
      popover.style.maxHeight = "340px";
      popover.style.minWidth = "230px";
      popover.style.overflowY = "auto";
      TOOL_GROUPS.forEach((grp, gi) => {
        const hdr = document.createElement("div");
        hdr.style.cssText = `font-size:10px;font-weight:700;color:#787b86;letter-spacing:0.6px;padding:${gi ? "8px" : "2px"} 8px 4px;${gi ? "margin-top:4px;border-top:1px solid rgba(255,255,255,0.07);" : ""}`;
        hdr.textContent = tr(grp.key);
        popover.appendChild(hdr);
        for (const tid of grp.tools) {
          if (!TOOL_NAMES[tid]) continue;
          const row = document.createElement("label");
          row.className = "tvd-menu-item";
          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.className = "tvd-checkbox";
          cb.checked = favs.includes(tid);
          cb.onchange = () => {
            const cur = new Set(state.config.favorites || []);
            if (cb.checked) cur.add(tid);
            else cur.delete(tid);
            state.config.favorites = Array.from(cur);
            saveConfig();
            refreshFavBar();
          };
          const ico = document.createElement("span");
          ico.style.cssText = "display:inline-flex;align-items:center;opacity:0.9;flex-shrink:0;";
          ico.innerHTML = getToolIconSvg(tid);
          row.appendChild(cb);
          row.appendChild(ico);
          row.appendChild(document.createTextNode(trTool(tid)));
          popover.appendChild(row);
        }
      });
      positionPopover(addFavBtn);
    };
    favBar.appendChild(addFavBtn);
    pillStarBtn.classList.toggle("active", favOpen);
    positionFavBar();
  }

  pillStarBtn.onclick = (ev) => {
    ev.stopPropagation();
    favOpen = !favOpen;
    if (favOpen && typeof syncTvFavorites === "function") syncTvFavorites();
    saveUiState({ favOpen });
    refreshFavBar();
  };

  function applyPillCollapsed(collapsed) {
    pillCollapsed = collapsed;
    saveUiState({ pillCollapsed: collapsed });
    for (const el of pillExpandedChildren) {
      el.style.display = collapsed ? "none" : "";
    }
    pillLogoBtn.style.display = collapsed ? "inline-flex" : "none";
    statusPill.style.padding = collapsed ? "2px" : "4px 8px";
    statusPill.style.borderRadius = collapsed ? "11px" : "8px";
    positionFavBar();
  }
  refreshFavBar();

  let logoDownPos = null;
  pillLogoBtn.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    logoDownPos = { x: e.clientX, y: e.clientY };
    const r = statusPill.getBoundingClientRect();
    statusPill.style.transform = "none";
    statusPill.style.left = `${r.left}px`;
    statusPill.style.top = `${r.top}px`;
    statusPill.style.bottom = "auto";
    const dragData = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    const onMove = (me) => {
      const maxX = Math.max(0, window.innerWidth - statusPill.offsetWidth);
      const maxY = Math.max(0, window.innerHeight - statusPill.offsetHeight);
      statusPill.style.left = `${Math.max(0, Math.min(maxX, me.clientX - dragData.dx))}px`;
      statusPill.style.top = `${Math.max(0, Math.min(maxY, me.clientY - dragData.dy))}px`;
    };
    const onUp = (ue) => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      saveUiState({ pillLeft: statusPill.style.left, pillTop: statusPill.style.top });
      if (logoDownPos && Math.hypot(ue.clientX - logoDownPos.x, ue.clientY - logoDownPos.y) < 5) {
        applyPillCollapsed(false);
      }
      logoDownPos = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  });

  pillCollapseBtn.onclick = () => applyPillCollapsed(true);
  applyPillCollapsed(pillCollapsed);

  document.body.appendChild(statusPill);
  positionFavBar();

  function makeDraggable(handleEl, boxEl, saveKeyPrefix) {
    let dragInfo = null;
    const startDrag = (cx, cy) => {
      const r = boxEl.getBoundingClientRect();
      boxEl.style.transform = "none";
      boxEl.style.left = `${r.left}px`;
      boxEl.style.top = `${r.top}px`;
      boxEl.style.bottom = "auto";
      dragInfo = { dx: cx - r.left, dy: cy - r.top };
    };
    const moveDrag = (cx, cy) => {
      if (!dragInfo) return;
      const maxX = Math.max(0, window.innerWidth - boxEl.offsetWidth);
      const maxY = Math.max(0, window.innerHeight - boxEl.offsetHeight);
      boxEl.style.left = `${Math.max(0, Math.min(maxX, cx - dragInfo.dx))}px`;
      boxEl.style.top = `${Math.max(0, Math.min(maxY, cy - dragInfo.dy))}px`;
      if (boxEl === statusPill) positionFavBar();
    };
    const endDrag = () => {
      if (!dragInfo) return;
      dragInfo = null;
      if (saveKeyPrefix) {
        saveUiState({ [`${saveKeyPrefix}Left`]: boxEl.style.left, [`${saveKeyPrefix}Top`]: boxEl.style.top });
      }
    };
    handleEl.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      startDrag(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY));
    window.addEventListener("mouseup", endDrag);
    handleEl.addEventListener("touchstart", (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      startDrag(t.clientX, t.clientY);
    }, { passive: false });
    window.addEventListener("touchmove", (e) => {
      if (!dragInfo) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      e.preventDefault();
      moveDrag(t.clientX, t.clientY);
    }, { passive: false });
    window.addEventListener("touchend", endDrag);
    window.addEventListener("touchcancel", endDrag);
  }
  makeDraggable(pillDrag, statusPill, "pill");

  const propBar = document.createElement("div");
  propBar.id = "tv-draw-propbar";
  propBar.className = "tvd-bar";
  propBar.style.display = "none";
  if (window.__TV_DRAW_MOBILE__ && !uiSaved.propLeft) {
    propBar.style.left = "50%";
    propBar.style.top = "10px";
    propBar.style.transform = "translateX(-50%)";
  } else {
    propBar.style.left = uiSaved.propLeft || "68px";
    propBar.style.top = uiSaved.propTop || "90px";
  }

  const propDrag = document.createElement("div");
  propDrag.className = "tvd-drag";
  propDrag.innerHTML = ICONS.drag;
  propBar.appendChild(propDrag);
  makeDraggable(propDrag, propBar, "prop");

  const propTplBtn = document.createElement("button");
  propTplBtn.className = "tvd-btn";
  propTplBtn.innerHTML = ICONS.template;
  propTplBtn.title = "Templates";
  propBar.appendChild(propTplBtn);

  const propColorBtn = document.createElement("button");
  propColorBtn.className = "tvd-prop-btn";
  propColorBtn.style.cssText = "flex-direction:column;gap:1px;padding:2px 6px;height:28px;";
  propColorBtn.title = "Line Color";
  const propColorIcon = document.createElement("span");
  propColorIcon.innerHTML = ICONS.pencil;
  propColorIcon.style.lineHeight = "1";
  const propColorSwatch = document.createElement("span");
  propColorSwatch.style.cssText = "width:16px;height:3px;border-radius:1px;display:block;";
  propColorBtn.appendChild(propColorIcon);
  propColorBtn.appendChild(propColorSwatch);
  propBar.appendChild(propColorBtn);

  const propFillBtn = document.createElement("button");
  propFillBtn.className = "tvd-prop-btn";
  propFillBtn.style.cssText = "flex-direction:column;gap:1px;padding:2px 6px;height:28px;";
  propFillBtn.title = "Background Color";
  const propFillIcon = document.createElement("span");
  propFillIcon.innerHTML = ICONS.bucket;
  propFillIcon.style.lineHeight = "1";
  const propFillSwatch = document.createElement("span");
  propFillSwatch.style.cssText = "width:16px;height:3px;border-radius:1px;display:block;";
  propFillBtn.appendChild(propFillIcon);
  propFillBtn.appendChild(propFillSwatch);
  propBar.appendChild(propFillBtn);

  const propTextBtn = document.createElement("button");
  propTextBtn.className = "tvd-prop-btn";
  propTextBtn.style.cssText = "flex-direction:column;gap:1px;padding:2px 6px;height:28px;";
  propTextBtn.title = "Text Color";
  const propTextIcon = document.createElement("span");
  propTextIcon.innerHTML = ICONS.textBtn;
  propTextIcon.style.lineHeight = "1";
  const propTextSwatch = document.createElement("span");
  propTextSwatch.style.cssText = "width:16px;height:3px;border-radius:1px;display:block;background:#d1d4dc;";
  propTextBtn.appendChild(propTextIcon);
  propTextBtn.appendChild(propTextSwatch);
  propBar.appendChild(propTextBtn);

  const propWidthBtn = document.createElement("button");
  propWidthBtn.className = "tvd-prop-btn";
  propWidthBtn.title = "Line Width";
  propBar.appendChild(propWidthBtn);

  const propStyleBtn = document.createElement("button");
  propStyleBtn.className = "tvd-prop-btn";
  propStyleBtn.title = "Line Style";
  propBar.appendChild(propStyleBtn);

  const propSep = document.createElement("div");
  propSep.className = "tvd-sep";
  propBar.appendChild(propSep);

  const propCfgBtn = document.createElement("button");
  propCfgBtn.className = "tvd-btn";
  propCfgBtn.innerHTML = ICONS.settings;
  propCfgBtn.title = "Settings";
  propCfgBtn.onclick = () => {
    const s = getSelectedShape();
    if (s) openSettingsModal(s);
  };
  propBar.appendChild(propCfgBtn);

  const propCloneBtn = document.createElement("button");
  propCloneBtn.className = "tvd-btn";
  propCloneBtn.innerHTML = ICONS.clone;
  propCloneBtn.title = "Clone";
  propCloneBtn.onclick = () => {
    const selected = getSelectedShapes();
    if (!selected.length) return;
    pushHistory();
    const newIds = [];
    for (const s of selected) {
      const copy = JSON.parse(JSON.stringify(s));
      copy.id = Date.now() + Math.random();
      copy.pts = copy.pts.map((p) => {
        const sp = toScreenPt(p);
        return toChartPt(sp.x + 18, sp.y + 16);
      });
      getShapes().push(copy);
      newIds.push(copy.id);
    }
    state.selectedIds = new Set(newIds);
    state.selectedId = newIds[0] || null;
    saveDb();
    refreshStatus();
    refreshPropBar();
  };
  propBar.appendChild(propCloneBtn);

  const propLockBtn = document.createElement("button");
  propLockBtn.className = "tvd-btn";
  propLockBtn.innerHTML = ICONS.lock;
  propLockBtn.title = "Lock";
  propLockBtn.onclick = () => {
    const selected = getSelectedShapes();
    if (!selected.length) return;
    const nextLocked = !selected.every((x) => x.locked);
    for (const s of selected) s.locked = nextLocked;
    saveDb();
    refreshPropBar();
  };
  propBar.appendChild(propLockBtn);

  const propDelBtn = document.createElement("button");
  propDelBtn.className = "tvd-btn danger";
  propDelBtn.innerHTML = ICONS.trash;
  propDelBtn.title = "Remove (Del)";
  propDelBtn.onclick = () => {
    const selected = getSelectedShapes();
    if (!selected.length) return;
    pushHistory();
    const delSet = new Set(selected.map((s) => s.id));
    state.db[state.ticker] = getShapes().filter((x) => !delSet.has(x.id));
    clearSelection();
    saveDb();
    refreshStatus();
    refreshPropBar();
  };
  propBar.appendChild(propDelBtn);

  document.body.appendChild(propBar);

  const popover = document.createElement("div");
  popover.id = "tv-draw-popover";
  popover.className = "tvd-popover";
  document.body.appendChild(popover);

  function closePopover() {
    popover.style.display = "none";
    popover.style.maxHeight = "";
    popover.style.overflowY = "";
  }

  function positionPopover(anchorEl) {
    const r = anchorEl.getBoundingClientRect();
    popover.style.display = "block";
    const pr = popover.getBoundingClientRect();
    const pad = 8;
    const w = pr.width || 220;
    const h = pr.height || 180;
    const left = Math.max(pad, Math.min(r.left, window.innerWidth - w - pad));
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - pad) {
      const aboveTop = r.top - h - 6;
      if (aboveTop >= pad || r.top > window.innerHeight - r.bottom) {
        top = Math.max(pad, aboveTop);
      } else {
        top = Math.max(pad, window.innerHeight - h - pad);
      }
    }
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  function hexToHsv(hex) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");
    if (!m) return { h: 220, s: 0.84, v: 1 };
    const r = parseInt(m[1], 16) / 255;
    const g = parseInt(m[2], 16) / 255;
    const b = parseInt(m[3], 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return { h, s: max === 0 ? 0 : d / max, v: max };
  }

  function hsvToHex(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function showColorPopover(anchorEl, currentColor, currentOpacity, onPick) {
    popover.innerHTML = "";
    let curHex = /^#[0-9a-f]{6}$/i.test(currentColor || "") ? currentColor : "#2962ff";
    let curOp = currentOpacity !== undefined ? Number(currentOpacity) : 1;
    let hsv = hexToHsv(curHex);

    const grid = document.createElement("div");
    grid.className = "tvd-color-grid";
    for (const c of TV_PALETTE) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "tvd-color-cell" + (c.toLowerCase() === curHex.toLowerCase() ? " selected" : "");
      cell.style.background = c;
      cell.onclick = (ev) => {
        ev.stopPropagation();
        curHex = c;
        onPick(c, curOp);
        closePopover();
      };
      grid.appendChild(cell);
    }
    popover.appendChild(grid);

    const opRow = document.createElement("div");
    opRow.style.cssText = "display:flex;align-items:center;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);font-size:11px;color:#9598a1;";
    const opRange = document.createElement("input");
    opRange.type = "range";
    opRange.className = "tvd-alpha-slider";
    opRange.style.maxWidth = "none";
    opRange.min = "0";
    opRange.max = "100";
    opRange.value = String(Math.round(curOp * 100));
    opRange.style.setProperty("--tvd-alpha-color", curHex);
    const opLbl = document.createElement("span");
    opLbl.style.cssText = "min-width:34px;text-align:right;font-variant-numeric:tabular-nums;";
    opLbl.textContent = `${Math.round(curOp * 100)}%`;
    opRange.oninput = (ev) => {
      ev.stopPropagation();
      curOp = Number(opRange.value) / 100;
      opLbl.textContent = `${opRange.value}%`;
      onPick(curHex, curOp);
    };
    opRow.appendChild(opRange);
    opRow.appendChild(opLbl);
    popover.appendChild(opRow);

    const customRow = document.createElement("div");
    customRow.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:8px;";
    const preview = document.createElement("span");
    preview.style.cssText = `width:26px;height:26px;border-radius:6px;border:1px solid rgba(255,255,255,0.16);background:${curHex};opacity:${curOp};flex-shrink:0;`;
    const hexInp = document.createElement("input");
    hexInp.type = "text";
    hexInp.className = "tvd-input";
    hexInp.style.cssText = "flex:1;height:26px;padding:0 8px;font-family:monospace;font-size:11px;";
    hexInp.value = curHex;
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "tvd-btn-sec";
    toggleBtn.style.cssText = "width:26px;height:26px;padding:0;display:inline-flex;align-items:center;justify-content:center;font-size:14px;";
    toggleBtn.textContent = "+";

    const hsvPanel = document.createElement("div");
    hsvPanel.style.cssText = "display:none;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);";

    const svBox = document.createElement("div");
    svBox.style.cssText = "position:relative;width:100%;height:112px;border-radius:7px;cursor:crosshair;overflow:hidden;border:1px solid rgba(255,255,255,0.1);";
    const svWhite = document.createElement("div");
    svWhite.style.cssText = "position:absolute;inset:0;background:linear-gradient(to right,#fff,transparent);";
    const svBlack = document.createElement("div");
    svBlack.style.cssText = "position:absolute;inset:0;background:linear-gradient(to top,#000,transparent);";
    const svThumb = document.createElement("div");
    svThumb.style.cssText = "position:absolute;width:12px;height:12px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 3px rgba(0,0,0,0.8);transform:translate(-50%,-50%);pointer-events:none;";
    svBox.appendChild(svWhite);
    svBox.appendChild(svBlack);
    svBox.appendChild(svThumb);

    const hueRange = document.createElement("input");
    hueRange.type = "range";
    hueRange.min = "0";
    hueRange.max = "360";
    hueRange.value = String(Math.round(hsv.h));
    hueRange.style.cssText = "width:100%;height:10px;margin-top:8px;-webkit-appearance:none;appearance:none;border-radius:999px;cursor:pointer;background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);";

    const syncUi = (emit) => {
      svBox.style.background = `hsl(${hsv.h}, 100%, 50%)`;
      svThumb.style.left = `${hsv.s * 100}%`;
      svThumb.style.top = `${(1 - hsv.v) * 100}%`;
      curHex = hsvToHex(hsv.h, hsv.s, hsv.v);
      hexInp.value = curHex;
      preview.style.background = curHex;
      preview.style.opacity = String(curOp);
      opRange.style.setProperty("--tvd-alpha-color", curHex);
      if (emit) onPick(curHex, curOp);
    };

    const pickSv = (cx, cy) => {
      const r = svBox.getBoundingClientRect();
      hsv.s = Math.max(0, Math.min(1, (cx - r.left) / r.width));
      hsv.v = Math.max(0, Math.min(1, 1 - (cy - r.top) / r.height));
      syncUi(true);
    };
    svBox.onmousedown = (ev) => {
      ev.stopPropagation();
      pickSv(ev.clientX, ev.clientY);
      const onMove = (m) => pickSv(m.clientX, m.clientY);
      const onUp = () => {
        window.removeEventListener("mousemove", onMove, true);
        window.removeEventListener("mouseup", onUp, true);
      };
      window.addEventListener("mousemove", onMove, true);
      window.addEventListener("mouseup", onUp, true);
    };
    svBox.addEventListener("touchstart", (ev) => {
      const t = ev.touches && ev.touches[0];
      if (!t) return;
      ev.preventDefault();
      ev.stopPropagation();
      pickSv(t.clientX, t.clientY);
      const onMove = (m) => {
        const mt = m.touches && m.touches[0];
        if (!mt) return;
        m.preventDefault();
        pickSv(mt.clientX, mt.clientY);
      };
      const onUp = () => {
        window.removeEventListener("touchmove", onMove, true);
        window.removeEventListener("touchend", onUp, true);
        window.removeEventListener("touchcancel", onUp, true);
      };
      window.addEventListener("touchmove", onMove, { passive: false, capture: true });
      window.addEventListener("touchend", onUp, true);
      window.addEventListener("touchcancel", onUp, true);
    }, { passive: false });
    hueRange.oninput = (ev) => {
      ev.stopPropagation();
      hsv.h = Number(hueRange.value);
      syncUi(true);
    };
    hexInp.onchange = () => {
      const v = hexInp.value.trim();
      if (/^#[0-9a-f]{6}$/i.test(v)) {
        curHex = v;
        hsv = hexToHsv(v);
        hueRange.value = String(Math.round(hsv.h));
        syncUi(true);
      }
    };
    toggleBtn.onclick = (ev) => {
      ev.stopPropagation();
      const open = hsvPanel.style.display === "none";
      hsvPanel.style.display = open ? "block" : "none";
      toggleBtn.textContent = open ? "−" : "+";
      syncUi(false);
      positionPopover(anchorEl);
    };

    hsvPanel.appendChild(svBox);
    hsvPanel.appendChild(hueRange);
    customRow.appendChild(preview);
    customRow.appendChild(hexInp);
    customRow.appendChild(toggleBtn);
    popover.appendChild(customRow);
    popover.appendChild(hsvPanel);

    positionPopover(anchorEl);
  }

  const TEMPLATES_KEY = "tv_draw_templates_v1";
  function loadTemplates() {
    try { return JSON.parse(localStorage.getItem(TEMPLATES_KEY) || "{}"); } catch { return {}; }
  }
  function saveTemplates(tpls) {
    try { localStorage.setItem(TEMPLATES_KEY, JSON.stringify(tpls)); } catch {}
  }

  const TEMPLATE_SKIP_KEYS = new Set(["id", "tool", "pts", "points", "name", "locked", "hidden", "tf", "timeframe", "tfMinutes", "ticker"]);

  function extractTemplateProps(s) {
    const out = {};
    for (const [k, v] of Object.entries(s)) {
      if (TEMPLATE_SKIP_KEYS.has(k) || v === undefined) continue;
      if (k === "text" && !v) continue;
      out[k] = typeof v === "object" && v !== null ? JSON.parse(JSON.stringify(v)) : v;
    }
    return out;
  }

  function applyTemplateProps(s, tpl) {
    if (!s || !tpl) return;
    for (const [k, v] of Object.entries(tpl)) {
      if (TEMPLATE_SKIP_KEYS.has(k)) continue;
      if (k === "text" && !v) continue;
      s[k] = typeof v === "object" && v !== null ? JSON.parse(JSON.stringify(v)) : v;
    }
  }

  function openTemplateMenu(anchorEl, shapes, onApplied) {
    const list = (shapes || []).filter(Boolean);
    if (!list.length) return;
    const primary = list[0];
    const tool = primary.tool;

    const renderMenu = (mode, targetName) => {
      const tpls = loadTemplates();
      const toolTpls = tpls[tool] || {};
      popover.innerHTML = "";
      popover.style.maxHeight = "";
      popover.style.overflowY = "";
      popover.style.minWidth = "220px";

      if (mode === "save" || mode === "rename") {
        const box = document.createElement("div");
        box.style.cssText = "padding:6px;display:flex;gap:6px;align-items:center;";
        box.onclick = (ev) => ev.stopPropagation();
        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "tvd-input";
        inp.style.cssText = "flex:1;min-width:120px;font-size:12px;padding:4px 6px;";
        inp.placeholder = tr("templateNamePlaceholder");
        inp.value = mode === "rename" ? targetName : "";
        const okBtn = document.createElement("button");
        okBtn.type = "button";
        okBtn.className = "tvd-btn-pri";
        okBtn.style.cssText = "padding:4px 8px;font-size:11px;";
        okBtn.textContent = tr("save");

        const commit = () => {
          const name = inp.value.trim();
          if (!name) return;
          if (!tpls[tool]) tpls[tool] = {};
          if (mode === "rename") {
            if (name !== targetName && toolTpls[targetName]) {
              tpls[tool][name] = toolTpls[targetName];
              delete tpls[tool][targetName];
            }
          } else {
            tpls[tool][name] = extractTemplateProps(primary);
          }
          saveTemplates(tpls);
          renderMenu("list");
        };

        okBtn.onclick = commit;
        inp.onkeydown = (ev) => {
          ev.stopPropagation();
          if (ev.key === "Enter") commit();
          else if (ev.key === "Escape") renderMenu("list");
        };
        box.appendChild(inp);
        box.appendChild(okBtn);
        popover.appendChild(box);
        positionPopover(anchorEl);
        setTimeout(() => { inp.focus(); inp.select(); }, 0);
        return;
      }

      const mkItem = (label, fn) => {
        const item = document.createElement("div");
        item.className = "tvd-menu-item";
        item.textContent = label;
        item.onclick = (ev) => { ev.stopPropagation(); fn(); };
        popover.appendChild(item);
      };

      mkItem(tr("saveAs"), () => renderMenu("save"));

      mkItem(tr("saveAsDefault"), () => {
        const props = extractTemplateProps(primary);
        if (!tpls[tool]) tpls[tool] = {};
        tpls[tool].__default__ = props;
        saveTemplates(tpls);
        rememberToolPreset(primary);
        for (const k of ["color", "fillColor", "fillOpacity", "lineOpacity", "lineWidth", "lineStyle", "textColor", "fontSize", "showMidline", "rrRatio", "showPriceLabels"]) {
          if (props[k] !== undefined) state.config[k] = props[k];
        }
        saveConfig();
        closePopover();
      });

      mkItem(tr("applyDefaultTemplate"), () => {
        const savedDef = toolTpls.__default__;
        for (const sh of list) {
          if (savedDef) {
            applyTemplateProps(sh, savedDef);
          } else {
            applyTemplateProps(sh, {
              color: state.config.color,
              fillColor: state.config.fillColor,
              fillOpacity: state.config.fillOpacity,
              lineOpacity: state.config.lineOpacity,
              lineWidth: state.config.lineWidth,
              lineStyle: state.config.lineStyle,
              textColor: state.config.textColor,
              fontSize: state.config.fontSize,
              showMidline: state.config.showMidline,
              rrRatio: state.config.rrRatio,
              showPriceLabels: state.config.showPriceLabels,
            });
          }
          rememberToolPreset(sh);
        }
        if (onApplied) onApplied();
        closePopover();
      });

      const names = Object.keys(toolTpls).filter((n) => n !== "__default__");
      if (names.length) {
        const hr = document.createElement("div");
        hr.className = "tvd-tpl-divider";
        popover.appendChild(hr);
        const tplList = document.createElement("div");
        tplList.className = "tvd-tpl-list";
        tplList.addEventListener("wheel", (ev) => ev.stopPropagation(), { passive: true });
        for (const name of names) {
          const item = document.createElement("div");
          item.className = "tvd-menu-item tvd-tpl-row";
          const lbl = document.createElement("span");
          lbl.textContent = name;
          lbl.style.cssText = "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
          const acts = document.createElement("span");
          acts.className = "tvd-tpl-actions";

          const renBtn = document.createElement("button");
          renBtn.type = "button";
          renBtn.className = "tvd-tpl-icon-btn";
          renBtn.title = tr("rename");
          renBtn.textContent = "✎";
          renBtn.onclick = (ev) => {
            ev.stopPropagation();
            renderMenu("rename", name);
          };

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "tvd-tpl-icon-btn";
          delBtn.title = tr("delete");
          delBtn.textContent = "✕";
          delBtn.onclick = (ev) => {
            ev.stopPropagation();
            delete tpls[tool][name];
            saveTemplates(tpls);
            renderMenu("list");
          };

          acts.appendChild(renBtn);
          acts.appendChild(delBtn);
          item.appendChild(lbl);
          item.appendChild(acts);
          item.onclick = (ev) => {
            ev.stopPropagation();
            for (const sh of list) {
              applyTemplateProps(sh, toolTpls[name]);
              rememberToolPreset(sh);
            }
            nllLog(`Template applied: ${tool} / ${name}`);
            if (onApplied) onApplied();
            closePopover();
          };
          tplList.appendChild(item);
        }
        popover.appendChild(tplList);
      }
      positionPopover(anchorEl);
    };

    renderMenu("list");
    if (typeof window.__nllSyncCloudTemplates === "function") {
      window.__nllSyncCloudTemplates(tool).then((ok) => {
        if (ok && popover.style.display === "block") {
          setTimeout(() => {
            if (popover.style.display === "block") renderMenu("list");
          }, 500);
        }
      });
    }
  }

  propTplBtn.onclick = (e) => {
    e.stopPropagation();
    openTemplateMenu(propTplBtn, getSelectedShapes(), () => {
      saveDb();
      refreshPropBar();
    });
  };

  let activeInlineEditorCleanup = null;

  function openInlineShapeTextEditor(shape, clientX, clientY, opts) {
    if (!shape) return;
    if (activeInlineEditorCleanup) activeInlineEditorCleanup(true);
    const options = opts || {};
    const isTable = shape.tool === "table";
    const cellRow = isTable ? (options.row ?? shape._activeCell?.r ?? 0) : 0;
    const cellCol = isTable ? (options.col ?? shape._activeCell?.c ?? 0) : 0;
    if (isTable) shape._activeCell = { r: cellRow, c: cellCol };

    const preSnap = JSON.stringify(getShapes());
    const origText = isTable
      ? String((shape.cells && shape.cells[cellRow] && shape.cells[cellRow][cellCol]) || "")
      : String(shape.text || "");
    shape._editingText = true;

    const fontFamily = UI_FONT_STACK;
    const fSize = shape.fontSize || (shape.tool === "text" ? 16 : shape.tool === "comment" ? 15 : shape.tool === "signpost" ? 13 : 14);
    const fWeight = shape.boldText ? "700" : "400";
    const fStyle = shape.italicText ? "italic" : "normal";
    const lhPx = Math.ceil(fSize * 1.3);

    const ta = document.createElement("textarea");
    ta.className = "tvd-inline-ta";
    ta.placeholder = isTable ? "" : "Add text";
    ta.value = origText;
    ta.rows = 1;
    ta.spellcheck = false;

    const isMultilineAnnotation = ["text", "textnote", "pricenote", "note", "callout", "comment", "signpost"].includes(shape.tool);
    const shouldRemoveIfEmpty = shape.tool === "text" || (options.isNew && ["callout", "textnote", "comment", "signpost"].includes(shape.tool));
    ta.placeholder = "";

    const getEditBox = () => {
      const baseRect = typeof overlay !== "undefined" && overlay ? overlay.getBoundingClientRect() : chartRect;
      if (isTable && shape._tableCells) {
        const cr = shape._tableCells.find((c) => c.r === cellRow && c.c === cellCol);
        if (cr) {
          return {
            left: baseRect.left + cr.x + 6,
            top: baseRect.top + cr.y + 4,
            w: Math.max(36, cr.w - 12),
            h: Math.max(lhPx + 4, cr.h - 8),
            align: shape.horzAlign || shape.textAlign || "left",
            color: shape.textColor || "#131722",
          };
        }
      }
      if (shape._textEditRect) {
        const r = shape._textEditRect;
        if (r.tx != null && r.ty != null) {
          return {
            left: baseRect.left + r.tx,
            top: baseRect.top + r.ty,
            w: Math.max(52, r.w),
            h: Math.max(lhPx + 2, r.h),
            align: r.align || shape.textAlign || "center",
            vAlign: r.vAlign || shape.textVAlign || "top",
            rot: r.rot || 0,
            anchored: true,
            color: r.color || shape.textColor || "#d1d4dc",
          };
        }
        return {
          left: baseRect.left + r.x,
          top: baseRect.top + r.y,
          w: Math.max(52, r.w),
          h: Math.max(lhPx + 2, r.h),
          align: r.align || shape.textAlign || "left",
          rot: 0,
          anchored: false,
          color: r.color || shape.textColor || "#d1d4dc",
        };
      }
      return {
        left: Math.max(24, Math.min(clientX, window.innerWidth - 160)),
        top: Math.max(24, Math.min(clientY - lhPx / 2, window.innerHeight - 40)),
        w: 110,
        h: lhPx + 4,
        align: shape.textAlign || "left",
        rot: 0,
        anchored: false,
        color: shape.textColor || state.config.textColor || "#d1d4dc",
      };
    };

    const box0 = getEditBox();
    const activeCaretColor = box0.color === "#ffffff" ? "#ffffff" : "#2962ff";
    Object.assign(ta.style, {
      position: "fixed",
      left: `${box0.left}px`,
      top: `${box0.top}px`,
      width: `${box0.w}px`,
      height: `${box0.h}px`,
      transformOrigin: "0 0",
      transform: "none",
      zIndex: "100030",
      background: "transparent",
      color: box0.color,
      caretColor: !isTable && !origText ? "transparent" : activeCaretColor,
      border: "none",
      borderRadius: "0",
      padding: box0.anchored ? "2px 6px" : "0",
      margin: "0",
      textIndent: "0",
      letterSpacing: "normal",
      minWidth: "0",
      minHeight: "0",
      maxWidth: "none",
      maxHeight: "none",
      fontSize: `${fSize}px`,
      fontWeight: fWeight,
      fontStyle: fStyle,
      fontFamily,
      lineHeight: `${lhPx}px`,
      textAlign: box0.align,
      outline: "none",
      resize: "none",
      overflow: "hidden",
      whiteSpace: "pre",
      boxSizing: "border-box",
    });

    let ghost = null;
    if (!isTable) {
      ghost = document.createElement("div");
      ghost.style.cssText = ta.style.cssText;
      ghost.style.zIndex = "100029";
      ghost.style.pointerEvents = "none";
      ghost.style.opacity = "0.78";
      ghost.style.caretColor = "transparent";
      const labelNode = document.createTextNode("Add text");
      const caretNode = document.createElement("span");
      caretNode.className = "tvd-fake-caret";
      caretNode.style.background = activeCaretColor;
      ghost.appendChild(labelNode);
      ghost.appendChild(caretNode);
      ghost.style.display = origText ? "none" : "block";
    }

    const syncGhostVisibility = () => {
      if (!ghost) return;
      const empty = ta.value.length === 0;
      ghost.style.display = empty ? "block" : "none";
      ta.style.caretColor = empty ? "transparent" : activeCaretColor;
    };

    const measureCtx = document.createElement("canvas").getContext("2d");
    const syncLayout = () => {
      if (done) return;
      const lines = (ta.value || (!isTable ? "Add text" : " ")).split("\n");
      let maxW = 48;
      if (measureCtx) {
        measureCtx.font = `${fStyle} ${fWeight} ${fSize}px ${fontFamily}`;
        for (const l of lines) maxW = Math.max(maxW, Math.ceil(measureCtx.measureText(l).width));
      }
      const box = getEditBox();
      const w = isTable ? box.w : Math.max(box.w, maxW + 10);
      const h = Math.max(box.h, lines.length * lhPx + 2);
      ta.style.left = `${box.left}px`;
      ta.style.top = `${box.top}px`;
      ta.style.width = `${w}px`;
      ta.style.height = `${h}px`;
      if (box.anchored) {
        const padX = 6;
        const padY = 2;
        const boxW = w + padX * 2;
        const boxH = h + padY * 2;
        ta.style.width = `${boxW}px`;
        ta.style.height = `${boxH}px`;
        const bLeft = (box.align === "left" ? 0 : box.align === "right" ? -w : -w / 2) - padX;
        const bTop = (box.vAlign === "bottom" ? 6 : box.vAlign === "middle" ? -h / 2 : -6 - h) - padY;
        ta.style.transform = box.rot ? `rotate(${box.rot}rad) translate(${bLeft}px, ${bTop}px)` : `translate(${bLeft}px, ${bTop}px)`;
      } else {
        ta.style.transform = "none";
      }
      if (ghost) {
        ghost.style.left = ta.style.left;
        ghost.style.top = ta.style.top;
        ghost.style.width = ta.style.width;
        ghost.style.height = ta.style.height;
        ghost.style.transform = ta.style.transform;
      }
    };

    const syncLoop = () => {
      if (done) return;
      syncLayout();
      requestAnimationFrame(syncLoop);
    };

    ta.addEventListener("input", () => {
      if (isTable) {
        if (!Array.isArray(shape.cells)) shape.cells = [];
        if (!Array.isArray(shape.cells[cellRow])) shape.cells[cellRow] = [];
        shape.cells[cellRow][cellCol] = ta.value;
      } else {
        shape.text = ta.value;
      }
      syncGhostVisibility();
      syncLayout();
    });
    for (const evName of ["mousedown", "pointerdown", "dblclick"]) {
      ta.addEventListener(evName, (ev) => ev.stopPropagation());
    }

    if (ghost) document.body.appendChild(ghost);
    document.body.appendChild(ta);
    let done = false;
    syncLayout();
    requestAnimationFrame(syncLoop);
    setTimeout(() => {
      if (done) return;
      ta.focus();
      const len = ta.value.length;
      ta.setSelectionRange(len, len);
    }, 0);

    const commit = (save, nextCell = null) => {
      if (done) return;
      done = true;
      activeInlineEditorCleanup = null;
      delete shape._editingText;
      const rawVal = ta.value;
      const val = !isTable && !rawVal.trim() ? "" : rawVal;
      if (ghost) ghost.remove();
      ta.remove();
      if (!save) {
        if (isTable && shape.cells?.[cellRow]) shape.cells[cellRow][cellCol] = origText;
        else {
          shape.text = origText;
          if (shouldRemoveIfEmpty && !origText.trim()) {
            state.db[state.ticker] = getShapes().filter((x) => x.id !== shape.id);
            clearSelection();
            saveDb();
            refreshStatus();
          }
        }
        refreshPropBar();
        return;
      }
      if (!isTable && shouldRemoveIfEmpty && !val.trim()) {
        state.db[state.ticker] = getShapes().filter((x) => x.id !== shape.id);
        clearSelection();
        saveDb();
        refreshStatus();
        refreshPropBar();
        return;
      }
      if (val !== origText) {
        if (isTable) {
          if (!Array.isArray(shape.cells)) shape.cells = [];
          if (!Array.isArray(shape.cells[cellRow])) shape.cells[cellRow] = [];
          shape.cells[cellRow][cellCol] = val;
        } else {
          shape.text = val;
        }
        pushHistory(preSnap);
        saveDb();
        refreshPropBar();
      }
      if (nextCell && isTable) {
        setTimeout(() => openInlineShapeTextEditor(shape, clientX, clientY, nextCell), 0);
      }
    };

    activeInlineEditorCleanup = commit;

    ta.addEventListener("keydown", (ke) => {
      ke.stopPropagation();
      if (ke.key === "Escape") {
        ke.preventDefault();
        commit(false);
      } else if (ke.key === "Enter") {
        if (isTable) {
          if (!ke.shiftKey) {
            ke.preventDefault();
            if (ke.ctrlKey || ke.metaKey) {
              commit(true);
            } else {
              const rows = shape.rowsCount || shape.cells.length || 3;
              if (cellRow + 1 < rows) commit(true, { row: cellRow + 1, col: cellCol });
              else commit(true);
            }
          }
        } else if (isMultilineAnnotation) {
          if (ke.ctrlKey || ke.metaKey) {
            ke.preventDefault();
            commit(true);
          } else {
            requestAnimationFrame(syncLayout);
          }
        } else if (!ke.shiftKey) {
          ke.preventDefault();
          commit(true);
        }
      } else if (ke.key === "Tab" && isTable) {
        ke.preventDefault();
        const rows = shape.rowsCount || shape.cells.length || 3;
        const cols = shape.colsCount || (shape.cells[0] && shape.cells[0].length) || 3;
        const idx = cellRow * cols + cellCol + (ke.shiftKey ? -1 : 1);
        const total = rows * cols;
        const nextIdx = (idx + total) % total;
        commit(true, { row: Math.floor(nextIdx / cols), col: nextIdx % cols });
      }
    });
    ta.addEventListener("blur", () => commit(true));
  }

  propTextBtn.onclick = (e) => {
    e.stopPropagation();
    const selected = getSelectedShapes();
    if (!selected.length) return;
    const s = selected[0];
    showColorPopover(propTextBtn, s.textColor || "#d1d4dc", undefined, (c) => {
      pushHistory();
      for (const item of selected) {
        item.textColor = c;
        rememberToolPreset(item);
      }
      saveDb();
      refreshPropBar();
    });
    const txtWrap = document.createElement("div");
    txtWrap.style.cssText = "margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #2e2e2e;";
    const txtInp = document.createElement("input");
    txtInp.type = "text";
    txtInp.className = "tvd-input";
    txtInp.placeholder = "Add / edit text...";
    txtInp.style.cssText = "width:100%;font-size:12px;";
    txtInp.value = s.text || "";
    const preSnap = JSON.stringify(getShapes());
    txtInp.oninput = () => {
      s.text = txtInp.value;
    };
    txtInp.onchange = () => {
      if (preSnap !== JSON.stringify(getShapes())) pushHistory(preSnap);
      saveDb();
    };
    txtInp.onkeydown = (ke) => {
      ke.stopPropagation();
      if (ke.key === "Enter") {
        if (preSnap !== JSON.stringify(getShapes())) pushHistory(preSnap);
        saveDb();
        closePopover();
      } else if (ke.key === "Escape") {
        closePopover();
      }
    };
    txtWrap.appendChild(txtInp);
    popover.prepend(txtWrap);
    setTimeout(() => txtInp.focus(), 0);
  };

  function bindPropColorButton(btn, colorKey, opacityKey, defaultOpacity, fallbackColorFn) {
    btn.onclick = (e) => {
      e.stopPropagation();
      const selected = getSelectedShapes();
      if (!selected.length) return;
      const s = selected[0];
      let pushed = false;
      showColorPopover(btn, fallbackColorFn(s), s[opacityKey] ?? defaultOpacity, (c, op) => {
        if (!pushed) { pushHistory(); pushed = true; }
        for (const item of selected) {
          item[colorKey] = c;
          item[opacityKey] = op;
          rememberToolPreset(item);
        }
        scheduleSaveDb();
        refreshPropBar();
      });
    };
  }

  bindPropColorButton(propColorBtn, "color", "lineOpacity", 1, (s) => s.color || state.config.color);
  bindPropColorButton(propFillBtn, "fillColor", "fillOpacity", 0.16, (s) => s.fillColor || s.color || state.config.fillColor);

  propWidthBtn.onclick = (e) => {
    e.stopPropagation();
    const selected = getSelectedShapes();
    if (!selected.length) return;
    const s = selected[0];
    popover.innerHTML = "";
    for (const w of [1, 2, 3, 4]) {
      const item = document.createElement("div");
      item.className = "tvd-menu-item" + ((s.lineWidth || 2) === w ? " active" : "");
      item.innerHTML = `<span style="display:inline-block;width:48px;height:${w}px;background:#d1d4dc;border-radius:1px;"></span><span>${w}px</span>`;
      item.onclick = () => {
        pushHistory();
        for (const sh of selected) {
          sh.lineWidth = w;
          rememberToolPreset(sh);
        }
        saveDb();
        refreshPropBar();
        closePopover();
      };
      popover.appendChild(item);
    }
    positionPopover(propWidthBtn);
  };

  propStyleBtn.onclick = (e) => {
    e.stopPropagation();
    const selected = getSelectedShapes();
    if (!selected.length) return;
    const s = selected[0];
    popover.innerHTML = "";
    const styles = [
      { id: "solid", label: "Line", border: "solid" },
      { id: "dash", label: "Dashed", border: "dashed" },
      { id: "dot", label: "Dotted", border: "dotted" },
    ];
    for (const st of styles) {
      const item = document.createElement("div");
      item.className = "tvd-menu-item" + ((s.lineStyle || "solid") === st.id ? " active" : "");
      item.innerHTML = `<span style="display:inline-block;width:48px;border-top:2px ${st.border} #d1d4dc;"></span><span>${st.label}</span>`;
      item.onclick = () => {
        pushHistory();
        for (const sh of selected) {
          sh.lineStyle = st.id;
          rememberToolPreset(sh);
        }
        saveDb();
        refreshPropBar();
        closePopover();
      };
      popover.appendChild(item);
    }
    positionPopover(propStyleBtn);
  };

  const tvdTooltip = document.createElement("div");
  tvdTooltip.className = "tvd-tooltip";
  document.body.appendChild(tvdTooltip);
  let tipTimer = null;
  let tipTarget = null;

  function hideTvdTooltip() {
    if (tipTimer) {
      clearTimeout(tipTimer);
      tipTimer = null;
    }
    tipTarget = null;
    tvdTooltip.style.display = "none";
  }

  function showTvdTooltip(el) {
    const raw = el.getAttribute("data-tvd-tip") || el.getAttribute("title");
    if (!raw) return;
    if (el.hasAttribute("title")) {
      el.setAttribute("data-tvd-tip", raw);
      el.removeAttribute("title");
    }
    tvdTooltip.innerHTML = "";
    const match = raw.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    if (match && /^(Ctrl|Alt|Shift|Esc|Del|Backspace|Enter|[A-Z0-9])/i.test(match[2]) && match[2].length <= 18) {
      const labelSpan = document.createElement("span");
      labelSpan.textContent = match[1];
      const kbd = document.createElement("kbd");
      kbd.className = "tvd-tooltip-kbd";
      kbd.textContent = match[2];
      tvdTooltip.appendChild(labelSpan);
      tvdTooltip.appendChild(kbd);
    } else {
      tvdTooltip.textContent = raw;
    }
    tvdTooltip.style.display = "inline-flex";
    const r = el.getBoundingClientRect();
    const tw = tvdTooltip.offsetWidth;
    const th = tvdTooltip.offsetHeight;
    let left = r.left + r.width / 2 - tw / 2;
    left = Math.max(8, Math.min(window.innerWidth - tw - 8, left));
    let top = r.bottom + 7;
    if (top + th > window.innerHeight - 8) {
      top = Math.max(8, r.top - th - 7);
    }
    tvdTooltip.style.left = `${Math.round(left)}px`;
    tvdTooltip.style.top = `${Math.round(top)}px`;
  }

  document.addEventListener("mouseover", (e) => {
    const t = e.target && e.target.closest ? e.target.closest("#tv-draw-status [title], #tv-draw-status [data-tvd-tip], #tv-draw-propbar [title], #tv-draw-propbar [data-tvd-tip], #tv-draw-favbar [title], #tv-draw-favbar [data-tvd-tip], #tv-draw-replaybar [title], #tv-draw-replaybar [data-tvd-tip], #tv-draw-modal [title], #tv-draw-modal [data-tvd-tip]") : null;
    if (!t) {
      if (tipTarget) hideTvdTooltip();
      return;
    }
    if (t === tipTarget) return;
    hideTvdTooltip();
    tipTarget = t;
    if (t.hasAttribute("title")) {
      t.setAttribute("data-tvd-tip", t.getAttribute("title") || "");
      t.removeAttribute("title");
    }
    tipTimer = setTimeout(() => showTvdTooltip(t), 240);
  }, true);
  document.addEventListener("mouseout", (e) => {
    if (tipTarget && e.relatedTarget && tipTarget.contains(e.relatedTarget)) return;
    if (tipTarget && (!e.relatedTarget || !e.relatedTarget.closest || e.relatedTarget.closest("[data-tvd-tip]") !== tipTarget)) {
      hideTvdTooltip();
    }
  }, true);
  document.addEventListener("mousedown", hideTvdTooltip, true);
  window.addEventListener("blur", hideTvdTooltip);

  const REPLAY_SPEEDS = [
    { label: "0.5x", ms: 1000 },
    { label: "1x", ms: 500 },
    { label: "2x", ms: 250 },
    { label: "4x", ms: 120 },
    { label: "8x", ms: 60 },
  ];

  const replayBar = document.createElement("div");
  replayBar.id = "tv-draw-replaybar";
  replayBar.className = "tvd-bar";
  replayBar.style.display = "none";
  replayBar.style.left = uiSaved.replayLeft || "50%";
  replayBar.style.top = uiSaved.replayTop || (window.__TV_DRAW_MOBILE__ ? "12px" : "calc(100% - 110px)");
  if (!uiSaved.replayLeft) replayBar.style.transform = "translateX(-50%)";

  const replayDrag = document.createElement("div");
  replayDrag.className = "tvd-drag";
  replayDrag.innerHTML = ICONS.drag;
  replayBar.appendChild(replayDrag);

  const replayJumpBtn = document.createElement("button");
  replayJumpBtn.className = "tvd-btn";
  replayJumpBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`;
  replayJumpBtn.title = tr("replayJump");
  replayJumpBtn.onclick = () => startReplayPick();
  replayBar.appendChild(replayJumpBtn);

  const replayPrevBtn = document.createElement("button");
  replayPrevBtn.className = "tvd-btn";
  replayPrevBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>`;
  replayPrevBtn.title = tr("replayPrev");
  replayPrevBtn.onclick = () => stepReplay(-1);
  replayBar.appendChild(replayPrevBtn);

  const replayPlayBtn = document.createElement("button");
  replayPlayBtn.className = "tvd-btn";
  replayPlayBtn.onclick = () => toggleReplayPlay();
  replayBar.appendChild(replayPlayBtn);

  const replayNextBtn = document.createElement("button");
  replayNextBtn.className = "tvd-btn";
  replayNextBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>`;
  replayNextBtn.title = tr("replayNext");
  replayNextBtn.onclick = () => stepReplay(1);
  replayBar.appendChild(replayNextBtn);

  const replaySpeedBtn = document.createElement("button");
  replaySpeedBtn.className = "tvd-prop-btn";
  replaySpeedBtn.style.cssText = "font-size:11px;font-weight:600;padding:0 7px;height:22px;border-radius:4px;min-width:34px;";
  replaySpeedBtn.onclick = () => {
    state.replay.speedIdx = (state.replay.speedIdx + 1) % REPLAY_SPEEDS.length;
    if (state.replay.playing) {
      pauseReplay();
      playReplay();
    }
    refreshReplayBar();
  };
  replayBar.appendChild(replaySpeedBtn);

  const replayIndiBtn = document.createElement("button");
  replayIndiBtn.className = "tvd-prop-btn";
  replayIndiBtn.style.cssText = "font-size:11px;font-weight:600;padding:0 7px;height:22px;border-radius:4px;";
  replayIndiBtn.textContent = "Indi";
  replayIndiBtn.title = tr("replayHideIndi");
  replayIndiBtn.onclick = () => {
    state.replay.hideIndicators = !state.replay.hideIndicators;
    refreshReplayBar();
  };
  replayBar.appendChild(replayIndiBtn);

  const replayInfo = document.createElement("span");
  replayInfo.style.cssText = "font-size:11px;color:#b2b5be;padding:0 6px;white-space:nowrap;font-variant-numeric:tabular-nums;";
  replayBar.appendChild(replayInfo);

  const replayCloseBtn = document.createElement("button");
  replayCloseBtn.className = "tvd-btn danger";
  replayCloseBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  replayCloseBtn.title = tr("replayExit");
  replayCloseBtn.onclick = () => stopReplay();
  replayBar.appendChild(replayCloseBtn);

  document.body.appendChild(replayBar);
  makeDraggable(replayDrag, replayBar, "replay");

  function formatReplayTime(ts) {
    if (ts == null || !Number.isFinite(ts)) return "";
    const d = new Date(ts * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function refreshReplayBar() {
    const r = state.replay;
    pillReplayBtn.classList.toggle("active", !!r.active);
    if (!r.active) {
      replayBar.style.display = "none";
      return;
    }
    replayBar.style.display = "flex";
    replayJumpBtn.classList.toggle("active", !!r.picking);
    replayPlayBtn.innerHTML = r.playing
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
    replayPlayBtn.title = r.playing ? tr("replayPause") : tr("replayPlay");
    replaySpeedBtn.textContent = REPLAY_SPEEDS[r.speedIdx]?.label || "1x";
    replayIndiBtn.classList.toggle("active", r.hideIndicators !== false);
    replayIndiBtn.style.textDecoration = r.hideIndicators !== false ? "none" : "line-through";
    if (r.picking) {
      replayInfo.textContent = tr("replayPickHint");
    } else if (r.cutTime != null) {
      replayInfo.textContent = formatReplayTime(r.cutTime);
    } else {
      replayInfo.textContent = "";
    }
  }

  function pauseReplay() {
    if (state.replay.timer) {
      clearInterval(state.replay.timer);
      state.replay.timer = null;
    }
    state.replay.playing = false;
  }

  function playReplay() {
    if (!state.replay.active || state.replay.cutTime == null) return;
    pauseReplay();
    state.replay.playing = true;
    const ms = REPLAY_SPEEDS[state.replay.speedIdx]?.ms || 500;
    state.replay.timer = setInterval(() => {
      if (!stepReplay(1)) {
        pauseReplay();
        refreshReplayBar();
      }
    }, ms);
    refreshReplayBar();
  }

  function toggleReplayPlay() {
    if (state.replay.picking || state.replay.cutTime == null) return;
    if (state.replay.playing) {
      pauseReplay();
      refreshReplayBar();
    } else {
      playReplay();
    }
  }

  function startReplayPick() {
    pauseReplay();
    state.replay.active = true;
    state.replay.picking = true;
    state.replay.hoverIdx = null;
    selectTool("cursor");
    refreshReplayBar();
  }

  function setReplayCut(idx) {
    const tv = tvChart();
    if (!tv) return;
    const bars = tv.series.bars();
    const firstIdx = bars.firstIndex();
    const lastIdx = bars.lastIndex();
    const clamped = Math.max(firstIdx, Math.min(lastIdx, Math.round(idx)));
    const t = timeAtIndex(tv, clamped);
    if (t == null) return;
    state.replay.active = true;
    state.replay.picking = false;
    state.replay.cutTime = t;
    state.replay.hoverIdx = null;
    refreshReplayBar();
  }

  function stepReplay(delta) {
    const tv = tvChart();
    if (!tv || state.replay.cutTime == null) return false;
    const bars = tv.series.bars();
    const firstIdx = bars.firstIndex();
    const lastIdx = bars.lastIndex();
    const curIdx = timeToBarIndex(tv, state.replay.cutTime);
    if (curIdx == null) return false;
    const next = Math.max(firstIdx, Math.min(lastIdx, curIdx + delta));
    if (next === curIdx && delta > 0 && next >= lastIdx) return false;
    const nextT = timeAtIndex(tv, next);
    if (nextT == null) return false;
    state.replay.cutTime = nextT;
    try {
      const cutX = tv.ts.indexToCoordinate(next);
      if (Number.isFinite(cutX) && (cutX > chartRect.width - 70 || cutX < 40)) {
        const curRight = tv.ts.coordinateToFloatIndex(chartRect.width);
        const curLeft = tv.ts.coordinateToFloatIndex(0);
        const span = Math.max(10, curRight - curLeft);
        if (typeof tv.c.setVisibleRange === "function") {
          const fromIdx = Math.round(next - span * 0.65);
          const toIdx = Math.round(next + span * 0.35);
          const fromT = timeAtIndex(tv, Math.max(firstIdx, fromIdx)) || timeAtIndex(tv, firstIdx);
          const toT = timeAtIndex(tv, Math.min(lastIdx, toIdx)) || timeAtIndex(tv, lastIdx);
          if (fromT && toT && toT > fromT) tv.c.setVisibleRange({ from: fromT, to: toT });
        }
      }
    } catch {}
    refreshReplayBar();
    return next < lastIdx || delta < 0;
  }

  function stopReplay() {
    pauseReplay();
    state.replay.active = false;
    state.replay.picking = false;
    state.replay.cutTime = null;
    state.replay.hoverIdx = null;
    refreshReplayBar();
  }

