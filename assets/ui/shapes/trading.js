  function renderLongShortInputs(ctx, s) {
    const isLong = s.tool === "long";
    const mkNum = (val, step, onCh) => {
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = step || "any";
      inp.className = "tvd-input";
      inp.style.flex = "1";
      inp.value = val != null ? String(val) : "";
      inp.oninput = () => {
        const v = parseFloat(inp.value);
        if (Number.isFinite(v)) onCh(v);
      };
      return inp;
    };

    ctx.addRow(tr("accountSizeLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(s.accountSize ?? 1000, "10", (v) => { if (v > 0) s.accountSize = v; }));
    });
    ctx.addRow(tr("lotSizeLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(s.lotSize ?? 1, "0.1", (v) => { if (v > 0) s.lotSize = v; }));
    });
    ctx.addRow(tr("riskLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(s.riskVal ?? 25, "1", (v) => { if (v >= 0) s.riskVal = v; }));
      ctx.addCustomSelect(
        ctrl,
        [{ value: "%", label: "%" }, { value: "USD", label: "USD" }],
        s.riskType || "%",
        (v) => { s.riskType = v; },
        "min-width:74px;"
      );
    });
    ctx.addRow(tr("entryPriceLabel"), (ctrl) => {
      const p0 = s.pts[0]?.price;
      ctrl.appendChild(mkNum(p0 != null ? Number(p0.toFixed(2)) : "", "any", (v) => {
        if (s.pts[0]) s.pts[0].price = v;
      }));
    });
    ctx.addRow(tr("leverageLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(s.leverage ?? 10000, "1", (v) => { if (v > 0) s.leverage = v; }));
    });

    const addSec = (title) => {
      const h = document.createElement("div");
      h.style.cssText = "font-size:11px;font-weight:700;color:#787b86;letter-spacing:0.6px;margin:8px 0 2px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);";
      h.textContent = title;
      ctx.body.appendChild(h);
    };

    const entryP = s.pts[0]?.price;
    const slP = s.pts[1]?.price;
    const rr = s.rrRatio || 2;
    const riskAbs = entryP != null && slP != null ? Math.abs(entryP - slP) : null;
    const tpAbs = riskAbs != null ? riskAbs * rr : null;
    const tpP = entryP != null && tpAbs != null ? (isLong ? entryP + tpAbs : entryP - tpAbs) : null;

    addSec(tr("profitLevelHeader"));
    ctx.addRow(tr("ticksLabel"), (ctrl) => {
      const tVal = tpAbs != null ? Math.round(tpAbs * 4) : "";
      ctrl.appendChild(mkNum(tVal, "1", (v) => {
        if (riskAbs && riskAbs > 0 && v > 0) s.rrRatio = Math.max(0.01, (v / 4) / riskAbs);
      }));
    });
    ctx.addRow(tr("priceLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(tpP != null ? Number(tpP.toFixed(2)) : "", "any", (v) => {
        if (entryP != null && riskAbs && riskAbs > 0) {
          const dist = isLong ? v - entryP : entryP - v;
          if (dist > 0) s.rrRatio = Math.max(0.01, dist / riskAbs);
        }
      }));
    });

    addSec(tr("stopLevelHeader"));
    ctx.addRow(tr("ticksLabel"), (ctrl) => {
      const sVal = riskAbs != null ? Math.round(riskAbs * 4) : "";
      ctrl.appendChild(mkNum(sVal, "1", (v) => {
        if (entryP != null && v > 0 && s.pts[1]) {
          s.pts[1].price = isLong ? entryP - v / 4 : entryP + v / 4;
        }
      }));
    });
    ctx.addRow(tr("priceLabel"), (ctrl) => {
      ctrl.appendChild(mkNum(slP != null ? Number(slP.toFixed(2)) : "", "any", (v) => {
        if (s.pts[1]) s.pts[1].price = v;
      }));
    });
  }

  function renderLongShortStyle(ctx, s) {
    ctx.addRow(tr("linesLabel"), (ctrl) => {
      ctx.addColorInput(ctrl, s.lineColor || "#787b86", s.lineOpacity ?? 1, (c, op) => {
        s.lineColor = c;
        s.lineOpacity = op;
      });
      addLineWidthPicker(ctrl, s.lineWidth || 1, (w) => { s.lineWidth = w; });
    });
    ctx.addRow(tr("stopColorLabel"), (ctrl) => {
      ctx.addColorInput(ctrl, s.stopColor || "#f23645", s.stopOpacity ?? 0.2, (c, op) => {
        s.stopColor = c;
        s.stopOpacity = op;
      });
    });
    ctx.addRow(tr("targetColorLabel"), (ctrl) => {
      ctx.addColorInput(ctrl, s.targetColor || "#089981", s.targetOpacity ?? 0.2, (c, op) => {
        s.targetColor = c;
        s.targetOpacity = op;
      });
    });
    ctx.addRow(tr("textLabel"), (ctrl) => {
      ctx.addColorInput(ctrl, s.textColor || "#ffffff", undefined, (c) => { s.textColor = c; });
      ctx.addCustomSelect(
        ctrl,
        [10, 11, 12, 13, 14, 16].map((sz) => ({ value: sz, label: String(sz) })),
        s.fontSize || 12,
        (v) => { s.fontSize = Number(v); },
        "min-width:74px;"
      );
    });
    ctx.addCheckRow(tr("priceLabels"), s.showEndpointPrices !== false, (v) => { s.showEndpointPrices = v; });

    const infoHdr = document.createElement("div");
    infoHdr.style.cssText = "font-size:11px;font-weight:700;color:#787b86;letter-spacing:0.6px;margin:6px 0 2px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);";
    infoHdr.textContent = tr("infoHeader");
    ctx.body.appendChild(infoHdr);

    ctx.addCheckRow(tr("compactStatsLabel"), !!s.compactStats, (v) => { s.compactStats = v; }, tr("helpCompactStats"));
    ctx.addCheckRow(tr("alwaysShowStats"), !!s.alwaysShowStats, (v) => { s.alwaysShowStats = v; }, tr("helpAlwaysShowStats"));
  }

  function renderRangePanel(ctx) {
    ctx.addBorderOrLineRow(false);
    ctx.addBackgroundRow();
  }

  SHAPE_INPUT_PANELS.long = renderLongShortInputs;
  SHAPE_INPUT_PANELS.short = renderLongShortInputs;
  SHAPE_STYLE_PANELS.long = renderLongShortStyle;
  SHAPE_STYLE_PANELS.short = renderLongShortStyle;
  SHAPE_INPUT_PANELS.barspattern = (ctx, s) => {
    ctx.addCheckRow(tr("mirroredLabel"), !!s.mirrored, (v) => { s.mirrored = v; });
  };
  SHAPE_INPUT_PANELS.ghostfeed = (ctx, s) => {
    const mk = (val, min, max, onCh) => {
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = String(min);
      inp.max = String(max);
      inp.className = "tvd-input";
      inp.style.flex = "1";
      inp.value = String(val);
      inp.oninput = () => {
        const v = parseFloat(inp.value);
        if (Number.isFinite(v)) onCh(Math.max(min, Math.min(max, v)));
      };
      return inp;
    };
    ctx.addRow(tr("avgHeightPxLabel"), (ctrl) => {
      ctrl.appendChild(mk(s.ghostAvgHeight ?? 14, 2, 100, (v) => { s.ghostAvgHeight = v; }));
    });
    ctx.addRow(tr("variancePctLabel"), (ctrl) => {
      ctrl.appendChild(mk(s.ghostVariance ?? 50, 0, 100, (v) => { s.ghostVariance = v; }));
    });
  };
  function renderVolumeProfileStyle(ctx, s) {
    ctx.addRow(tr("widthBoxPctLabel"), (ctrl) => {
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = "5";
      inp.max = "100";
      inp.className = "tvd-input";
      inp.style.flex = "1";
      inp.value = String(s.vpWidth ?? 30);
      inp.oninput = () => {
        const v = parseFloat(inp.value);
        if (Number.isFinite(v)) s.vpWidth = Math.max(5, Math.min(100, v));
      };
      ctrl.appendChild(inp);
    });
    ctx.addRow(tr("placementLabel"), (ctrl) => {
      ctx.addCustomSelect(
        ctrl,
        [{ value: "left", label: tr("alignLeft") }, { value: "right", label: tr("alignRight") }],
        s.vpPlacement || (s.tool === "anchoredvp" ? "right" : "left"),
        (v) => { s.vpPlacement = v; },
        "flex:1;"
      );
    });
    ctx.addRow(tr("upVolumeLabel"), (ctrl) => {
      ctx.addColorInput(ctrl, s.vpUpColor || "#26c6da", s.vpOpacity ?? 0.65, (c, op) => {
        s.vpUpColor = c;
        s.vpOpacity = op;
      });
    });
    ctx.addRow(tr("downVolumeLabel"), (ctrl) => {
      ctx.addColorInput(ctrl, s.vpDownColor || "#ec407a", s.vpOpacity ?? 0.65, (c, op) => {
        s.vpDownColor = c;
        s.vpOpacity = op;
      });
    });
    ctx.addRow(tr("pocLabel"), (ctrl) => {
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = s.vpShowPoc !== false;
      cb.onchange = () => { s.vpShowPoc = cb.checked; };
      ctrl.appendChild(cb);
      ctx.addColorInput(ctrl, s.vpPocColor || "#000000", undefined, (c) => { s.vpPocColor = c; });
      addLineWidthPicker(ctrl, s.vpPocWidth || 2, (w) => { s.vpPocWidth = w; });
    });
    ctx.addCheckRow(tr("vahValLabel"), !!s.vpShowVa, (v) => { s.vpShowVa = v; });
    ctx.addBackgroundRow();
  }

  SHAPE_INPUT_PANELS.anchoredvwap = (ctx, s) => {
    ctx.addRow(tr("sourceLabel"), (ctrl) => {
      ctx.addCustomSelect(
        ctrl,
        [
          { value: "hlc3", label: "HLC3" },
          { value: "close", label: "Close" },
          { value: "hl2", label: "HL2" },
          { value: "ohlc4", label: "OHLC4" },
        ],
        s.vwapSource || "hlc3",
        (v) => { s.vwapSource = v; },
        "flex:1;"
      );
    });
    ctx.addCheckRow(tr("showStDevBandsLabel"), s.vwapShowBands !== false, (v) => { s.vwapShowBands = v; });
    ctx.addRow(tr("bandsMultLabel"), (ctrl) => {
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "0.5";
      inp.min = "0.1";
      inp.max = "5";
      inp.className = "tvd-input";
      inp.style.flex = "1";
      inp.value = String(s.vwapMult ?? 1);
      inp.oninput = () => {
        const v = parseFloat(inp.value);
        if (Number.isFinite(v) && v > 0) s.vwapMult = v;
      };
      ctrl.appendChild(inp);
    });
  };
  SHAPE_STYLE_PANELS.anchoredvwap = (ctx, s) => {
    ctx.addBorderOrLineRow(false);
    ctx.addRow(tr("bandColorLabel"), (ctrl) => {
      ctx.addColorInput(ctrl, s.vwapBandColor || "#4caf50", s.fillOpacity ?? 0.08, (c, op) => {
        s.vwapBandColor = c;
        s.fillOpacity = op;
      });
    });
  };
  SHAPE_STYLE_PANELS.forecast = (ctx, s) => {
    ctx.addBorderOrLineRow(false);
    ctx.addCheckRow(tr("fcShowChange"), s.showForecastChange !== false, (v) => { s.showForecastChange = v; });
    ctx.addCheckRow(tr("fcShowDuration"), s.showForecastDuration !== false, (v) => { s.showForecastDuration = v; });
    ctx.addCheckRow(tr("fcShowPrice"), s.showForecastPrice !== false, (v) => { s.showForecastPrice = v; });
    ctx.addCheckRow(tr("fcShowTime"), s.showForecastTime !== false, (v) => { s.showForecastTime = v; });
    ctx.addCheckRow(tr("fcShowStatus"), s.showForecastStatus !== false, (v) => { s.showForecastStatus = v; });
  };
  SHAPE_STYLE_PANELS.sector = renderRangePanel;
  SHAPE_STYLE_PANELS.frvp = renderVolumeProfileStyle;
  SHAPE_STYLE_PANELS.anchoredvp = renderVolumeProfileStyle;
  SHAPE_STYLE_PANELS.ghostfeed = (ctx) => ctx.addBorderOrLineRow(false);
  SHAPE_STYLE_PANELS.barspattern = (ctx) => ctx.addBorderOrLineRow(false);
  for (const t of ["measure", "daterange", "datepricerange"]) {
    SHAPE_STYLE_PANELS[t] = renderRangePanel;
  }
