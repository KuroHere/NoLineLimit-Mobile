  function renderGeometryPanel(ctx, s, target) {
    ctx.addBorderOrLineRow(true);
    if (s.tool === "box") {
      ctx.addExtendRow();
    }
    ctx.addBackgroundRow();
    if (s.tool === "box") {
      ctx.addRow(tr("middleLineLabel"), (ctrl) => {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "tvd-checkbox";
        cb.checked = target.showMidline !== false;
        cb.onchange = () => { target.showMidline = cb.checked; };
        ctrl.appendChild(cb);
        ctx.addColorInput(ctrl, target.midlineColor || target.color || state.config.color, target.midlineOpacity ?? 1, (c, op) => {
          target.midlineColor = c;
          target.midlineOpacity = op;
        });
        addLineWidthPicker(ctrl, target.midlineWidth || 1, (w) => { target.midlineWidth = w; });
        addLineStylePicker(ctrl, target.midlineStyle || "dash", (st) => { target.midlineStyle = st; });
      });
    }
  }

  for (const t of ["box", "circle", "ellipse", "triangle", "xabcd", "cypher", "abcd", "headshoulders", "threedrives", "timecycles"]) {
    SHAPE_STYLE_PANELS[t] = renderGeometryPanel;
  }
  for (const t of ["elliott12345", "elliottabc", "elliottabcde", "elliottwxy", "elliottwxyxz", "sineline", "cyclic", "path", "brush", "highlighter"]) {
    SHAPE_STYLE_PANELS[t] = (ctx) => ctx.addBorderOrLineRow(false);
  }
  for (const t of ["textnote", "pricenote", "callout"]) {
    SHAPE_STYLE_PANELS[t] = (ctx) => {
      ctx.addBorderOrLineRow(false);
      ctx.addBackgroundRow();
    };
  }
  for (const t of ["note", "comment", "pricelabel", "signpost", "flag"]) {
    SHAPE_STYLE_PANELS[t] = (ctx, s, target) => {
      ctx.addRow(tr("colorLabel"), (ctrl) => {
        ctx.addColorInput(ctrl, target.color || state.config.color, target.lineOpacity ?? 1, (c, op) => {
          target.color = c;
          target.lineOpacity = op;
        });
      });
      if (t !== "flag") ctx.addBackgroundRow();
    };
  }
  SHAPE_STYLE_PANELS.table = (ctx, s, target) => {
    ctx.addBorderOrLineRow(true);
    ctx.addBackgroundRow();
  };
