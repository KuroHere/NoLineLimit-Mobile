  function renderLevelGrid(ctx, s, opts) {
    const { levelsKey, colorsKey, poolKey, defaultPool, defaultActive, oneColorFlag, margin } = opts;
    const pool = (s[poolKey] ? s[poolKey].slice() : defaultPool.slice());
    const active = s[levelsKey] || defaultActive || pool;
    for (const lv of active) {
      if (!pool.includes(lv)) pool.push(lv);
    }
    s[poolKey] = pool;
    const grid = document.createElement("div");
    grid.style.cssText = `display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 14px;margin:${margin};width:100%;`;
    pool.forEach((lvl, idx) => {
      let curLvl = lvl;
      const cell = document.createElement("div");
      const isChecked = active.includes(curLvl);
      cell.style.cssText = `display:flex;align-items:center;gap:8px;font-size:12px;width:100%;min-width:0;opacity:${isChecked ? "1" : "0.45"};transition:opacity 0.12s;`;
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = isChecked;
      cb.onchange = () => {
        cell.style.opacity = cb.checked ? "1" : "0.45";
        const cur = new Set(s[levelsKey] || active);
        if (cb.checked) cur.add(curLvl);
        else cur.delete(curLvl);
        s[levelsKey] = Array.from(cur).sort((x, y) => x - y);
      };
      const box = document.createElement("input");
      box.type = "number";
      box.step = "any";
      box.className = "tvd-input";
      box.style.cssText = "flex:1;min-width:0;width:0;padding:0 8px;";
      box.value = String(curLvl);
      box.onchange = () => {
        const nv = parseFloat(box.value);
        if (!Number.isFinite(nv) || nv === curLvl) {
          box.value = String(curLvl);
          return;
        }
        pool[idx] = nv;
        s[poolKey] = pool.slice();
        const cur = new Set(s[levelsKey] || active);
        const wasOn = cur.has(curLvl);
        cur.delete(curLvl);
        if (wasOn) cur.add(nv);
        s[levelsKey] = Array.from(cur).sort((x, y) => x - y);
        if (s[colorsKey] && s[colorsKey][String(curLvl)]) {
          s[colorsKey][String(nv)] = s[colorsKey][String(curLvl)];
          delete s[colorsKey][String(curLvl)];
        }
        curLvl = nv;
      };
      const lCol = (s[colorsKey] && s[colorsKey][String(curLvl)]) || s.color || state.config.color;
      cell.appendChild(cb);
      cell.appendChild(box);
      ctx.addColorInput(cell, lCol, undefined, (c) => {
        if (!s[colorsKey]) s[colorsKey] = {};
        s[colorsKey][String(curLvl)] = c;
        s[oneColorFlag] = false;
      });
      grid.appendChild(cell);
    });
    ctx.body.appendChild(grid);
  }

  function renderFibPanel(ctx, s) {
    if (s.tool === "fibo" || s.tool === "fibext") {
      ctx.addRow(tr("trendLineLabel"), (ctrl) => {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "tvd-checkbox";
        cb.checked = s.showFibTrendline !== false;
        cb.onchange = () => { s.showFibTrendline = cb.checked; };
        ctrl.appendChild(cb);
        ctx.addColorInput(ctrl, s.fibTrendColor || "#787b86", undefined, (c) => { s.fibTrendColor = c; });
        addLineStylePicker(ctrl, s.fibTrendStyle || "dash", (st) => { s.fibTrendStyle = st; });
      });
      ctx.addRow(tr("levelsLineLabel"), (ctrl) => {
        addLineStylePicker(ctrl, s.lineStyle || "solid", (st) => { s.lineStyle = st; });
        addLineWidthPicker(ctrl, s.lineWidth || 1, (w) => { s.lineWidth = w; });
      });
      ctx.addExtendRow();
    } else {
      ctx.addBorderOrLineRow(false);
    }
    ctx.addBackgroundRow();

    if (s.tool === "fibo" || s.tool === "fibext") {
      const basePool = s.tool === "fibext"
        ? [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618, 2, 2.618, 3.618, 4.236]
        : [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.786, 1, 1.272, 1.414, 1.618, 2.618, -0.236, -0.5];
      const allLvls = s.fibLevels || (s.tool === "fibext" ? [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618] : state.config.fibLevels);
      renderLevelGrid(ctx, s, {
        levelsKey: "fibLevels",
        colorsKey: "fibColors",
        poolKey: "fibPool",
        defaultPool: basePool,
        defaultActive: allLvls,
        oneColorFlag: "fibOneColor",
        margin: "6px 0",
      });

      ctx.addCheckRow(tr("useOneColor"), !!s.fibOneColor, (v) => { s.fibOneColor = v; });
      ctx.addCheckRow(tr("reverseLabel"), !!s.fibReverse, (v) => { s.fibReverse = v; });

      ctx.addRow(tr("levelsLabel"), (ctrl) => {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "tvd-checkbox";
        cb.checked = s.showFibLevels !== false;
        cb.onchange = () => { s.showFibLevels = cb.checked; };
        ctrl.appendChild(cb);
        ctx.addCustomSelect(
          ctrl,
          [{ value: "values", label: tr("valuesLabel") }, { value: "percent", label: tr("percentLabel") }],
          s.fibFormat || "values",
          (v) => { s.fibFormat = v; },
          "flex:1;"
        );
      });

      ctx.addRow(tr("labelsLabel"), (ctrl) => {
        ctx.addCustomSelect(
          ctrl,
          [
            { value: "left", label: tr("alignLeft") },
            { value: "center", label: tr("alignCenter") },
            { value: "right", label: tr("alignRight") },
          ],
          s.fibLabelAlign || "left",
          (v) => { s.fibLabelAlign = v; },
          "flex:1;"
        );
      });
    }

    ctx.addCheckRow(tr("pricesLabel"), s.showFibPrices !== false, (v) => { s.showFibPrices = v; });
  }

  function renderGannBoxPanel(ctx, s) {
    const defaultGannPool = [0, 0.25, 0.382, 0.5, 0.618, 0.75, 1];
    const addSec = (title) => {
      const h = document.createElement("div");
      h.style.cssText = "font-size:11px;font-weight:700;color:#787b86;letter-spacing:0.6px;margin:4px 0 2px;";
      h.textContent = title;
      ctx.body.appendChild(h);
    };
    const addLevelGrid = (levelsKey, colorsKey, poolKey) => {
      renderLevelGrid(ctx, s, {
        levelsKey,
        colorsKey,
        poolKey,
        defaultPool: defaultGannPool,
        oneColorFlag: "gannOneColor",
        margin: "4px 0",
      });
    };
    const addBgSliderRow = (enabledKey, opacityKey, defaultOn) => {
      ctx.addRow(tr("backgroundLabel"), (ctrl) => {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "tvd-checkbox";
        cb.checked = defaultOn ? s[enabledKey] !== false : !!s[enabledKey];
        cb.onchange = () => { s[enabledKey] = cb.checked; };
        const rng = document.createElement("input");
        rng.type = "range";
        rng.className = "tvd-alpha-slider";
        rng.min = "0";
        rng.max = "1";
        rng.step = "0.02";
        rng.value = String(s[opacityKey] ?? 0.12);
        rng.oninput = () => {
          s[opacityKey] = Number(rng.value);
          if (Number(rng.value) > 0) {
            s[enabledKey] = true;
            cb.checked = true;
          }
        };
        ctrl.appendChild(cb);
        ctrl.appendChild(rng);
      });
    };

    addSec(tr("gannPriceLevels"));
    addLevelGrid("gannPriceLevels", "gannPriceColors", "gannPricePool");
    ctx.addCheckRow(tr("leftLabels"), !!s.gannLeftLabels, (v) => { s.gannLeftLabels = v; });
    ctx.addCheckRow(tr("rightLabels"), s.gannRightLabels !== false, (v) => { s.gannRightLabels = v; });
    addBgSliderRow("gannPriceBg", "gannPriceBgOpacity", true);

    const sep = document.createElement("div");
    sep.style.cssText = "height:1px;background:#2b2e38;margin:6px 0;";
    ctx.body.appendChild(sep);

    addSec(tr("gannTimeLevels"));
    addLevelGrid("gannTimeLevels", "gannTimeColors", "gannTimePool");
    ctx.addCheckRow(tr("topLabels"), !!s.gannTopLabels, (v) => { s.gannTopLabels = v; });
    ctx.addCheckRow(tr("bottomLabels"), s.gannBottomLabels !== false, (v) => { s.gannBottomLabels = v; });
    addBgSliderRow("gannTimeBg", "gannTimeBgOpacity", false);

    const sep2 = document.createElement("div");
    sep2.style.cssText = "height:1px;background:#2b2e38;margin:6px 0;";
    ctx.body.appendChild(sep2);

    ctx.addRow(tr("useOneColor"), (ctrl) => {
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = !!s.gannOneColor;
      cb.onchange = () => { s.gannOneColor = cb.checked; };
      ctrl.appendChild(cb);
      ctx.addColorInput(ctrl, s.gannOneColorVal || s.color || state.config.color, undefined, (c) => {
        s.gannOneColorVal = c;
        s.gannOneColor = true;
        cb.checked = true;
      });
    });

    ctx.addRow(tr("anglesLabel"), (ctrl) => {
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "tvd-checkbox";
      cb.checked = s.gannAngles !== false;
      cb.onchange = () => { s.gannAngles = cb.checked; };
      ctrl.appendChild(cb);
      ctx.addColorInput(ctrl, s.gannAnglesColor || s.color || state.config.color, undefined, (c) => {
        s.gannAnglesColor = c;
      });
    });

    ctx.addCheckRow(tr("reverseLabel"), !!s.gannReverse, (v) => { s.gannReverse = v; });
  }

  for (const t of ["fibo", "fibext", "fibchannel", "fibfan", "fibarcs", "fibcircles", "fibwedge", "fibtimeext", "pitchfan"]) {
    SHAPE_STYLE_PANELS[t] = renderFibPanel;
  }
  SHAPE_STYLE_PANELS.fibspiral = (ctx, s) => {
    ctx.addBorderOrLineRow(false);
    ctx.addCheckRow(tr("counterclockwiseLabel"), !!s.counterclockwise, (v) => { s.counterclockwise = v; });
  };
  for (const t of ["gannbox", "gannfixed", "gannsquare", "gannfan"]) {
    SHAPE_STYLE_PANELS[t] = renderGannBoxPanel;
  }
