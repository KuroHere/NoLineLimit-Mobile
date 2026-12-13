  const SHAPE_STYLE_PANELS = {};
  const SHAPE_INPUT_PANELS = {};

  function renderLineFamilyPanel(ctx, s, target) {
    ctx.addBorderOrLineRow(false);
    if (["trend", "infoline", "channel"].includes(s.tool)) {
      ctx.addExtendRow();
    }
    if (s.tool === "channel" || s.tool === "pitchfork") {
      ctx.addBackgroundRow();
    }
    if (["hline", "hray"].includes(s.tool)) {
      ctx.addCheckRow(tr("priceLabels"), s.showEndpointPrices !== false, (v) => { s.showEndpointPrices = v; });
      return;
    }
    if (["ray", "ext"].includes(s.tool)) {
      ctx.addCheckRow(tr("priceLabels"), !!s.showEndpointPrices, (v) => { s.showEndpointPrices = v; });
      return;
    }
    if (!["trend", "infoline", "trendangle"].includes(s.tool)) return;

    ctx.addRow(tr("lineEndsLabel"), (ctrl) => {
      const mkEndMenu = (key, isLeft) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tvd-seg-btn";
        btn.style.flex = "1";
        const normIcon = isLeft
          ? `<svg width="24" height="14" viewBox="0 0 24 14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="7" r="2.5"/><line x1="8.5" y1="7" x2="21" y2="7"/></svg>`
          : `<svg width="24" height="14" viewBox="0 0 24 14" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="3" y1="7" x2="15.5" y2="7"/><circle cx="18" cy="7" r="2.5"/></svg>`;
        const arrIcon = isLeft
          ? `<svg width="24" height="14" viewBox="0 0 24 14" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="6" y1="7" x2="21" y2="7"/><polyline points="10 3 5 7 10 11"/></svg>`
          : `<svg width="24" height="14" viewBox="0 0 24 14" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="3" y1="7" x2="18" y2="7"/><polyline points="14 3 19 7 14 11"/></svg>`;
        const renderBtn = () => {
          const isArr = (s[key] || "normal") === "arrow";
          btn.classList.toggle("active", isArr);
          btn.innerHTML = isArr ? arrIcon : normIcon;
        };
        renderBtn();
        btn.onclick = (ev) => {
          ev.stopPropagation();
          popover.innerHTML = "";
          for (const [val, lbl, ico] of [["normal", tr("endNormal"), normIcon], ["arrow", tr("endArrow"), arrIcon]]) {
            const item = document.createElement("div");
            item.className = "tvd-menu-item" + ((s[key] || "normal") === val ? " active" : "");
            item.innerHTML = `${ico}<span>${lbl}</span>`;
            item.onclick = () => {
              s[key] = val;
              renderBtn();
              closePopover();
            };
            popover.appendChild(item);
          }
          positionPopover(btn);
        };
        ctrl.appendChild(btn);
      };
      mkEndMenu("leftEnd", true);
      mkEndMenu("rightEnd", false);
    });

    ctx.addCheckRow(tr("middlePointLabel"), !!s.showMidpoint, (v) => { s.showMidpoint = v; });
    ctx.addCheckRow(tr("priceLabels"), !!s.showEndpointPrices, (v) => { s.showEndpointPrices = v; });

    const infoHdr = document.createElement("div");
    infoHdr.style.cssText = "font-size:11px;font-weight:700;color:#787b86;letter-spacing:0.6px;margin-top:6px;padding-top:8px;border-top:1px solid #2b2e38;";
    infoHdr.textContent = tr("infoHeader");
    ctx.body.appendChild(infoHdr);

    ctx.addRow(tr("statsLabel"), (ctrl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tvd-icon-select";
      btn.style.flex = "1";
      const updateStatsLbl = () => {
        const flds = s.statsFields || [];
        btn.innerHTML = `<span>${flds.length ? `${flds.length} ${tr("statsSelected")}` : tr("statsHidden")}</span><span style="opacity:0.65;font-size:10px;">▾</span>`;
      };
      updateStatsLbl();
      btn.onclick = (ev) => {
        ev.stopPropagation();
        popover.innerHTML = "";
        for (const [fk, fl] of [["price", tr("statPrice")], ["percent", tr("statPercent")], ["bars", tr("statBars")], ["angle", tr("statAngle")]]) {
          const row = document.createElement("label");
          row.className = "tvd-menu-item";
          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.className = "tvd-checkbox";
          cb.checked = (s.statsFields || []).includes(fk);
          cb.onchange = () => {
            const cur = new Set(s.statsFields || []);
            if (cb.checked) cur.add(fk);
            else cur.delete(fk);
            s.statsFields = Array.from(cur);
            s.showStats = s.statsFields.length > 0;
            updateStatsLbl();
          };
          row.appendChild(cb);
          row.appendChild(document.createTextNode(fl));
          popover.appendChild(row);
        }
        positionPopover(btn);
      };
      ctrl.appendChild(btn);
    });

    ctx.addRow(tr("statsPosLabel"), (ctrl) => {
      ctx.addCustomSelect(
        ctrl,
        [
          { value: "left", label: tr("alignLeft") },
          { value: "center", label: tr("alignCenter") },
          { value: "right", label: tr("alignRight") },
        ],
        s.statsPos || "left",
        (v) => { s.statsPos = v; },
        "flex:1;"
      );
    });

    ctx.addCheckRow(tr("alwaysShowStats"), !!s.alwaysShowStats, (v) => { s.alwaysShowStats = v; }, tr("helpAlwaysShowStats"));
  }

  for (const t of ["trend", "infoline", "trendangle", "ray", "ext", "hline", "hray", "vline", "cross", "channel", "flatchannel", "disjointchannel", "pitchfork", "schiff", "modschiff", "inside"]) {
    SHAPE_STYLE_PANELS[t] = renderLineFamilyPanel;
  }

  function renderRegressionInputs(ctx, s) {
    const mkNum = (val, onCh) => {
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "0.1";
      inp.className = "tvd-input";
      inp.style.flex = "1";
      inp.value = String(val);
      inp.oninput = () => {
        const v = parseFloat(inp.value);
        if (Number.isFinite(v)) onCh(v);
      };
      return inp;
    };
    ctx.addRow(tr("upperDevLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(s.regUpperDev ?? 2, (v) => { s.regUpperDev = v; }));
    });
    ctx.addRow(tr("lowerDevLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(s.regLowerDev ?? -2, (v) => { s.regLowerDev = v; }));
    });
    ctx.addCheckRow(tr("useUpperDevLabel"), s.regUseUpper !== false, (v) => { s.regUseUpper = v; });
    ctx.addCheckRow(tr("useLowerDevLabel"), s.regUseLower !== false, (v) => { s.regUseLower = v; });
    ctx.addRow(tr("sourceLabel"), (ctrl) => {
      ctx.addCustomSelect(
        ctrl,
        [
          { value: "open", label: "Open" },
          { value: "high", label: "High" },
          { value: "low", label: "Low" },
          { value: "close", label: "Close" },
          { value: "hl2", label: "HL2" },
          { value: "hlc3", label: "HLC3" },
          { value: "ohlc4", label: "OHLC4" },
        ],
        s.regSource || "open",
        (v) => { s.regSource = v; },
        "flex:1;"
      );
    });
  }

  function renderRegressionStyle(ctx, s) {
    ctx.addRow(tr("baseLabel"), (ctrl) => {
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = s.regShowBase !== false;
      cb.onchange = () => { s.regShowBase = cb.checked; };
      ctrl.appendChild(cb);
      ctx.addColorInput(ctrl, s.regBaseColor || "#f23645", undefined, (c) => { s.regBaseColor = c; });
    });
    ctx.addRow(tr("upLabel"), (ctrl) => {
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = s.regShowUp !== false;
      cb.onchange = () => { s.regShowUp = cb.checked; };
      ctrl.appendChild(cb);
      ctx.addColorInput(ctrl, s.regUpColor || "#2962ff", undefined, (c) => { s.regUpColor = c; });
    });
    ctx.addRow(tr("downLabel"), (ctrl) => {
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = s.regShowDown !== false;
      cb.onchange = () => { s.regShowDown = cb.checked; };
      ctrl.appendChild(cb);
      ctx.addColorInput(ctrl, s.regDownColor || "#2962ff", undefined, (c) => { s.regDownColor = c; });
    });
    ctx.addCheckRow(tr("extendLinesLabel"), !!s.extendRight, (v) => { s.extendRight = v; });
    ctx.addCheckRow("Pearson's R", s.regShowPearson !== false, (v) => { s.regShowPearson = v; });
  }

  SHAPE_INPUT_PANELS.regression = renderRegressionInputs;
  SHAPE_STYLE_PANELS.regression = renderRegressionStyle;
