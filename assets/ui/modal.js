  const modalBackdrop = document.createElement("div");
  modalBackdrop.className = "tvd-modal-backdrop";
  const modal = document.createElement("div");
  modal.id = "tv-draw-modal";
  modal.className = "tvd-modal";
  modalBackdrop.appendChild(modal);
  document.body.appendChild(modalBackdrop);

  let modalCtx = null;

  function attachModalDrag(hdr) {
    hdr.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (e.target && e.target.closest("button, input, select, textarea")) return;
      e.preventDefault();
      const rect = modal.getBoundingClientRect();
      modal.style.position = "fixed";
      modal.style.margin = "0";
      modal.style.left = `${rect.left}px`;
      modal.style.top = `${rect.top}px`;
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = rect.left;
      const origY = rect.top;

      const onMove = (ev) => {
        const nx = Math.max(8 - rect.width + 60, Math.min(window.innerWidth - 60, origX + ev.clientX - startX));
        const ny = Math.max(0, Math.min(window.innerHeight - 44, origY + ev.clientY - startY));
        modal.style.left = `${nx}px`;
        modal.style.top = `${ny}px`;
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove, true);
        window.removeEventListener("mouseup", onUp, true);
      };
      window.addEventListener("mousemove", onMove, true);
      window.addEventListener("mouseup", onUp, true);
    });
  }

  function openSettingsModal(shape) {
    closePopover();
    modal.style.width = "";
    modal.style.position = "";
    modal.style.left = "";
    modal.style.top = "";
    modal.style.margin = "";
    modalCtx = {
      shape: shape || null,
      backupShape: shape ? JSON.parse(JSON.stringify(shape)) : null,
      backupConfig: JSON.parse(JSON.stringify(state.config)),
      preModalShapesSnap: JSON.stringify(getShapes()),
      tab: shape ? (shape.tool === "text" ? "text" : "style") : "general",
    };
    modalBackdrop.style.display = "flex";
    renderSettingsModal();
  }

  function closeSettingsModal(commit) {
    if (!modalCtx) return;
    if (!commit) {
      if (modalCtx.shape && modalCtx.backupShape) Object.assign(modalCtx.shape, modalCtx.backupShape);
      state.config = modalCtx.backupConfig;
    } else {
      if (modalCtx.shape) {
        rememberToolPreset(modalCtx.shape);
        if (modalCtx.preModalShapesSnap && modalCtx.preModalShapesSnap !== JSON.stringify(getShapes())) {
          pushHistory(modalCtx.preModalShapesSnap);
        }
      }
      saveConfig();
      saveDb();
    }
    modalCtx = null;
    modalBackdrop.style.display = "none";
    refreshStatus();
    refreshPropBar();
  }

  function lineStyleIconSvg(styleId) {
    const dash = styleId === "dash" ? 'stroke-dasharray="5 3"' : styleId === "dot" ? 'stroke-dasharray="1.6 2.6"' : "";
    return `<svg width="26" height="12" viewBox="0 0 26 12" fill="none"><line x1="2" y1="6" x2="24" y2="6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ${dash}/></svg>`;
  }

  function lineWidthIconSvg(w) {
    return `<svg width="22" height="12" viewBox="0 0 22 12" fill="none"><line x1="2" y1="6" x2="20" y2="6" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/></svg>`;
  }

  function addLineWidthPicker(ctrl, curVal, onChange) {
    let val = Number(curVal || 2);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tvd-icon-select";
    btn.style.minWidth = "72px";
    const renderBtn = () => {
      btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:5px;">${lineWidthIconSvg(val)}<span>${val}px</span></span><span style="opacity:0.65;font-size:10px;">▾</span>`;
    };
    renderBtn();
    btn.onclick = (ev) => {
      ev.stopPropagation();
      popover.innerHTML = "";
      for (const w of [1, 2, 3, 4]) {
        const it = document.createElement("div");
        it.className = "tvd-menu-item" + (val === w ? " active" : "");
        it.style.cssText = "display:flex;align-items:center;gap:8px;min-width:96px;";
        it.innerHTML = `${lineWidthIconSvg(w)}<span>${w}px</span>`;
        it.onclick = (e2) => {
          e2.stopPropagation();
          val = w;
          onChange(w);
          renderBtn();
          closePopover();
        };
        popover.appendChild(it);
      }
      positionPopover(btn);
    };
    ctrl.appendChild(btn);
  }

  function addLineStylePicker(ctrl, curVal, onChange) {
    let val = curVal || "solid";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tvd-icon-select";
    btn.style.minWidth = "56px";
    const renderBtn = () => {
      btn.innerHTML = `<span style="display:inline-flex;align-items:center;">${lineStyleIconSvg(val)}</span><span style="opacity:0.65;font-size:10px;">▾</span>`;
    };
    renderBtn();
    btn.onclick = (ev) => {
      ev.stopPropagation();
      popover.innerHTML = "";
      for (const [id, lbl] of [["solid", tr("solid")], ["dash", tr("dashed")], ["dot", tr("dotted")]]) {
        const it = document.createElement("div");
        it.className = "tvd-menu-item" + (val === id ? " active" : "");
        it.style.cssText = "display:flex;align-items:center;gap:8px;min-width:116px;";
        it.innerHTML = `${lineStyleIconSvg(id)}<span>${lbl}</span>`;
        it.onclick = (e2) => {
          e2.stopPropagation();
          val = id;
          onChange(id);
          renderBtn();
          closePopover();
        };
        popover.appendChild(it);
      }
      positionPopover(btn);
    };
    ctrl.appendChild(btn);
  }

  const tooltipEl = document.createElement("div");
  tooltipEl.className = "tvd-tooltip";
  document.body.appendChild(tooltipEl);

  function addHelpIcon(parentEl, helpText) {
    if (!helpText) return;
    const badge = document.createElement("span");
    badge.className = "tvd-help";
    badge.textContent = "?";
    badge.onmouseenter = () => {
      tooltipEl.textContent = helpText;
      tooltipEl.style.display = "block";
      const r = badge.getBoundingClientRect();
      tooltipEl.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 252))}px`;
      tooltipEl.style.top = `${Math.max(8, r.top - tooltipEl.offsetHeight - 6)}px`;
    };
    badge.onmouseleave = () => {
      tooltipEl.style.display = "none";
    };
    parentEl.appendChild(badge);
  }

  function addCustomSelect(ctrl, opts, value, onChange, extraCss) {
    let cur = value;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tvd-icon-select";
    btn.style.cssText = extraCss || "flex:1;min-width:90px;";
    const renderLbl = () => {
      const found = opts.find((o) => String(o.value) === String(cur)) || opts[0];
      btn.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${found ? found.label : ""}</span><span style="opacity:0.65;font-size:10px;flex-shrink:0;">▾</span>`;
    };
    renderLbl();
    btn.onclick = (ev) => {
      ev.stopPropagation();
      popover.innerHTML = "";
      popover.style.minWidth = `${Math.max(120, btn.getBoundingClientRect().width)}px`;
      for (const o of opts) {
        const it = document.createElement("div");
        it.className = "tvd-menu-item" + (String(o.value) === String(cur) ? " active" : "");
        it.textContent = o.label;
        it.onclick = (e2) => {
          e2.stopPropagation();
          cur = o.value;
          onChange(o.value);
          renderLbl();
          closePopover();
        };
        popover.appendChild(it);
      }
      positionPopover(btn);
    };
    ctrl.appendChild(btn);
  }

  function renderGlobalGeneralTab(helpers) {
    const { addSection, addRow, addCheck, addSelect } = helpers;
    addSection(tr("secApp"));
    addRow(tr("language"), (ctrl) => {
      addSelect(
        ctrl,
        [
          { value: "vi", label: "Tiếng Việt" },
          { value: "en", label: "English" },
        ],
        state.config.language || "en",
        (v) => {
          state.config.language = v;
          saveConfig();
          refreshStatus();
          renderGlobalSettingsModal();
        }
      );
    });
    addRow(tr("defaultMode"), (ctrl) => {
      addSelect(
        ctrl,
        [
          { value: "overlay", label: tr("modeOverlay") },
          { value: "tv", label: tr("modeTv") },
        ],
        state.config.defaultMode || "overlay",
        (v) => {
          state.config.defaultMode = v;
          state.nativeTvMode = v === "tv";
          saveConfig();
          refreshStatus();
        }
      );
    }, tr("helpDefaultMode"));
    addCheck(tr("autoStart"), state.config.autoStartExpanded !== false, (v) => {
      state.config.autoStartExpanded = v;
      saveConfig();
    }, tr("helpAutoStart"));
    addSection(tr("secBehavior"));
    addCheck(tr("stayMode"), !!state.config.stayInDrawingMode, (v) => {
      state.config.stayInDrawingMode = v;
      saveConfig();
    }, tr("helpStayMode"));
    addCheck(tr("priceLabels"), state.config.showPriceLabels !== false, (v) => {
      state.config.showPriceLabels = v;
      saveConfig();
    }, tr("helpPriceLabels"));
    addCheck(tr("blockTvAds"), state.config.blockTvAds !== false, (v) => {
      state.config.blockTvAds = v;
      saveConfig();
      if (typeof applyTvAdBlocker === "function") applyTvAdBlocker();
    }, tr("helpBlockTvAds"));
  }

  function renderGlobalDefaultsTab(helpers) {
    const { addSection, addRow, addCheck, addSelect } = helpers;
    addSection(tr("secStrokeFill"));
    addRow(tr("lineLabel"), (ctrl) => {
      let curCol = state.config.color || "#2962ff";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tvd-swatch-btn";
      const box = document.createElement("span");
      box.className = "tvd-swatch";
      box.style.cssText = `width:100%;height:100%;background:${curCol};border-radius:4px;`;
      btn.appendChild(box);
      btn.onclick = (ev) => {
        ev.stopPropagation();
        showColorPopover(btn, curCol, state.config.lineOpacity, (c, op) => {
          curCol = c;
          box.style.background = c;
          state.config.color = c;
          if (op !== undefined) state.config.lineOpacity = op;
          saveConfig();
        });
      };
      ctrl.appendChild(btn);

      addLineWidthPicker(ctrl, state.config.lineWidth || 2, (w) => {
        state.config.lineWidth = w;
        saveConfig();
      });
      addLineStylePicker(ctrl, state.config.lineStyle || "solid", (st) => {
        state.config.lineStyle = st;
        saveConfig();
      });
    });

    addRow(tr("backgroundLabel"), (ctrl) => {
      let curCol = state.config.fillColor || "#2962ff";
      let curOp = state.config.fillOpacity ?? 0.2;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tvd-swatch-btn";
      const box = document.createElement("span");
      box.className = "tvd-swatch";
      box.style.cssText = `width:100%;height:100%;background:${curCol};opacity:${curOp};border-radius:4px;`;
      btn.appendChild(box);
      btn.onclick = (ev) => {
        ev.stopPropagation();
        showColorPopover(btn, curCol, curOp, (c, op) => {
          curCol = c;
          if (op !== undefined) curOp = op;
          box.style.background = c;
          box.style.opacity = String(curOp);
          state.config.fillColor = c;
          state.config.fillOpacity = curOp;
          saveConfig();
        });
      };
      ctrl.appendChild(btn);
    });

    addRow(tr("textLabel"), (ctrl) => {
      let curCol = state.config.textColor || "#d1d4dc";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tvd-swatch-btn";
      const box = document.createElement("span");
      box.className = "tvd-swatch";
      box.style.cssText = `width:100%;height:100%;background:${curCol};border-radius:4px;`;
      btn.appendChild(box);
      btn.onclick = (ev) => {
        ev.stopPropagation();
        showColorPopover(btn, curCol, undefined, (c) => {
          curCol = c;
          box.style.background = c;
          state.config.textColor = c;
          saveConfig();
        });
      };
      ctrl.appendChild(btn);

      addSelect(
        ctrl,
        [10, 11, 12, 14, 16, 18, 20, 24, 28, 32].map((sz) => ({ value: sz, label: `${sz}px` })),
        state.config.fontSize || 14,
        (v) => {
          state.config.fontSize = Number(v);
          saveConfig();
        }
      );
    });

    addRow(tr("rrRatioLabel"), (ctrl) => {
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "0.1";
      inp.min = "0.1";
      inp.className = "tvd-input";
      inp.style.width = "84px";
      inp.value = String(state.config.rrRatio ?? 2);
      inp.onchange = () => {
        const val = parseFloat(inp.value);
        if (val > 0) {
          state.config.rrRatio = val;
          saveConfig();
        }
      };
      ctrl.appendChild(inp);
    });

    addCheck(tr("middleLineLabel"), state.config.showMidline !== false, (v) => {
      state.config.showMidline = v;
      saveConfig();
    });
  }

  function renderGlobalShortcutsTab(helpers) {
    const { content, addSection, addRow } = helpers;
    addSection(tr("secGeneralShortcuts"));
    const hint = document.createElement("div");
    hint.style.cssText = "font-size:12px;color:#868993;margin-bottom:8px;";
    hint.textContent = tr("shortcutHint");
    content.appendChild(hint);

    const generalLabels = {
      toggleMode: tr("scToggleMode"),
      undo: tr("scUndo"),
      redo: tr("scRedo"),
      duplicate: tr("scDuplicate"),
      deleteSelected: tr("scDeleteSelected"),
      cancelDraw: tr("scCancelDraw"),
      toggleStay: tr("scToggleStay"),
      toggleMagnet: tr("scToggleMagnet"),
      toggleLockAll: tr("scToggleLockAll"),
      toggleHideAll: tr("scToggleHideAll"),
      openSettings: tr("scOpenSettings"),
    };

    const addShortcutRow = (id, label, removable) => {
      addRow(label, (ctrl) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isRec = modalCtx.recordingKey === id;
        btn.className = "tvd-kbd" + (isRec ? " recording" : "");
        btn.textContent = isRec ? tr("pressKeys") : (state.config.shortcuts[id] || "—");
        btn.onclick = () => {
          modalCtx.recordingKey = id;
          renderGlobalSettingsModal();
        };
        if (isRec) {
          const onKey = (ev) => {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            if (ev.key === "Escape") {
              modalCtx.recordingKey = null;
              window.removeEventListener("keydown", onKey, true);
              renderGlobalSettingsModal();
              return;
            }
            if (ev.key === "Backspace" || ev.key === "Delete") {
              state.config.shortcuts[id] = "";
              modalCtx.recordingKey = null;
              window.removeEventListener("keydown", onKey, true);
              saveConfig();
              renderGlobalSettingsModal();
              return;
            }
            const combo = formatShortcutCombo(ev);
            if (!combo) return;
            state.config.shortcuts[id] = combo;
            modalCtx.recordingKey = null;
            window.removeEventListener("keydown", onKey, true);
            saveConfig();
            renderGlobalSettingsModal();
          };
          window.addEventListener("keydown", onKey, true);
          setTimeout(() => btn.focus(), 0);
        }
        ctrl.appendChild(btn);
        if (removable) {
          const rmBtn = document.createElement("button");
          rmBtn.type = "button";
          rmBtn.className = "tvd-tpl-icon-btn";
          rmBtn.title = tr("remove");
          rmBtn.textContent = "✕";
          rmBtn.onclick = () => {
            delete state.config.shortcuts[id];
            if (modalCtx.recordingKey === id) modalCtx.recordingKey = null;
            saveConfig();
            renderGlobalSettingsModal();
          };
          ctrl.appendChild(rmBtn);
        }
      });
    };

    for (const id of GENERAL_SHORTCUT_IDS) {
      addShortcutRow(id, generalLabels[id] || id, false);
    }

    const shapeHdr = document.createElement("div");
    shapeHdr.style.cssText = "display:flex;align-items:center;justify-content:space-between;margin:14px 0 6px;";
    const shapeSec = document.createElement("div");
    shapeSec.style.cssText = "font-size:11px;font-weight:700;color:#868993;text-transform:uppercase;letter-spacing:0.6px;";
    shapeSec.textContent = tr("secShapeShortcuts");
    const addShapeBtn = document.createElement("button");
    addShapeBtn.type = "button";
    addShapeBtn.className = "tvd-btn-sec";
    addShapeBtn.style.cssText = "padding:2px 8px;font-size:13px;line-height:1.2;display:inline-flex;align-items:center;gap:4px;";
    addShapeBtn.innerHTML = `<span style="font-size:15px;font-weight:700;">+</span><span>${tr("addBtn")}</span>`;
    addShapeBtn.onclick = (ev) => {
      ev.stopPropagation();
      popover.innerHTML = "";
      popover.style.maxHeight = "260px";
      popover.style.overflowY = "auto";
      const available = Object.keys(TOOL_NAMES).filter(
        (tid) => tid !== "cursor" && state.config.shortcuts[tid] === undefined
      );
      if (!available.length) {
        const empty = document.createElement("div");
        empty.className = "tvd-menu-item";
        empty.style.color = "#868993";
        empty.textContent = tr("allShapesAdded");
        popover.appendChild(empty);
      } else {
        let shownGroup = 0;
        for (const grp of TOOL_GROUPS) {
          const grpTools = grp.tools.filter((tid) => available.includes(tid));
          if (!grpTools.length) continue;
          const hdr = document.createElement("div");
          hdr.style.cssText = `font-size:10px;font-weight:700;color:#787b86;letter-spacing:0.6px;padding:${shownGroup ? "8px" : "2px"} 8px 4px;${shownGroup ? "margin-top:4px;border-top:1px solid rgba(255,255,255,0.07);" : ""}`;
          hdr.textContent = tr(grp.key);
          popover.appendChild(hdr);
          shownGroup++;
          for (const tid of grpTools) {
            const it = document.createElement("div");
            it.className = "tvd-menu-item";
            it.innerHTML = `<span style="display:inline-flex;align-items:center;opacity:0.9;">${getToolIconSvg(tid)}</span><span>${trTool(tid)}</span>`;
            it.onclick = (e2) => {
              e2.stopPropagation();
              state.config.shortcuts[tid] = "";
              modalCtx.recordingKey = tid;
              saveConfig();
              closePopover();
              renderGlobalSettingsModal();
            };
            popover.appendChild(it);
          }
        }
      }
      positionPopover(addShapeBtn);
    };
    shapeHdr.appendChild(shapeSec);
    shapeHdr.appendChild(addShapeBtn);
    content.appendChild(shapeHdr);

    const addedShapeIds = Object.keys(state.config.shortcuts).filter(
      (id) => !GENERAL_SHORTCUT_IDS.includes(id) && TOOL_NAMES[id]
    );
    if (!addedShapeIds.length) {
      const emptyHint = document.createElement("div");
      emptyHint.style.cssText = "font-size:12px;color:#6b707d;padding:4px 0;";
      emptyHint.textContent = tr("noShapeShortcuts");
      content.appendChild(emptyHint);
    } else {
      for (const id of addedShapeIds) {
        addShortcutRow(id, trTool(id), true);
      }
    }

    const resetRow = document.createElement("div");
    resetRow.style.cssText = "margin-top:12px;";
    const resetScBtn = document.createElement("button");
    resetScBtn.type = "button";
    resetScBtn.className = "tvd-btn-sec";
    resetScBtn.textContent = tr("resetShortcuts");
    resetScBtn.onclick = () => {
      state.config.shortcuts = { ...DEFAULT_SHORTCUTS };
      modalCtx.recordingKey = null;
      saveConfig();
      renderGlobalSettingsModal();
    };
    resetRow.appendChild(resetScBtn);
    content.appendChild(resetRow);
  }

  function renderGlobalDataTab(helpers) {
    const { addSection, addRow } = helpers;
    const mkActionBtn = (label, cls, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls || "tvd-btn-sec";
      b.textContent = label;
      b.onclick = onClick;
      return b;
    };

    addSection(tr("secTvSync"));
    addRow(tr("importCopyBtn"), (ctrl) => {
      const b = mkActionBtn(tr("importCopyBtn"), "tvd-btn-sec", () => {
        if (typeof importFromTradingView === "function") {
          const res = importFromTradingView(false);
          b.textContent = `${tr("importCopyBtn")} (${res.imported})`;
        }
        refreshStatus();
      });
      b.style.flex = "1";
      ctrl.appendChild(b);
    }, tr("helpImportCopy"));

    addRow(tr("importFreeBtn"), (ctrl) => {
      const b = mkActionBtn(tr("importFreeBtn"), "tvd-btn-sec", () => {
        if (typeof importFromTradingView === "function") {
          const res = importFromTradingView(true);
          b.textContent = `${tr("importFreeBtn")} (${res.imported})`;
        }
        refreshStatus();
      });
      b.style.flex = "1";
      ctrl.appendChild(b);
    }, tr("helpImportFree"));

    addRow(tr("syncPresets"), (ctrl) => {
      const b = mkActionBtn(tr("syncPresets"), "tvd-btn-sec", () => {
        if (typeof syncTvPresets === "function") {
          const n = syncTvPresets();
          b.textContent = `${tr("syncPresets")} (${n})`;
        }
        refreshStatus();
      });
      b.style.flex = "1";
      ctrl.appendChild(b);
    }, tr("helpSyncPresets"));

    if (typeof migrateLegacyShapes === "function") {
      addRow(tr("migrateLegacy"), (ctrl) => {
        const b = mkActionBtn(tr("migrateBtn"), "tvd-btn-sec", () => {
          migrateLegacyShapes();
          refreshStatus();
        });
        b.style.flex = "1";
        ctrl.appendChild(b);
      }, tr("helpMigrate"));
    }

    addSection(tr("qrShareBtn"));
    addRow(tr("qrShareBtn"), (ctrl) => {
      const qrBtn = mkActionBtn(tr("qrShareBtn"), "tvd-btn-pri", () => {
        closeSettingsModal(true);
        openQrShareModal();
      });
      qrBtn.style.flex = "1";
      ctrl.appendChild(qrBtn);
    }, tr("qrHelp"));

    addSection(tr("secBackup"));
    addRow(tr("secBackup"), (ctrl) => {
      const expBtn = mkActionBtn(tr("exportJson"), "tvd-btn-sec", () => {
        const payload = JSON.stringify({ config: state.config, db: state.db }, null, 2);
        const blob = new Blob([payload], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "nolinelimit-backup.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      expBtn.style.flex = "1";
      const impBtn = mkActionBtn(tr("importJson"), "tvd-btn-sec", () => {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = "application/json,.json";
        inp.onchange = () => {
          const f = inp.files && inp.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(String(reader.result || "{}"));
              if (parsed.config) {
                Object.assign(state.config, DEFAULT_CONFIG, parsed.config);
                state.config.shortcuts = Object.assign({}, DEFAULT_SHORTCUTS, parsed.config.shortcuts || {});
                saveConfig();
              }
              if (parsed.db && typeof parsed.db === "object") {
                pushHistory();
                state.db = parsed.db;
                saveDb();
              }
              refreshStatus();
              renderGlobalSettingsModal();
            } catch (_) {}
          };
          reader.readAsText(f);
        };
        inp.click();
      });
      impBtn.style.flex = "1";
      ctrl.appendChild(expBtn);
      ctrl.appendChild(impBtn);
    }, tr("helpJsonBackup"));

    addRow(tr("clearTicker"), (ctrl) => {
      const clrBtn = mkActionBtn(`${tr("delete")} (${state.ticker})`, "tvd-btn-sec", () => {
        const arr = getShapes();
        if (!arr.length) return;
        pushHistory();
        arr.length = 0;
        state.selectedIds.clear();
        saveDb();
        refreshStatus();
      });
      clrBtn.style.cssText = "flex:1;color:#f23645;border-color:rgba(242,54,69,0.35);";
      ctrl.appendChild(clrBtn);
    });
  }

  function renderGlobalSettingsModal() {
    if (!modalCtx) return;
    modal.className = "tvd-modal tvd-modal-wide";
    modal.innerHTML = "";
    if (!state.config.shortcuts) state.config.shortcuts = { ...DEFAULT_SHORTCUTS };

    const L = (en, vi) => (state.config.language === "vi" ? vi : en);

    const hdr = document.createElement("div");
    hdr.className = "tvd-modal-header";
    const ttlWrap = document.createElement("div");
    ttlWrap.className = "tvd-modal-title-wrap";
    const logoSpan = document.createElement("span");
    logoSpan.style.cssText = "display:inline-flex;align-items:center;flex-shrink:0;";
    logoSpan.innerHTML = ICONS.logo;
    const ttl = document.createElement("div");
    ttl.className = "tvd-modal-title";
    ttl.textContent = tr("settingsTitle");
    ttlWrap.appendChild(logoSpan);
    ttlWrap.appendChild(ttl);
    const xBtn = document.createElement("button");
    xBtn.className = "tvd-btn";
    xBtn.innerHTML = ICONS.close;
    xBtn.onclick = () => closeSettingsModal(false);
    hdr.appendChild(ttlWrap);
    hdr.appendChild(xBtn);
    attachModalDrag(hdr);
    modal.appendChild(hdr);

    const split = document.createElement("div");
    split.className = "tvd-split";

    const sidebar = document.createElement("div");
    sidebar.className = "tvd-sidebar";
    const navIcons = {
      general: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
      defaults: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`,
      shortcuts: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>`,
      data: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
    };
    const navItems = [
      { id: "general", label: tr("general") },
      { id: "defaults", label: tr("defaults") },
      ...(window.__TV_DRAW_MOBILE__ ? [] : [{ id: "shortcuts", label: tr("shortcuts") }]),
      { id: "data", label: tr("dataSync") },
    ];
    if (window.__TV_DRAW_MOBILE__ && modalCtx.tab === "shortcuts") {
      modalCtx.tab = "general";
    }
    for (const ni of navItems) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tvd-nav-item" + (modalCtx.tab === ni.id ? " active" : "");
      btn.innerHTML = `<span style="display:inline-flex;align-items:center;opacity:0.85;">${navIcons[ni.id] || ""}</span><span>${ni.label}</span>`;
      btn.onclick = () => {
        modalCtx.tab = ni.id;
        modalCtx.recordingKey = null;
        renderGlobalSettingsModal();
      };
      sidebar.appendChild(btn);
    }
    split.appendChild(sidebar);

    const content = document.createElement("div");
    content.className = "tvd-content";

    const addRow = (labelText, buildCtrl, helpText) => {
      const row = document.createElement("div");
      row.className = "tvd-row";
      const lbl = document.createElement("div");
      lbl.className = "tvd-row-label";
      const txt = document.createElement("span");
      txt.textContent = labelText;
      lbl.appendChild(txt);
      addHelpIcon(lbl, helpText);
      const ctrl = document.createElement("div");
      ctrl.className = "tvd-row-ctrl";
      buildCtrl(ctrl);
      row.appendChild(lbl);
      row.appendChild(ctrl);
      content.appendChild(row);
    };

    const addSection = (titleText) => {
      const sec = document.createElement("div");
      sec.style.cssText = "font-size:11px;font-weight:700;color:#868993;text-transform:uppercase;letter-spacing:0.6px;margin:10px 0 6px;";
      sec.textContent = titleText;
      content.appendChild(sec);
    };

    const addCheck = (labelText, checked, onChange, helpText) => {
      const wrap = document.createElement("label");
      wrap.style.cssText = "display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;color:#d1d4dc;padding:5px 0;";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = !!checked;
      cb.onchange = () => onChange(cb.checked);
      const sp = document.createElement("span");
      sp.textContent = labelText;
      wrap.appendChild(cb);
      wrap.appendChild(sp);
      addHelpIcon(wrap, helpText);
      content.appendChild(wrap);
    };

    const addSelect = (ctrl, opts, value, onChange) => {
      addCustomSelect(ctrl, opts, value, onChange, "flex:1;min-width:120px;");
    };

    const tabHelpers = { content, addSection, addRow, addCheck, addSelect };
    if (modalCtx.tab === "general") renderGlobalGeneralTab(tabHelpers);
    else if (modalCtx.tab === "defaults") renderGlobalDefaultsTab(tabHelpers);
    else if (modalCtx.tab === "shortcuts") renderGlobalShortcutsTab(tabHelpers);
    else if (modalCtx.tab === "data") renderGlobalDataTab(tabHelpers);

    split.appendChild(content);
    modal.appendChild(split);

    const ftr = document.createElement("div");
    ftr.className = "tvd-modal-footer";
    const leftGrp = document.createElement("div");
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "tvd-btn-sec";
    resetBtn.textContent = tr("resetDefaults");
    resetBtn.onclick = () => {
      Object.assign(state.config, JSON.parse(JSON.stringify(DEFAULT_CONFIG)));
      state.config.shortcuts = { ...DEFAULT_SHORTCUTS };
      saveConfig();
      refreshStatus();
      renderGlobalSettingsModal();
    };
    leftGrp.appendChild(resetBtn);

    const rightGrp = document.createElement("div");
    rightGrp.style.cssText = "display:flex;gap:8px;";
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "tvd-btn-sec";
    cancelBtn.textContent = tr("cancel");
    cancelBtn.onclick = () => closeSettingsModal(false);
    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "tvd-btn-pri";
    okBtn.textContent = tr("ok");
    okBtn.onclick = () => closeSettingsModal(true);
    rightGrp.appendChild(cancelBtn);
    rightGrp.appendChild(okBtn);
    ftr.appendChild(leftGrp);
    ftr.appendChild(rightGrp);
    modal.appendChild(ftr);
  }

  function renderSettingsModal() {
    if (!modalCtx) return;
    const s = modalCtx.shape;
    if (!s) {
      renderGlobalSettingsModal();
      return;
    }
    modal.className = "tvd-modal";
    const target = s;
    const title = trTool(s.tool);

    modal.innerHTML = "";

    const hdr = document.createElement("div");
    hdr.className = "tvd-modal-header";
    const titleWrap = document.createElement("div");
    titleWrap.className = "tvd-modal-title-wrap";
    const ttl = document.createElement("div");
    ttl.className = "tvd-modal-title";
    ttl.textContent = s.name || title;

    const renBtn = document.createElement("button");
    renBtn.type = "button";
    renBtn.className = "tvd-rename-btn";
    renBtn.title = tr("rename");
    renBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;

    const startRename = () => {
      titleWrap.innerHTML = "";
      const inp = document.createElement("input");
      inp.type = "text";
      inp.className = "tvd-title-input";
      inp.value = s.name || "";
      inp.placeholder = title;
      let done = false;
      const finish = (commitName) => {
        if (done) return;
        done = true;
        if (commitName) {
          const val = inp.value.trim();
          if (val) s.name = val;
          else delete s.name;
        }
        titleWrap.innerHTML = "";
        ttl.textContent = s.name || title;
        titleWrap.appendChild(ttl);
        titleWrap.appendChild(renBtn);
      };
      inp.onkeydown = (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter") finish(true);
        else if (ev.key === "Escape") finish(false);
      };
      inp.onblur = () => finish(true);
      titleWrap.appendChild(inp);
      setTimeout(() => { inp.focus(); inp.select(); }, 0);
    };

    renBtn.onclick = (ev) => {
      ev.stopPropagation();
      startRename();
    };
    ttl.ondblclick = (ev) => {
      ev.stopPropagation();
      startRename();
    };

    titleWrap.appendChild(ttl);
    titleWrap.appendChild(renBtn);
    const xBtn = document.createElement("button");
    xBtn.className = "tvd-btn";
    xBtn.innerHTML = ICONS.close;
    xBtn.onclick = () => closeSettingsModal(false);
    hdr.appendChild(titleWrap);
    hdr.appendChild(xBtn);
    attachModalDrag(hdr);
    modal.appendChild(hdr);

    const tabs = document.createElement("div");
    tabs.className = "tvd-tabs";
    const hasInputs = s && typeof SHAPE_INPUT_PANELS !== "undefined" && SHAPE_INPUT_PANELS[s.tool];
    const tabDefs = [];
    if (hasInputs) tabDefs.push({ id: "inputs", label: tr("tabInputs") });
    if (!s || s.tool !== "text") tabDefs.push({ id: "style", label: tr("tabStyle") });
    if (s && ["trend", "infoline", "box", "circle", "ellipse", "triangle", "channel", "flatchannel", "disjointchannel", "hline", "hray", "vline", "text", "textnote", "pricenote", "note", "callout", "comment", "signpost"].includes(s.tool)) {
      tabDefs.push({ id: "text", label: tr("tabText") });
    }
    if (s && Array.isArray(s.pts) && s.pts.length) tabDefs.push({ id: "coords", label: tr("tabCoords") });
    tabDefs.push({ id: "vis", label: tr("tabVis") });

    for (const td of tabDefs) {
      const tb = document.createElement("button");
      tb.className = "tvd-tab" + (modalCtx.tab === td.id ? " active" : "");
      tb.textContent = td.label;
      tb.onclick = () => {
        modalCtx.tab = td.id;
        renderSettingsModal();
      };
      tabs.appendChild(tb);
    }
    modal.appendChild(tabs);

    const body = document.createElement("div");
    body.className = "tvd-modal-body";

    const addRow = (labelText, buildCtrl, helpText) => {
      const row = document.createElement("div");
      row.className = "tvd-row";
      const lbl = document.createElement("div");
      lbl.className = "tvd-row-label";
      const txt = document.createElement("span");
      txt.textContent = labelText;
      lbl.appendChild(txt);
      addHelpIcon(lbl, helpText);
      const ctrl = document.createElement("div");
      ctrl.className = "tvd-row-ctrl";
      buildCtrl(ctrl);
      row.appendChild(lbl);
      row.appendChild(ctrl);
      body.appendChild(row);
    };

    const addColorInput = (ctrl, colorVal, opVal, onUpdate) => {
      let curCol = colorVal || "#2962ff";
      let curOp = opVal;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tvd-swatch-btn";
      const box = document.createElement("span");
      box.className = "tvd-swatch";
      box.style.cssText = `width:100%;height:100%;background:${curCol};opacity:${curOp ?? 1};border-radius:4px;`;
      btn.appendChild(box);
      btn.onclick = (ev) => {
        ev.stopPropagation();
        showColorPopover(btn, curCol, curOp ?? 1, (c, op) => {
          curCol = c;
          curOp = op;
          box.style.background = c;
          if (op !== undefined) box.style.opacity = String(op);
          onUpdate(c, op);
        });
      };
      ctrl.appendChild(btn);
    };

    const addCheckRow = (labelText, checked, onChange, helpText) => {
      addRow(labelText, (ctrl) => {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "tvd-checkbox";
        cb.checked = !!checked;
        cb.onchange = () => onChange(cb.checked);
        ctrl.appendChild(cb);
      }, helpText);
    };

    const addBorderOrLineRow = (isBorder) => {
      addRow(isBorder ? tr("borderLabel") : tr("lineLabel"), (ctrl) => {
        if (isBorder) {
          const bCb = document.createElement("input");
          bCb.type = "checkbox";
          bCb.className = "tvd-checkbox";
          bCb.checked = target.showBorder !== false;
          bCb.onchange = () => { target.showBorder = bCb.checked; };
          ctrl.appendChild(bCb);
        }
        addColorInput(ctrl, target.color || state.config.color, target.lineOpacity ?? 1, (c, op) => {
          target.color = c;
          target.lineOpacity = op;
        });
        addLineWidthPicker(ctrl, target.lineWidth || 2, (w) => { target.lineWidth = w; });
        addLineStylePicker(ctrl, target.lineStyle || "solid", (st) => { target.lineStyle = st; });
      });
    };

    const addExtendRow = () => {
      addRow(tr("extendLabel"), (ctrl) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tvd-icon-select";
        btn.style.flex = "1";
        const updateExtLabel = () => {
          const l = !!target.extendLeft, r = !!target.extendRight;
          btn.innerHTML = `<span>${l && r ? tr("extendBoth") : l ? tr("extendLeft") : r ? tr("extendRight") : tr("dontExtend")}</span><span style="opacity:0.65;font-size:10px;">▾</span>`;
        };
        updateExtLabel();
        btn.onclick = (ev) => {
          ev.stopPropagation();
          popover.innerHTML = "";
          for (const [k, lbl] of [["extendLeft", tr("extendLeftLine")], ["extendRight", tr("extendRightLine")]]) {
            const row = document.createElement("label");
            row.className = "tvd-menu-item";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "tvd-checkbox";
            cb.checked = !!target[k];
            cb.onchange = () => {
              target[k] = cb.checked;
              updateExtLabel();
            };
            row.appendChild(cb);
            row.appendChild(document.createTextNode(lbl));
            popover.appendChild(row);
          }
          positionPopover(btn);
        };
        ctrl.appendChild(btn);
      });
    };

    const addBackgroundRow = () => {
      addRow(tr("backgroundLabel"), (ctrl) => {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "tvd-checkbox";
        cb.checked = target.showFill !== false && (target.fillOpacity ?? state.config.fillOpacity) > 0;
        cb.onchange = () => {
          target.showFill = cb.checked;
          if (cb.checked && !(target.fillOpacity > 0)) target.fillOpacity = 0.2;
        };
        ctrl.appendChild(cb);
        addColorInput(ctrl, target.fillColor || target.color || state.config.fillColor, target.fillOpacity ?? state.config.fillOpacity, (c, op) => {
          target.fillColor = c;
          target.fillOpacity = op;
          if (op > 0) target.showFill = true;
        });
      });
    };

    const fieldCtx = {
      body,
      addRow,
      addColorInput,
      addCheckRow,
      addBorderOrLineRow,
      addExtendRow,
      addBackgroundRow,
      addCustomSelect,
    };

    if (modalCtx.tab === "inputs" && s && typeof SHAPE_INPUT_PANELS !== "undefined" && SHAPE_INPUT_PANELS[s.tool]) {
      SHAPE_INPUT_PANELS[s.tool](fieldCtx, s, target);
    } else if (modalCtx.tab === "style") {
      const panelRenderer = SHAPE_STYLE_PANELS[s.tool];
      if (panelRenderer) panelRenderer(fieldCtx, s, target);
      else addBorderOrLineRow(false);
    } else if (modalCtx.tab === "text" && s) {
      addRow(tr("fontAndStyle"), (ctrl) => {
        addColorInput(ctrl, s.textColor || "#d1d4dc", undefined, (c) => { s.textColor = c; });
        addCustomSelect(
          ctrl,
          [10, 12, 14, 16, 18, 20, 24].map((sz) => ({ value: sz, label: String(sz) })),
          s.fontSize || 14,
          (v) => { s.fontSize = Number(v); },
          "min-width:68px;"
        );

        const bBtn = document.createElement("button");
        bBtn.className = "tvd-btn-sec";
        bBtn.style.cssText = `height:30px;padding:0 11px;font-weight:700;${s.boldText ? "background:#434651;border-color:#5b5f6d;" : ""}`;
        bBtn.textContent = "B";
        bBtn.onclick = () => {
          s.boldText = !s.boldText;
          renderSettingsModal();
        };
        ctrl.appendChild(bBtn);

        const iBtn = document.createElement("button");
        iBtn.className = "tvd-btn-sec";
        iBtn.style.cssText = `height:30px;padding:0 12px;font-style:italic;${s.italicText ? "background:#434651;border-color:#5b5f6d;" : ""}`;
        iBtn.textContent = "I";
        iBtn.onclick = () => {
          s.italicText = !s.italicText;
          renderSettingsModal();
        };
        ctrl.appendChild(iBtn);
      });
      const ta = document.createElement("textarea");
      ta.className = "tvd-input";
      ta.placeholder = tr("addTextPlaceholder");
      ta.rows = 4;
      ta.style.cssText = "width:100%;height:auto;min-height:88px;padding:10px 12px;line-height:1.45;resize:vertical;border-radius:8px;border-color:#2962ff;";
      ta.value = s.text || "";
      ta.oninput = () => { s.text = ta.value; };
      body.appendChild(ta);
      if (s.tool !== "text") {
        addRow(tr("textAlignment"), (ctrl) => {
          addCustomSelect(
            ctrl,
            [["top", tr("alignTop")], ["middle", tr("alignMiddle")], ["bottom", tr("alignBottom")]].map(([v, l]) => ({ value: v, label: l })),
            s.textVAlign || (s.tool === "box" ? "middle" : "top"),
            (v) => { s.textVAlign = v; },
            "flex:1;min-width:86px;"
          );
          addCustomSelect(
            ctrl,
            [["left", tr("alignLeft")], ["center", tr("alignCenter")], ["right", tr("alignRight")]].map(([v, l]) => ({ value: v, label: l })),
            s.textAlign || "center",
            (v) => { s.textAlign = v; },
            "flex:1;min-width:86px;"
          );
        });
      }
    } else if (modalCtx.tab === "coords" && s) {
      const tv = tvChart();
      s.pts.forEach((pt, idx) => {
        addRow(`#${idx + 1} (${tr("coordPriceBar")})`, (ctrl) => {
          const priceInp = document.createElement("input");
          priceInp.type = "number";
          priceInp.step = "any";
          priceInp.className = "tvd-input";
          priceInp.style.flex = "1";
          priceInp.title = tr("coordPoint");
          priceInp.value = pt.price !== null && pt.price !== undefined ? pt.price.toFixed(2) : "";
          priceInp.oninput = () => {
            const v = parseFloat(priceInp.value);
            if (Number.isFinite(v)) pt.price = v;
          };
          ctrl.appendChild(priceInp);

          const barInp = document.createElement("input");
          barInp.type = "number";
          barInp.step = "1";
          barInp.className = "tvd-input";
          barInp.style.width = "92px";
          barInp.title = tr("coordBar");
          const barIdx = tv && pt.time != null ? timeToBarIndex(tv, pt.time) : null;
          barInp.value = barIdx !== null && barIdx !== undefined ? String(barIdx) : "";
          barInp.oninput = () => {
            const v = parseInt(barInp.value, 10);
            const curTv = tvChart();
            if (Number.isFinite(v) && curTv) {
              const t = barIndexToTime(curTv, v);
              if (t !== null) pt.time = t;
            }
          };
          ctrl.appendChild(barInp);
        });
      });
    } else {
      addCheckRow(tr("visShowOnChart"), !s.hidden, (v) => { s.hidden = !v; });
      addCheckRow(tr("visLockShape"), !!s.locked, (v) => { s.locked = v; });
      addCheckRow(tr("visAllTimeframes"), s.visAllTimeframes !== false, (v) => { s.visAllTimeframes = v; });
    }

    modal.appendChild(body);

    const ftr = document.createElement("div");
    ftr.className = "tvd-modal-footer";
    const leftGrp = document.createElement("div");
    const tplBtn = document.createElement("button");
    tplBtn.type = "button";
    tplBtn.className = "tvd-btn-sec";
    tplBtn.style.cssText = "display:inline-flex;align-items:center;gap:6px;";
    tplBtn.innerHTML = `<span>${tr("templateBtn")}</span><span>▾</span>`;
    tplBtn.onclick = (ev) => {
      ev.stopPropagation();
      openTemplateMenu(tplBtn, [s], () => renderSettingsModal());
    };
    leftGrp.appendChild(tplBtn);

    const rightGrp = document.createElement("div");
    rightGrp.style.cssText = "display:flex;gap:8px;";
    const cancelBtn = document.createElement("button");
    cancelBtn.className = "tvd-btn-sec";
    cancelBtn.textContent = tr("cancel");
    cancelBtn.onclick = () => closeSettingsModal(false);

    const okBtn = document.createElement("button");
    okBtn.className = "tvd-btn-pri";
    okBtn.textContent = tr("ok");
    okBtn.onclick = () => closeSettingsModal(true);

    rightGrp.appendChild(cancelBtn);
    rightGrp.appendChild(okBtn);
    ftr.appendChild(leftGrp);
    ftr.appendChild(rightGrp);
    modal.appendChild(ftr);
  }

  let qrModalOpen = false;
  let qrDesiredMode = "live";
  let qrDesiredScope = "all";
  let qrActiveTab = "share";

  function closeQrShareModal() {
    qrModalOpen = false;
    onSyncStateChange = null;
    modal.style.width = "";
    modalBackdrop.style.display = "none";
    if (typeof refreshStatus === "function") refreshStatus();
  }

  function openQrShareModal() {
    closePopover();
    modalCtx = null;
    qrModalOpen = true;
    qrActiveTab = "share";
    qrDesiredMode = syncState.active ? syncState.mode : "live";
    qrDesiredScope = syncState.active ? (syncState.shareScope || "all") : "all";
    modal.style.position = "";
    modal.style.left = "";
    modal.style.top = "";
    modal.style.margin = "";
    modalBackdrop.style.display = "flex";
    onSyncStateChange = () => {
      if (qrModalOpen) renderQrShareModal();
      if (typeof refreshStatus === "function") refreshStatus();
    };
    renderQrShareModal();
    if (!syncState.active) {
      createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
    }
  }

  function renderQrShareModal() {
    if (!qrModalOpen) return;
    modal.className = "tvd-modal";
    modal.style.width = "min(410px, calc(100vw - 24px))";
    modal.innerHTML = "";

    const hdr = document.createElement("div");
    hdr.className = "tvd-modal-header";
    hdr.style.cssText = "padding:14px 18px;align-items:flex-start;gap:12px;border-bottom:1px solid var(--tvd-sep);";

    const leftHdr = document.createElement("div");
    leftHdr.style.cssText = "display:flex;align-items:center;gap:11px;min-width:0;flex:1;";

    const iconBadge = document.createElement("div");
    iconBadge.style.cssText = "width:36px;height:36px;border-radius:10px;background:rgba(91,108,246,0.16);border:1px solid rgba(91,108,246,0.28);display:flex;align-items:center;justify-content:center;flex-shrink:0;color:#7b8cff;";
    iconBadge.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;

    const titleCol = document.createElement("div");
    titleCol.style.cssText = "display:flex;flex-direction:column;gap:2px;min-width:0;";
    const titleRow = document.createElement("div");
    titleRow.style.cssText = "display:flex;align-items:center;gap:7px;flex-wrap:wrap;";
    const title = document.createElement("span");
    title.style.cssText = "font-size:14.5px;font-weight:700;color:var(--tvd-text-strong);";
    title.textContent = tr("qrShareTitle");
    const tickerBadge = document.createElement("span");
    tickerBadge.style.cssText = "font-size:10.5px;font-weight:600;padding:1px 6px;border-radius:5px;background:var(--tvd-bg-input);color:var(--tvd-text-muted);border:1px solid var(--tvd-border);max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    const activeTicker = syncState.active && syncState.ticker ? syncState.ticker : state.ticker;
    const countSource = Array.isArray(state.db[state.ticker]) && sameTicker(state.ticker, activeTicker)
      ? state.db[state.ticker]
      : state.db[activeTicker];
    const activeShapesCount = Array.isArray(countSource) ? countSource.length : getShapes().length;
    tickerBadge.textContent = `${activeTicker} · ${activeShapesCount}`;
    titleRow.appendChild(title);
    titleRow.appendChild(tickerBadge);

    const sub = document.createElement("span");
    sub.style.cssText = "font-size:11.5px;color:var(--tvd-text-muted);line-height:1.35;";
    sub.textContent = tr("qrSubtitle");

    titleCol.appendChild(titleRow);
    titleCol.appendChild(sub);
    leftHdr.appendChild(iconBadge);
    leftHdr.appendChild(titleCol);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "tvd-modal-close";
    closeBtn.style.cssText = "width:28px;height:28px;border-radius:50%;background:var(--tvd-bg-input);border:1px solid var(--tvd-border);color:var(--tvd-text-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;";
    closeBtn.innerHTML = ICONS.close;
    closeBtn.onclick = closeQrShareModal;

    hdr.appendChild(leftHdr);
    hdr.appendChild(closeBtn);
    attachModalDrag(hdr);
    modal.appendChild(hdr);

    const body = document.createElement("div");
    body.className = "tvd-modal-body";
    body.style.cssText = "display:flex;flex-direction:column;gap:12px;padding:14px 18px;";

    const noteBox = document.createElement("div");
    noteBox.style.cssText = "display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:10px;background:var(--tvd-bg-sidebar);border:1px solid var(--tvd-border);font-size:12px;line-height:1.48;color:var(--tvd-text-nav);";
    noteBox.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6c7cff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg><span>${tr("qrDescNote")}</span>`;
    body.appendChild(noteBox);

    const tabRow = document.createElement("div");
    tabRow.style.cssText = "display:flex;gap:8px;width:100%;";
    const tabDefs = [
      {
        id: "share",
        label: tr("qrTabShare"),
        icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M17 17h4v4h-4z"/></svg>`,
      },
      {
        id: "join",
        label: tr("qrTabJoin"),
        icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>`,
      },
    ];
    tabDefs.forEach((t) => {
      const active = qrActiveTab === t.id;
      const b = document.createElement("button");
      b.type = "button";
      b.style.cssText = `display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 14px;border-radius:10px;font-size:12.5px;font-weight:600;cursor:pointer;transition:all 0.14s ease;border:1px solid ${active ? "#5b6cf6" : "var(--tvd-border)"};background:${active ? "#4e5ef0" : "var(--tvd-bg-input)"};color:${active ? "#ffffff" : "var(--tvd-text-nav)"};`;
      b.innerHTML = `${t.icon}<span>${t.label}</span>`;
      b.onclick = () => {
        if (qrActiveTab === t.id) return;
        qrActiveTab = t.id;
        renderQrShareModal();
      };
      tabRow.appendChild(b);
    });
    body.appendChild(tabRow);

    if (qrActiveTab === "share") {
      const qrCard = document.createElement("div");
      qrCard.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:11px;padding:16px 14px;border-radius:12px;background:var(--tvd-bg-sidebar);border:1px solid var(--tvd-border);";

      const frameOuter = document.createElement("div");
      frameOuter.style.cssText = "position:relative;padding:10px;display:inline-flex;align-items:center;justify-content:center;";
      const bracketPositions = [
        "top:0;left:0;border-top:2.5px solid #5b6cf6;border-left:2.5px solid #5b6cf6;border-top-left-radius:10px;",
        "top:0;right:0;border-top:2.5px solid #5b6cf6;border-right:2.5px solid #5b6cf6;border-top-right-radius:10px;",
        "bottom:0;left:0;border-bottom:2.5px solid #5b6cf6;border-left:2.5px solid #5b6cf6;border-bottom-left-radius:10px;",
        "bottom:0;right:0;border-bottom:2.5px solid #5b6cf6;border-right:2.5px solid #5b6cf6;border-bottom-right-radius:10px;",
      ];
      bracketPositions.forEach((posCss) => {
        const br = document.createElement("span");
        br.className = "tvd-qr-corner";
        br.style.cssText = `position:absolute;width:18px;height:18px;pointer-events:none;${posCss}`;
        frameOuter.appendChild(br);
      });

      const qrWrap = document.createElement("div");
      qrWrap.style.cssText = "position:relative;overflow:hidden;width:196px;height:196px;border-radius:12px;background:#ffffff;display:flex;align-items:center;justify-content:center;padding:8px;";
      if (syncState.url) {
        const canvas = document.createElement("canvas");
        try {
          renderQrToCanvas(canvas, syncState.url, 180);
          qrWrap.appendChild(canvas);
          const scanLine = document.createElement("div");
          scanLine.className = "tvd-qr-scan-line";
          qrWrap.appendChild(scanLine);
        } catch {
          qrWrap.textContent = syncState.url;
          qrWrap.style.cssText += "color:#131722;font-size:11px;padding:12px;word-break:break-all;";
        }
      } else {
        const spin = document.createElement("span");
        spin.style.cssText = "font-size:12px;color:#434651;text-align:center;padding:10px;";
        spin.textContent = syncState.status === "error" ? syncState.error : tr("qrGenerating");
        qrWrap.appendChild(spin);
      }
      frameOuter.appendChild(qrWrap);
      qrCard.appendChild(frameOuter);

      const hint = document.createElement("div");
      hint.style.cssText = "display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--tvd-text-muted);text-align:center;";
      hint.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>${tr("qrScanHint")}</span>`;
      qrCard.appendChild(hint);

      const statusPill = document.createElement("div");
      statusPill.style.cssText = "display:inline-flex;align-items:center;gap:7px;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:600;";
      if (syncState.status === "error") {
        statusPill.style.cssText += "background:rgba(242,54,69,0.14);border:1px solid rgba(242,54,69,0.3);color:#f23645;";
        statusPill.textContent = syncState.error;
      } else if (syncState.status === "syncing") {
        statusPill.style.cssText += "background:rgba(91,108,246,0.16);border:1px solid rgba(91,108,246,0.3);color:#7b8cff;";
        statusPill.textContent = tr("qrSyncing");
      } else if (syncState.id) {
        statusPill.style.cssText += "background:rgba(8,153,129,0.14);border:1px solid rgba(8,153,129,0.28);color:#26c281;";
        const statusLabel = syncState.peerConnected
          ? `${tr("qrSyncedVer")} (v${syncState.version}) · ${syncState.id}`
          : `${tr("qrReady")} · ${syncState.id}`;
        statusPill.innerHTML = `<span style="width:6px;height:6px;border-radius:50%;background:#26c281;"></span><span>${statusLabel}</span>`;
        const copyIdBtn = document.createElement("button");
        copyIdBtn.type = "button";
        copyIdBtn.title = tr("qrCopyLink");
        copyIdBtn.style.cssText = "display:inline-flex;align-items:center;justify-content:center;background:transparent;border:none;color:inherit;cursor:pointer;padding:0 2px;opacity:0.85;";
        copyIdBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        copyIdBtn.onclick = async () => {
          try {
            await navigator.clipboard.writeText(syncState.id);
          } catch {}
        };
        statusPill.appendChild(copyIdBtn);
      }
      qrCard.appendChild(statusPill);

      const peers = Array.isArray(syncState.peers) ? syncState.peers : [];
      if (syncState.active && syncState.mode === "live") {
        const secBox = document.createElement("div");
        secBox.style.cssText = "display:flex;flex-direction:column;gap:8px;width:100%;padding-top:8px;border-top:1px solid var(--tvd-border);";

        if (syncState.myRole === "host" && syncState.hostToken) {
          const ctrlRow = document.createElement("div");
          ctrlRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--tvd-text-muted);";

          const joinRoleBtn = document.createElement("button");
          joinRoleBtn.type = "button";
          joinRoleBtn.className = "tvd-btn-sec";
          joinRoleBtn.style.cssText = "height:26px;padding:0 9px;font-size:11px;border-radius:7px;";
          const isJoinEdit = syncState.joinRole === "edit";
          joinRoleBtn.textContent = `${tr("qrDefaultJoinRole")}: ${isJoinEdit ? tr("qrRoleEdit") : tr("qrRoleView")}`;
          joinRoleBtn.onclick = () => {
            manageSyncRoom({ action: "setJoinRole", joinRole: isJoinEdit ? "view" : "edit" });
          };

          const lockBtn = document.createElement("button");
          lockBtn.type = "button";
          lockBtn.className = "tvd-btn-sec";
          lockBtn.style.cssText = `height:26px;padding:0 9px;font-size:11px;border-radius:7px;${syncState.locked ? "color:#ff9800;border-color:rgba(255,152,0,0.45);background:rgba(255,152,0,0.1);" : ""}`;
          lockBtn.textContent = syncState.locked ? tr("qrRoomLocked") : tr("qrRoomOpen");
          lockBtn.onclick = () => {
            manageSyncRoom({ action: "setLocked", locked: !syncState.locked });
          };

          ctrlRow.appendChild(joinRoleBtn);
          ctrlRow.appendChild(lockBtn);
          secBox.appendChild(ctrlRow);
        } else {
          const roleInfo = document.createElement("div");
          roleInfo.style.cssText = "display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:600;";
          const canEdit = syncState.myRole === "edit";
          roleInfo.style.color = canEdit ? "#26c281" : "#ff9800";
          roleInfo.textContent = `${tr("qrYourRole")}: ${canEdit ? tr("qrRoleEdit") : tr("qrRoleView")}`;
          secBox.appendChild(roleInfo);
        }

        if (peers.length > 0) {
          const listWrap = document.createElement("div");
          listWrap.style.cssText = "display:flex;flex-direction:column;gap:5px;max-height:110px;overflow-y:auto;";
          peers.forEach((p) => {
            const row = document.createElement("div");
            row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;border-radius:8px;background:var(--tvd-bg-input);border:1px solid var(--tvd-border);font-size:11px;";

            const leftP = document.createElement("span");
            leftP.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tvd-text-strong);";
            leftP.textContent = `${p.label || "Device"}${p.isSelf ? ` (${tr("qrYouTag")})` : ""}`;

            const rightP = document.createElement("div");
            rightP.style.cssText = "display:flex;align-items:center;gap:4px;flex-shrink:0;";

            const roleTag = document.createElement("span");
            const rLabel = p.role === "host" ? tr("qrRoleHost") : p.role === "edit" ? tr("qrRoleEdit") : tr("qrRoleView");
            const rCol = p.role === "host" ? "#7b8cff" : p.role === "edit" ? "#26c281" : "#9598a1";
            roleTag.style.cssText = `font-size:10.5px;font-weight:600;color:${rCol};padding:1px 5px;border-radius:5px;background:rgba(255,255,255,0.04);`;
            roleTag.textContent = rLabel;
            rightP.appendChild(roleTag);

            if (syncState.myRole === "host" && syncState.hostToken && !p.isSelf && p.cid) {
              const toggleBtn = document.createElement("button");
              toggleBtn.type = "button";
              toggleBtn.className = "tvd-btn-sec";
              toggleBtn.style.cssText = "height:20px;padding:0 6px;font-size:10px;border-radius:5px;";
              toggleBtn.textContent = p.role === "edit" ? tr("qrRoleView") : tr("qrRoleEdit");
              toggleBtn.onclick = () => {
                manageSyncRoom({ action: "setPeerRole", targetCid: p.cid, role: p.role === "edit" ? "view" : "edit" });
              };
              const kickBtn = document.createElement("button");
              kickBtn.type = "button";
              kickBtn.className = "tvd-btn-sec";
              kickBtn.style.cssText = "height:20px;padding:0 6px;font-size:10px;border-radius:5px;color:#f23645;border-color:rgba(242,54,69,0.35);";
              kickBtn.textContent = tr("qrKickBtn");
              kickBtn.onclick = () => {
                manageSyncRoom({ action: "kick", targetCid: p.cid });
              };
              rightP.appendChild(toggleBtn);
              rightP.appendChild(kickBtn);
            }

            row.appendChild(leftP);
            row.appendChild(rightP);
            listWrap.appendChild(row);
          });
          secBox.appendChild(listWrap);
        }
        qrCard.appendChild(secBox);
      }

      if (syncState.active && syncState.mode === "live" && syncState.ticker && !sameTicker(state.ticker, syncState.ticker)) {
        const awayBar = document.createElement("div");
        awayBar.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:7px 10px;border-radius:8px;background:rgba(8,153,129,0.12);border:1px solid rgba(8,153,129,0.28);font-size:11.5px;color:#26c281;";
        const awayTxt = document.createElement("span");
        awayTxt.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        awayTxt.textContent = tr("qrAwayNotice").replace("{ticker}", syncState.ticker);
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "tvd-btn-sec";
        backBtn.style.cssText = "height:24px;padding:0 9px;font-size:11px;border-radius:6px;color:#26c281;border-color:rgba(8,153,129,0.45);flex-shrink:0;";
        backBtn.textContent = `↩ ${syncState.ticker}`;
        backBtn.onclick = () => {
          if (typeof backToSyncChart === "function") backToSyncChart();
          closeQrShareModal();
        };
        awayBar.appendChild(awayTxt);
        awayBar.appendChild(backBtn);
        qrCard.appendChild(awayBar);
      }

      body.appendChild(qrCard);

      const modeBox = document.createElement("div");
      modeBox.style.cssText = "display:flex;flex-direction:column;gap:7px;";
      const modeRow = document.createElement("div");
      modeRow.style.cssText = "display:flex;gap:8px;";
      [
        {
          id: "live",
          label: tr("qrModeLive"),
          icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
        },
        {
          id: "snapshot",
          label: tr("qrModeSnapshot"),
          icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
        },
      ].forEach((m) => {
        const active = qrDesiredMode === m.id;
        const b = document.createElement("button");
        b.type = "button";
        b.style.cssText = `flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 10px;border-radius:10px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.14s ease;border:1px solid ${active ? "rgba(91,108,246,0.55)" : "var(--tvd-border)"};background:${active ? "rgba(91,108,246,0.16)" : "var(--tvd-bg-input)"};color:${active ? "#9aa6ff" : "var(--tvd-text-nav)"};`;
        b.innerHTML = `${m.icon}<span>${m.label}</span>`;
        b.onclick = () => {
          if (qrDesiredMode === m.id && syncState.active && sameTicker(syncState.ticker, state.ticker)) return;
          qrDesiredMode = m.id;
          createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
        };
        modeRow.appendChild(b);
      });
      const modeDesc = document.createElement("div");
      modeDesc.style.cssText = "display:flex;align-items:center;justify-content:center;gap:5px;font-size:11.5px;color:var(--tvd-text-muted);text-align:center;";
      modeDesc.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>${qrDesiredMode === "live" ? tr("qrModeLiveDesc") : tr("qrModeSnapDesc")}</span>`;
      modeBox.appendChild(modeRow);
      modeBox.appendChild(modeDesc);
      body.appendChild(modeBox);

      if (!syncState.active || syncState.myRole === "host") {
        const scopeBox = document.createElement("div");
        scopeBox.style.cssText = "display:flex;flex-direction:column;gap:6px;";
        const scopeRow = document.createElement("div");
        scopeRow.style.cssText = "display:flex;gap:8px;";
        [
          { id: "all", label: tr("qrScopeAll") },
          { id: "session", label: tr("qrScopeSession") },
        ].forEach((sc) => {
          const active = qrDesiredScope === sc.id;
          const b = document.createElement("button");
          b.type = "button";
          b.style.cssText = `flex:1;padding:6px 10px;border-radius:10px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.14s ease;border:1px solid ${active ? "rgba(8,153,129,0.55)" : "var(--tvd-border)"};background:${active ? "rgba(8,153,129,0.14)" : "var(--tvd-bg-input)"};color:${active ? "#26c281" : "var(--tvd-text-nav)"};`;
          b.textContent = sc.label;
          b.onclick = () => {
            if (qrDesiredScope === sc.id && syncState.active && sameTicker(syncState.ticker, state.ticker)) return;
            qrDesiredScope = sc.id;
            createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
          };
          scopeRow.appendChild(b);
        });
        const scopeDesc = document.createElement("div");
        scopeDesc.style.cssText = "font-size:11.5px;color:var(--tvd-text-muted);text-align:center;";
        scopeDesc.textContent = qrDesiredScope === "session" ? tr("qrScopeSessionDesc") : tr("qrScopeAllDesc");
        scopeBox.appendChild(scopeRow);
        scopeBox.appendChild(scopeDesc);
        body.appendChild(scopeBox);
      }

      if (syncState.url) {
        const actRow = document.createElement("div");
        actRow.style.cssText = "display:flex;gap:8px;width:100%;";
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "tvd-btn-sec";
        copyBtn.style.cssText = "flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;";
        const copyLabel = `<span>${tr("qrCopyLink")}</span>`;
        copyBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>${copyLabel}`;
        copyBtn.onclick = async () => {
          try {
            await navigator.clipboard.writeText(syncState.url);
            copyBtn.textContent = tr("qrCopied");
            setTimeout(() => {
              if (qrModalOpen) renderQrShareModal();
            }, 1200);
          } catch {}
        };
        const newBtn = document.createElement("button");
        newBtn.type = "button";
        newBtn.className = "tvd-btn-sec";
        newBtn.style.cssText = "flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;";
        newBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg><span>${tr("qrNewRoom")}</span>`;
        newBtn.onclick = () => createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
        actRow.appendChild(copyBtn);
        actRow.appendChild(newBtn);
        body.appendChild(actRow);
      }
    } else {
      const nickRow = document.createElement("div");
      nickRow.style.cssText = "display:flex;flex-direction:column;gap:4px;width:100%;";
      const nickLbl = document.createElement("span");
      nickLbl.style.cssText = "font-size:11.5px;color:var(--tvd-text-muted);font-weight:600;";
      nickLbl.textContent = tr("qrNickLabel");
      const nickInp = document.createElement("input");
      nickInp.type = "text";
      nickInp.className = "tvd-input";
      nickInp.style.cssText = "width:100%;height:34px;font-size:12.5px;border-radius:9px;";
      nickInp.placeholder = tr("qrNickPlaceholder");
      nickInp.value = typeof getSyncNickname === "function" ? getSyncNickname() : "";
      nickInp.onchange = () => {
        if (typeof setSyncNickname === "function") setSyncNickname(nickInp.value);
      };
      nickRow.appendChild(nickLbl);
      nickRow.appendChild(nickInp);
      body.appendChild(nickRow);

      const joinDesc = document.createElement("div");
      joinDesc.style.cssText = "font-size:12px;line-height:1.48;color:var(--tvd-text-muted);";
      joinDesc.textContent = tr("qrJoinDesc");
      body.appendChild(joinDesc);

      const joinInp = document.createElement("input");
      joinInp.type = "text";
      joinInp.className = "tvd-input";
      joinInp.style.cssText = "width:100%;height:36px;font-size:13px;";
      joinInp.placeholder = tr("qrJoinPlaceholder");
      body.appendChild(joinInp);

      const joinBtn = document.createElement("button");
      joinBtn.type = "button";
      joinBtn.className = "tvd-btn-pri";
      joinBtn.style.cssText = "width:100%;height:36px;";
      joinBtn.textContent = tr("qrJoinBtn");
      joinBtn.onclick = async () => {
        if (typeof setSyncNickname === "function") setSyncNickname(nickInp.value);
        if (!joinInp.value.trim()) return;
        const res = await joinSyncRoom(joinInp.value.trim());
        if (res) {
          qrActiveTab = "share";
          renderQrShareModal();
        }
      };
      body.appendChild(joinBtn);

      if (syncState.status === "error") {
        const err = document.createElement("div");
        err.style.cssText = "font-size:12px;color:#f23645;text-align:center;";
        err.textContent = syncState.error;
        body.appendChild(err);
      }
    }

    modal.appendChild(body);

    const ftr = document.createElement("div");
    ftr.className = "tvd-modal-footer";
    ftr.style.cssText = "justify-content:space-between;padding:12px 18px;";
    const bothSyncing = !!(syncState.active && syncState.mode === "live" && syncState.peerConnected);
    const stopBtn = document.createElement("button");
    stopBtn.type = "button";
    stopBtn.className = "tvd-btn-sec";
    stopBtn.style.cssText = "display:inline-flex;align-items:center;gap:6px;border-radius:10px;color:#f23645;border-color:rgba(242,54,69,0.4);background:rgba(242,54,69,0.08);";
    stopBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="10" y1="15" x2="10" y2="9"/><line x1="14" y1="15" x2="14" y2="9"/></svg><span>${tr("qrStopSync")}</span>`;
    stopBtn.style.visibility = bothSyncing ? "visible" : "hidden";
    stopBtn.onclick = () => {
      stopSyncShare();
      closeQrShareModal();
    };
    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "tvd-btn-pri";
    doneBtn.style.cssText = "border-radius:10px;padding:7px 18px;";
    doneBtn.textContent = tr("qrDone");
    doneBtn.onclick = closeQrShareModal;
    ftr.appendChild(stopBtn);
    ftr.appendChild(doneBtn);
    modal.appendChild(ftr);
  }


