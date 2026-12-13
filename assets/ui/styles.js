  const styleEl = document.createElement("style");
  styleEl.id = "tv-draw-styles";
  styleEl.textContent = `
    :root,
    :root[data-tvd-theme="dark"],
    :root.theme-light[data-tvd-theme="dark"] {
      --tvd-bg-bar: rgba(26, 28, 34, 0.82);
      --tvd-bg-popover: rgba(28, 30, 36, 0.88);
      --tvd-bg-modal: rgba(28, 30, 36, 0.86);
      --tvd-bg-sidebar: rgba(18, 20, 24, 0.55);
      --tvd-bg-input: #25272d;
      --tvd-bg-seg: #252525;
      --tvd-bg-seg-active: #363636;
      --tvd-bg-kbd: #24262c;
      --tvd-bg-hover: #2e2e2e;
      --tvd-bg-menu-hover: #2a2e39;
      --tvd-bg-nav-hover: #25272d;
      --tvd-bg-nav-active: #2c2f36;
      --tvd-bg-prop-hover: rgba(255, 255, 255, 0.08);
      --tvd-border: rgba(255, 255, 255, 0.09);
      --tvd-border-strong: rgba(255, 255, 255, 0.14);
      --tvd-border-input: #3c3f48;
      --tvd-border-hover: #5b5f6d;
      --tvd-border-kbd: #383b44;
      --tvd-sep: #2a2e39;
      --tvd-text: #d1d4dc;
      --tvd-text-strong: #f0f3fa;
      --tvd-text-btn: #b2b5be;
      --tvd-text-nav: #9598a1;
      --tvd-text-muted: #787b86;
      --tvd-btn-pri-bg: #f0f3fa;
      --tvd-btn-pri-fg: #131722;
      --tvd-btn-pri-hover: #ffffff;
      --tvd-accent: #2962ff;
      --tvd-accent-soft: rgba(41, 98, 255, 0.22);
      --tvd-danger: #f23645;
      --tvd-danger-soft: rgba(242, 54, 69, 0.18);
      --tvd-shadow-bar: 0 10px 30px rgba(0, 0, 0, 0.55);
      --tvd-shadow-popover: 0 14px 38px rgba(0, 0, 0, 0.68);
      --tvd-shadow-modal: 0 24px 64px rgba(0, 0, 0, 0.72);
    }
    :root.theme-light,
    :root[data-tvd-theme="light"] {
      --tvd-bg-bar: rgba(255, 255, 255, 0.84);
      --tvd-bg-popover: rgba(255, 255, 255, 0.90);
      --tvd-bg-modal: rgba(255, 255, 255, 0.88);
      --tvd-bg-sidebar: rgba(248, 249, 253, 0.9);
      --tvd-bg-input: #f8f9fd;
      --tvd-bg-seg: #f0f3fa;
      --tvd-bg-seg-active: #e0e3eb;
      --tvd-bg-kbd: #f0f3fa;
      --tvd-bg-hover: #f0f3fa;
      --tvd-bg-menu-hover: #f0f3fa;
      --tvd-bg-nav-hover: #f0f3fa;
      --tvd-bg-nav-active: #e0e3eb;
      --tvd-bg-prop-hover: rgba(19, 23, 34, 0.06);
      --tvd-border: rgba(19, 23, 34, 0.1);
      --tvd-border-strong: rgba(19, 23, 34, 0.16);
      --tvd-border-input: #d1d4dc;
      --tvd-border-hover: #9598a1;
      --tvd-border-kbd: #d1d4dc;
      --tvd-sep: #e0e3eb;
      --tvd-text: #131722;
      --tvd-text-strong: #131722;
      --tvd-text-btn: #434651;
      --tvd-text-nav: #434651;
      --tvd-text-muted: #787b86;
      --tvd-btn-pri-bg: #131722;
      --tvd-btn-pri-fg: #ffffff;
      --tvd-btn-pri-hover: #2a2e39;
      --tvd-shadow-bar: 0 8px 24px rgba(19, 23, 34, 0.12);
      --tvd-shadow-popover: 0 12px 32px rgba(19, 23, 34, 0.16);
      --tvd-shadow-modal: 0 20px 50px rgba(19, 23, 34, 0.2);
    }
    #tv-draw-status, #tv-draw-propbar, #tv-draw-popover, #tv-draw-modal {
      font-family: -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, "Segoe UI", sans-serif;
      color: var(--tvd-text);
      box-sizing: border-box;
      user-select: none;
    }
    #tv-draw-status *, #tv-draw-propbar *, #tv-draw-popover *, #tv-draw-modal * {
      box-sizing: border-box;
      font-family: inherit;
    }
    @keyframes tvdFadeScaleIn {
      from { opacity: 0; transform: translateY(-4px) scale(0.97); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .tvd-bar {
      position: fixed;
      z-index: 99998;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      background: var(--tvd-bg-bar);
      backdrop-filter: blur(18px) saturate(140%);
      -webkit-backdrop-filter: blur(18px) saturate(140%);
      border: 1px solid var(--tvd-border);
      border-radius: 10px;
      box-shadow: var(--tvd-shadow-bar);
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    #tv-draw-propbar, #tv-draw-favbar {
      animation: tvdFadeScaleIn 0.15s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #tv-draw-favbar .tvd-btn {
      width: 30px;
      height: 30px;
    }
    #tv-draw-favbar .tvd-sep {
      height: 20px;
      opacity: 0.55;
    }
    #tv-draw-favbar .tvd-btn.tvd-fav-dragging {
      opacity: 0.75;
      transform: scale(1.08);
      cursor: grabbing;
      background: var(--tvd-bg-hover);
    }
    @keyframes tvdCaretBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .tvd-fake-caret {
      display: inline-block;
      width: 1.5px;
      height: 1.1em;
      vertical-align: text-bottom;
      margin-left: 1px;
      animation: tvdCaretBlink 1s step-end infinite;
    }
    .tvd-drag {
      cursor: grab;
      padding: 4px 3px;
      color: #787b86;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .tvd-drag:active { cursor: grabbing; }
    .tvd-sep {
      width: 1px;
      height: 18px;
      background: var(--tvd-sep);
      margin: 0 2px;
    }
    .tvd-btn {
      background: transparent;
      border: none;
      color: var(--tvd-text-btn);
      width: 26px;
      height: 26px;
      border-radius: 4px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      transition: background 0.1s, color 0.1s;
    }
    .tvd-btn:hover { background: var(--tvd-bg-hover); color: var(--tvd-text); }
    .tvd-btn.active { background: var(--tvd-accent-soft); color: var(--tvd-accent); }
    .tvd-btn.danger:hover { background: var(--tvd-danger-soft); color: var(--tvd-danger); }
    .tvd-pill-text {
      font-size: 11px;
      font-weight: 600;
      color: var(--tvd-text);
      padding: 0 4px;
      white-space: nowrap;
    }
    .tvd-pill-sub {
      color: var(--tvd-text-muted);
      font-weight: 500;
    }
    .tvd-prop-btn {
      background: transparent;
      border: none;
      color: var(--tvd-text);
      height: 30px;
      padding: 0 8px;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 13px;
    }
    .tvd-prop-btn:hover { background: var(--tvd-bg-prop-hover); }
    .tvd-swatch {
      width: 16px;
      height: 16px;
      border-radius: 4px;
      border: 1px solid var(--tvd-border-strong);
      display: inline-block;
    }
    .tvd-inline-ta::placeholder {
      color: currentColor;
      opacity: 0.72;
    }
    .tvd-popover {
      position: fixed;
      z-index: 100025;
      background: var(--tvd-bg-popover);
      backdrop-filter: blur(18px) saturate(140%);
      -webkit-backdrop-filter: blur(18px) saturate(140%);
      border: 1px solid var(--tvd-border);
      border-radius: 12px;
      padding: 12px;
      box-shadow: var(--tvd-shadow-popover);
      display: none;
      animation: tvdFadeScaleIn 0.13s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .tvd-color-grid {
      display: grid;
      grid-template-columns: repeat(10, 18px);
      gap: 4px;
    }
    .tvd-color-cell {
      width: 18px;
      height: 18px;
      border-radius: 3px;
      border: 1px solid rgba(255,255,255,0.1);
      cursor: pointer;
      padding: 0;
    }
    .tvd-color-cell:hover { transform: scale(1.15); border-color: #ffffff; }
    .tvd-color-cell.selected { outline: 2px solid #2962ff; outline-offset: 1px; }
    .tvd-menu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 10px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      color: var(--tvd-text);
      min-width: 120px;
    }
    .tvd-menu-item:hover, .tvd-menu-item.active { background: var(--tvd-bg-menu-hover); }
    .tvd-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 100010;
      background: rgba(0, 0, 0, 0.45);
      display: none;
      align-items: center;
      justify-content: center;
    }
    .tvd-modal {
      width: 480px;
      max-width: 94vw;
      background: var(--tvd-bg-modal);
      backdrop-filter: blur(20px) saturate(140%);
      -webkit-backdrop-filter: blur(20px) saturate(140%);
      border: 1px solid var(--tvd-border);
      border-radius: 14px;
      box-shadow: var(--tvd-shadow-modal);
      overflow: hidden;
      animation: tvdFadeScaleIn 0.16s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .tvd-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 20px 10px;
      cursor: grab;
      user-select: none;
    }
    .tvd-modal-header:active {
      cursor: grabbing;
    }
    .tvd-modal-title-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex: 1;
    }
    .tvd-modal-title {
      font-size: 16px;
      font-weight: 600;
      color: var(--tvd-text-strong);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tvd-rename-btn {
      width: 24px;
      height: 24px;
      border: none;
      border-radius: 5px;
      background: transparent;
      color: var(--tvd-text-muted);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      flex-shrink: 0;
    }
    .tvd-rename-btn:hover {
      background: var(--tvd-bg-menu-hover);
      color: var(--tvd-text-strong);
    }
    .tvd-title-input {
      background: var(--tvd-bg-input);
      border: 1px solid var(--tvd-accent);
      border-radius: 6px;
      color: var(--tvd-text-strong);
      font-size: 15px;
      font-weight: 600;
      padding: 3px 8px;
      outline: none;
      width: 220px;
      max-width: 100%;
    }
    .tvd-tpl-divider {
      height: 1px;
      background: var(--tvd-sep);
      margin: 5px 0;
    }
    .tvd-tpl-list {
      max-height: min(220px, 42vh);
      overflow-y: auto;
      overscroll-behavior: contain;
      padding-right: 2px;
      scrollbar-width: thin;
      scrollbar-color: rgba(134, 137, 147, 0.45) transparent;
    }
    .tvd-tpl-list::-webkit-scrollbar {
      width: 5px;
    }
    .tvd-tpl-list::-webkit-scrollbar-track {
      background: transparent;
    }
    .tvd-tpl-list::-webkit-scrollbar-thumb {
      background: rgba(134, 137, 147, 0.45);
      border-radius: 999px;
    }
    .tvd-tpl-list::-webkit-scrollbar-thumb:hover {
      background: rgba(134, 137, 147, 0.75);
    }
    .tvd-tpl-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .tvd-tpl-actions {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      opacity: 0.7;
      flex-shrink: 0;
    }
    .tvd-menu-item:hover .tvd-tpl-actions {
      opacity: 1;
    }
    .tvd-tpl-icon-btn {
      width: 20px;
      height: 20px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--tvd-text-muted);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      font-size: 11px;
    }
    .tvd-tpl-icon-btn:hover {
      background: var(--tvd-bg-menu-hover);
      color: var(--tvd-text);
    }
    .tvd-tabs {
      display: flex;
      gap: 22px;
      padding: 0 20px;
      border-bottom: 1px solid var(--tvd-sep);
    }
    .tvd-tab {
      background: transparent;
      border: none;
      color: var(--tvd-text-muted);
      font-size: 13px;
      font-weight: 600;
      padding: 8px 2px 10px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
    }
    .tvd-tab:hover { color: var(--tvd-text); }
    .tvd-tab.active { color: var(--tvd-text-strong); border-bottom-color: var(--tvd-text-strong); }
    .tvd-modal-body {
      padding: 18px 20px;
      max-height: 70vh;
      overflow-x: hidden;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 13px;
    }
    .tvd-logo-btn {
      width: 34px;
      height: 34px;
      padding: 0;
      border: none;
      border-radius: 9px;
      background: linear-gradient(145deg, #252525, #181818);
      color: #f0f3fa;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .tvd-logo-btn:hover {
      background: linear-gradient(145deg, #2e2e2e, #202020);
    }
    .tvd-modal-wide {
      width: 660px;
      max-width: 95vw;
    }
    .tvd-split {
      display: flex;
      height: 430px;
      max-height: 72vh;
    }
    .tvd-sidebar {
      width: 184px;
      flex-shrink: 0;
      border-right: 1px solid var(--tvd-border);
      padding: 12px 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      background: var(--tvd-bg-sidebar);
    }
    .tvd-nav-item {
      background: transparent;
      border: none;
      color: var(--tvd-text-nav);
      padding: 9px 11px;
      border-radius: 7px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 10px;
      text-align: left;
    }
    .tvd-nav-item:hover {
      background: var(--tvd-bg-nav-hover);
      color: var(--tvd-text-strong);
    }
    .tvd-nav-item.active {
      background: var(--tvd-bg-nav-active);
      color: var(--tvd-text-strong);
      font-weight: 600;
    }
    .tvd-content {
      flex: 1;
      min-width: 0;
      padding: 16px 22px;
      overflow-x: hidden;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 13px;
    }
    .tvd-kbd {
      background: var(--tvd-bg-kbd);
      border: 1px solid var(--tvd-border-kbd);
      box-shadow: inset 0 -1px 0 var(--tvd-border);
      border-radius: 6px;
      color: var(--tvd-text);
      padding: 5px 10px;
      font-size: 11px;
      font-family: monospace;
      cursor: pointer;
      min-width: 98px;
      text-align: center;
    }
    .tvd-kbd:hover {
      border-color: var(--tvd-border-hover);
      color: var(--tvd-text-strong);
    }
    .tvd-kbd.recording {
      border-color: var(--tvd-accent);
      background: var(--tvd-accent-soft);
      color: var(--tvd-accent);
    }
    .tvd-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 32px;
    }
    .tvd-row-label {
      color: var(--tvd-text);
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 0 0 144px;
      font-size: 13px;
    }
    .tvd-row-ctrl {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .tvd-input, .tvd-icon-select {
      background: var(--tvd-bg-input);
      border: 1px solid var(--tvd-border-input);
      border-radius: 6px;
      color: var(--tvd-text-strong);
      height: 30px;
      min-width: 0;
      padding: 0 9px;
      font-size: 12px;
      outline: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .tvd-icon-select {
      cursor: pointer;
      justify-content: space-between;
    }
    .tvd-input:hover, .tvd-select:hover, .tvd-icon-select:hover {
      border-color: var(--tvd-border-hover);
    }
    .tvd-input:focus, .tvd-select:focus, .tvd-icon-select:focus {
      border-color: var(--tvd-accent);
    }
    .tvd-seg-btn {
      background: var(--tvd-bg-seg);
      border: 1px solid var(--tvd-border-input);
      border-radius: 6px;
      color: var(--tvd-text-btn);
      height: 28px;
      padding: 0 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    .tvd-seg-btn:hover { background: var(--tvd-bg-hover); color: var(--tvd-text-strong); }
    .tvd-seg-btn.active { background: var(--tvd-bg-seg-active); border-color: var(--tvd-border-hover); color: var(--tvd-text-strong); }
    .tvd-swatch-btn {
      width: 32px;
      height: 30px;
      border: 1px solid var(--tvd-border-input);
      border-radius: 7px;
      background: var(--tvd-bg-input);
      padding: 3px;
      overflow: hidden;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .tvd-swatch-btn .tvd-swatch {
      border: none;
      border-radius: 4px;
      display: block;
    }
    .tvd-swatch-btn:hover { border-color: var(--tvd-border-hover); }
    .tvd-modal-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 18px;
      border-top: 1px solid var(--tvd-sep);
    }
    .tvd-btn-sec {
      background: transparent;
      border: 1px solid var(--tvd-border-input);
      color: var(--tvd-text-strong);
      border-radius: 6px;
      padding: 7px 16px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .tvd-btn-sec:hover { background: var(--tvd-bg-menu-hover); }
    .tvd-btn-pri {
      background: var(--tvd-btn-pri-bg);
      border: 1px solid var(--tvd-btn-pri-bg);
      color: var(--tvd-btn-pri-fg);
      border-radius: 6px;
      padding: 7px 18px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .tvd-btn-pri:hover { background: var(--tvd-btn-pri-hover); }
    .tvd-checkbox {
      -webkit-appearance: none;
      appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 4px;
      border: 1.5px solid #6b707d;
      background: transparent;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      position: relative;
      transition: background 0.12s, border-color 0.12s;
    }
    .tvd-checkbox:hover { border-color: #9ba0ad; }
    .tvd-checkbox:checked {
      background: #f0f3fa;
      border-color: #f0f3fa;
    }
    .tvd-checkbox:checked::after {
      content: "";
      width: 4px;
      height: 8px;
      border: solid #14161b;
      border-width: 0 2px 2px 0;
      transform: rotate(45deg) translate(-0.5px, -0.5px);
    }
    .tvd-alpha-slider {
      -webkit-appearance: none;
      appearance: none;
      flex: 1;
      max-width: 185px;
      height: 10px;
      border-radius: 999px;
      outline: none;
      cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background-color: #1f222a;
      background-image:
        linear-gradient(to right, rgba(41, 98, 255, 0), var(--tvd-alpha-color, #2962ff)),
        linear-gradient(45deg, #2d313b 25%, transparent 25%),
        linear-gradient(-45deg, #2d313b 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, #2d313b 75%),
        linear-gradient(-45deg, transparent 75%, #2d313b 75%);
      background-size: 100% 100%, 8px 8px, 8px 8px, 8px 8px, 8px 8px;
      background-position: 0 0, 0 0, 0 4px, 4px -4px, -4px 0;
    }
    .tvd-alpha-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #181a20;
      border: 2px solid #d1d4dc;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
      cursor: pointer;
      transition: transform 0.1s ease, border-color 0.1s ease;
    }
    .tvd-alpha-slider::-webkit-slider-thumb:hover {
      transform: scale(1.1);
      border-color: #ffffff;
    }
    .tvd-help {
      width: 15px;
      height: 15px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.22);
      background: rgba(255, 255, 255, 0.04);
      color: #868993;
      font-size: 10px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: help;
      flex-shrink: 0;
      transition: background 0.14s, color 0.14s, border-color 0.14s;
    }
    .tvd-help:hover {
      background: rgba(41, 98, 255, 0.2);
      border-color: #2962ff;
      color: #f0f3fa;
    }
    .tvd-tooltip {
      position: fixed;
      z-index: 100040;
      max-width: 280px;
      padding: 6px 10px;
      border-radius: 8px;
      background: var(--tvd-bg-popover);
      backdrop-filter: blur(14px) saturate(140%);
      -webkit-backdrop-filter: blur(14px) saturate(140%);
      border: 1px solid var(--tvd-border);
      box-shadow: var(--tvd-shadow-popover);
      color: var(--tvd-text-strong);
      font-size: 11.5px;
      font-weight: 500;
      line-height: 1.4;
      pointer-events: none;
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      white-space: normal;
      overflow-wrap: anywhere;
      animation: tvdFadeScaleIn 0.12s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .tvd-tooltip-kbd {
      display: inline-flex;
      align-items: center;
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--tvd-bg-kbd);
      border: 1px solid var(--tvd-border-kbd);
      color: var(--tvd-text-muted);
      font-size: 10px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-weight: 600;
    }
    html.tvd-mobile #tv-draw-tooltip,
    html.tvd-mobile #tv-draw-propbar {
      display: none !important;
    }
    html.tvd-mobile .tvd-bar {
      max-width: calc(100vw - 16px);
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    html.tvd-mobile .tvd-bar::-webkit-scrollbar {
      display: none;
    }
    html.tvd-mobile #tv-draw-propbar,
    html.tvd-mobile #tv-draw-replaybar {
      padding: 6px 8px;
      gap: 4px;
      border-radius: 12px;
    }
    html.tvd-mobile #tv-draw-propbar .tvd-btn,
    html.tvd-mobile #tv-draw-replaybar .tvd-btn {
      width: 36px;
      height: 36px;
      flex-shrink: 0;
      border-radius: 8px;
    }
    html.tvd-mobile #tv-draw-propbar .tvd-prop-btn,
    html.tvd-mobile #tv-draw-replaybar .tvd-prop-btn {
      height: 36px;
      padding: 0 10px;
      flex-shrink: 0;
      border-radius: 8px;
      font-size: 13px;
    }
    html.tvd-mobile .tvd-drag {
      padding: 8px 4px;
      flex-shrink: 0;
      touch-action: none;
    }
    html.tvd-mobile .tvd-popover {
      max-width: calc(100vw - 16px);
      max-height: 62vh;
      overflow-y: auto;
      padding: 14px;
      border-radius: 14px;
    }
    html.tvd-mobile .tvd-color-grid {
      grid-template-columns: repeat(8, 28px);
      gap: 6px;
    }
    html.tvd-mobile .tvd-color-cell {
      width: 28px;
      height: 28px;
      border-radius: 6px;
    }
    html.tvd-mobile .tvd-menu-item {
      min-height: 40px;
      padding: 8px 12px;
      font-size: 14px;
      border-radius: 8px;
    }
    html.tvd-mobile .tvd-alpha-slider {
      height: 16px;
    }
    html.tvd-mobile .tvd-alpha-slider::-webkit-slider-thumb {
      width: 22px;
      height: 22px;
    }
    @media (max-width: 680px) {
      .tvd-modal,
      .tvd-modal-wide {
        width: calc(100vw - 16px);
        max-width: 520px;
        max-height: 84vh;
        border-radius: 16px;
      }
      .tvd-modal-header {
        padding: 14px 16px 10px;
      }
      .tvd-tabs {
        overflow-x: auto;
        gap: 16px;
        padding: 0 16px;
        scrollbar-width: none;
      }
      .tvd-tabs::-webkit-scrollbar {
        display: none;
      }
      .tvd-tab {
        flex-shrink: 0;
        white-space: nowrap;
        padding: 10px 2px 12px;
        font-size: 14px;
      }
      .tvd-modal-body {
        padding: 14px 16px;
        max-height: calc(84vh - 130px);
        font-size: 14px;
      }
      .tvd-split {
        flex-direction: column;
        height: auto;
        max-height: calc(84vh - 120px);
      }
      .tvd-sidebar {
        width: 100%;
        flex-direction: row;
        overflow-x: auto;
        border-right: none;
        border-bottom: 1px solid var(--tvd-border);
        padding: 8px 12px;
        gap: 6px;
        scrollbar-width: none;
      }
      .tvd-sidebar::-webkit-scrollbar {
        display: none;
      }
      .tvd-nav-item {
        flex-shrink: 0;
        white-space: nowrap;
        padding: 8px 12px;
      }
      .tvd-content {
        padding: 14px 16px;
        font-size: 14px;
      }
      .tvd-modal-backdrop {
        align-items: flex-start !important;
        padding: 16px 8px 124px 8px !important;
      }
      .tvd-modal,
      .tvd-modal-wide {
        max-height: calc(100vh - 144px) !important;
        width: 100% !important;
        max-width: 100% !important;
      }
      .tvd-tabs {
        overflow-x: auto;
        scrollbar-width: none;
      }
      .tvd-tabs::-webkit-scrollbar {
        display: none;
      }
      .tvd-tab {
        flex-shrink: 0;
        white-space: nowrap;
      }
      .tvd-row {
        flex-wrap: wrap;
        gap: 8px;
        min-height: 40px;
      }
      .tvd-row-label {
        flex: 1 1 115px;
        min-width: 100px;
        font-size: 14px;
      }
      .tvd-row-ctrl {
        flex: 1 1 180px;
        flex-wrap: wrap;
        gap: 6px;
        max-width: 100%;
      }
      .tvd-input {
        min-width: 80px;
        flex: 1 1 80px;
      }
      .tvd-input,
      .tvd-icon-select,
      .tvd-seg-btn {
        height: 38px;
        font-size: 14px;
      }
      .tvd-icon-select,
      .tvd-seg-btn {
        flex-shrink: 0;
      }
      .tvd-swatch-btn {
        width: 38px;
        min-width: 38px;
        height: 38px;
        flex-shrink: 0;
      }
      .tvd-checkbox {
        width: 20px;
        height: 20px;
      }
      .tvd-btn-sec,
      .tvd-btn-pri {
        min-height: 40px;
        padding: 8px 14px;
        font-size: 13.5px;
      }
      .tvd-help {
        width: 22px;
        height: 22px;
        font-size: 12px;
      }
    }
  `;
  if (window.__TV_DRAW_MOBILE__) {
    document.documentElement.classList.add("tvd-mobile");
  }
  document.head.appendChild(styleEl);

  function tvIcon(selectors, fallbackPaths, size = 18) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      const svg = el ? (el.tagName === "svg" ? el : el.querySelector("svg")) : null;
      if (svg) {
        const clone = svg.cloneNode(true);
        clone.setAttribute("width", String(size));
        clone.setAttribute("height", String(size));
        clone.style.display = "block";
        return clone.outerHTML;
      }
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${fallbackPaths}</svg>`;
  }

  const ICONS = {
    logo: `<svg width="22" height="22" viewBox="0 0 28 28" fill="none"><defs><linearGradient id="nllg" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect x="2" y="2" width="24" height="24" rx="7" fill="url(#nllg)"/><path d="M7.5 19.5L11.5 11.5L16 16.5L20.5 8.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.5" cy="19.5" r="2.1" fill="#1d4ed8" stroke="#ffffff" stroke-width="1.3"/><circle cx="11.5" cy="11.5" r="2" fill="#1d4ed8" stroke="#ffffff" stroke-width="1.3"/><circle cx="16" cy="16.5" r="2" fill="#1d4ed8" stroke="#ffffff" stroke-width="1.3"/><circle cx="20.5" cy="8.5" r="2.1" fill="#1d4ed8" stroke="#ffffff" stroke-width="1.3"/></svg>`,
    drag: `<svg width="13" height="13" viewBox="0 0 28 28" fill="currentColor"><circle cx="11" cy="8" r="1.4"/><circle cx="17" cy="8" r="1.4"/><circle cx="11" cy="14" r="1.4"/><circle cx="17" cy="14" r="1.4"/><circle cx="11" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>`,
    template: `<svg width="18" height="18" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5" y="5" width="7" height="7" rx="1"/><rect x="16" y="5" width="7" height="7" rx="1"/><rect x="5" y="16" width="7" height="7" rx="1"/><path d="M19.5 16v7M16 19.5h7"/></svg>`,
    pencil: `<svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M17.5 6.5l4 4-11 11H6.5v-4l11-11z"/></svg>`,
    bucket: `<svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 5l9 9-7 7-9-9 7-7z"/><path d="M22 18c0 2-1.5 3.5-1.5 3.5S19 20 19 18a1.5 1.5 0 013 0z"/></svg>`,
    textBtn: `<svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M7 7h14M14 7v13M10 20h8"/></svg>`,
    lock: tvIcon(['[data-name="lock-all-drawings"] svg', '[aria-label*="Lock"] svg'], `<rect x="7" y="13" width="14" height="9" rx="1.5"/><path d="M10 13V9a4 4 0 018 0v4"/>`),
    undo: tvIcon(['[data-name="undo"] svg', '[aria-label*="Undo"] svg'], `<path d="M9 11H5V7"/><path d="M5 11a9 9 0 111.5 9.5"/>`),
    trash: tvIcon(['[data-name="remove-all-drawings"] svg', '[aria-label*="Remove"] svg'], `<polyline points="6 8 22 8"/><path d="M10 8V5h8v3"/><path d="M8 8l1 14h10l1-14"/>`),
    star: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><polygon points="12 2.5 14.9 8.6 21.5 9.5 16.7 14.1 17.9 20.7 12 17.5 6.1 20.7 7.3 14.1 2.5 9.5 9.1 8.6"/></svg>`,
    camera: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 6L10 4h4l1.5 2H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h3.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>`,
    settings: `<svg width="18" height="18" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><polygon points="14,4 22.5,9 22.5,19 14,24 5.5,19 5.5,9"/><circle cx="14" cy="14" r="3.2"/></svg>`,
    clone: `<svg width="16" height="16" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="9" y="9" width="12" height="12" rx="1.5"/><path d="M7 19H6a1.5 1.5 0 01-1.5-1.5V6A1.5 1.5 0 016 4.5h11.5A1.5 1.5 0 0119 6v1"/></svg>`,
    more: `<svg width="17" height="17" viewBox="0 0 28 28" fill="currentColor"><circle cx="8" cy="14" r="1.4"/><circle cx="14" cy="14" r="1.4"/><circle cx="20" cy="14" r="1.4"/></svg>`,
    close: `<svg width="15" height="15" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="7" y1="7" x2="21" y2="21"/><line x1="21" y1="7" x2="7" y2="21"/></svg>`,
  };

  const TOOL_GROUPS = [
    { key: "grpLines", tools: ["trend", "ray", "infoline", "ext", "trendangle", "hline", "hray", "vline", "cross", "channel", "flatchannel", "disjointchannel", "regression", "pitchfork", "schiff", "modschiff", "inside"] },
    { key: "grpFibGann", tools: ["fibo", "fibext", "fibchannel", "fibfan", "fibarcs", "fibcircles", "fibspiral", "fibwedge", "fibtimeext", "pitchfan", "fibtime", "gannbox", "gannfixed", "gannsquare", "gannfan", "cyclic", "timecycles", "sineline"] },
    { key: "grpShapes", tools: ["box", "rotatedrect", "circle", "ellipse", "triangle", "arc", "curve", "doublecurve", "sector", "path", "polyline", "brush", "highlighter", "xabcd", "cypher", "abcd", "headshoulders", "threedrives", "elliott12345", "elliottabc", "elliottabcde", "elliottwxy", "elliottwxyxz"] },
    { key: "grpTrading", tools: ["long", "short", "forecast", "anchoredvwap", "frvp", "anchoredvp", "barspattern", "ghostfeed", "measure", "daterange", "datepricerange"] },
    { key: "grpAnnotation", tools: ["text", "textnote", "pricenote", "note", "table", "callout", "comment", "pricelabel", "signpost", "flag", "arrow", "arrowup", "arrowdown", "eraser"] },
  ];

  function getToolIconSvg(toolId) {
    const map = {
      trend: [['[data-name*="TrendLine" i] svg', '[aria-label*="Trend line" i] svg', '[aria-label*="Trendline" i] svg'], `<line x1="8.4" y1="19.6" x2="19.6" y2="8.4"/><circle cx="7" cy="21" r="2"/><circle cx="21" cy="7" r="2"/>`],
      ray: [['[data-name*="LineToolRay" i] svg', '[aria-label="Ray" i] svg'], `<circle cx="7" cy="21" r="2"/><line x1="8.5" y1="19.5" x2="22" y2="6"/><circle cx="14.5" cy="13.5" r="2"/>`],
      infoline: [['[data-name*="InfoLine" i] svg', '[aria-label*="Info line" i] svg'], `<line x1="6.5" y1="19.5" x2="21.5" y2="8.5"/><circle cx="6.5" cy="19.5" r="1.8"/><circle cx="21.5" cy="8.5" r="1.8"/><rect x="11" y="6" width="6" height="4" rx="1"/>`],
      ext: [['[data-name*="Extended" i] svg', '[aria-label*="Extended line" i] svg'], `<line x1="4.5" y1="22.5" x2="23.5" y2="5.5"/><circle cx="10" cy="17.5" r="2"/><circle cx="18" cy="10.5" r="2"/>`],
      trendangle: [['[data-name*="TrendAngle" i] svg', '[aria-label*="Trend angle" i] svg'], `<line x1="7" y1="21" x2="23" y2="21"/><line x1="8.4" y1="19.6" x2="20" y2="8"/><circle cx="7" cy="21" r="2"/><circle cx="20" cy="8" r="2"/><path d="M14 21a7 7 0 00-2-5"/>`],
      hline: [['[data-name*="HorzLine" i] svg', '[aria-label*="Horizontal line" i] svg'], `<line x1="4" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="24" y2="14"/><circle cx="14" cy="14" r="2"/>`],
      hray: [['[data-name*="HorzRay" i] svg', '[aria-label*="Horizontal ray" i] svg'], `<circle cx="7" cy="14" r="2"/><line x1="9" y1="14" x2="23.5" y2="14"/>`],
      vline: [['[data-name*="VertLine" i] svg', '[aria-label*="Vertical line" i] svg'], `<line x1="14" y1="4" x2="14" y2="12"/><line x1="14" y1="16" x2="14" y2="24"/><circle cx="14" cy="14" r="2"/>`],
      cross: [['[data-name*="CrossLine" i] svg', '[aria-label*="Crossline" i] svg'], `<line x1="4" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="24" y2="14"/><line x1="14" y1="4" x2="14" y2="12"/><line x1="14" y1="16" x2="14" y2="24"/><circle cx="14" cy="14" r="2"/>`],
      channel: [['[data-name*="ParallelChannel" i] svg', '[aria-label*="Parallel channel" i] svg'], `<line x1="8" y1="16" x2="19" y2="6"/><line x1="9" y1="22" x2="20" y2="12"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="20.5" cy="5" r="1.8"/><circle cx="12.5" cy="19" r="1.8"/>`],
      flatchannel: [['[data-name*="FlatBottom" i] svg', '[aria-label*="Flat top" i] svg'], `<line x1="6" y1="9" x2="22" y2="13"/><line x1="6" y1="20" x2="22" y2="20"/><circle cx="6" cy="9" r="1.7"/><circle cx="22" cy="13" r="1.7"/><circle cx="14" cy="20" r="1.7"/>`],
      disjointchannel: [['[data-name*="DisjointAngle" i] svg', '[aria-label*="Disjoint channel" i] svg'], `<line x1="6" y1="10" x2="22" y2="6"/><line x1="6" y1="18" x2="22" y2="22"/><circle cx="6" cy="10" r="1.7"/><circle cx="22" cy="6" r="1.7"/><circle cx="14" cy="20" r="1.7"/>`],
      regression: [['[data-name*="RegressionTrend" i] svg', '[aria-label*="Regression trend" i] svg'], `<line x1="5" y1="14" x2="23" y2="7"/><line x1="5" y1="21" x2="23" y2="14"/><line x1="5" y1="17.5" x2="23" y2="10.5" stroke-dasharray="2 2"/>`],
      pitchfork: [['[data-name*="Pitchfork" i] svg', '[aria-label="Pitchfork" i] svg'], `<line x1="6" y1="22" x2="21" y2="7"/><line x1="10" y1="8" x2="20" y2="18"/><circle cx="6" cy="22" r="1.8"/><circle cx="11.5" cy="9.5" r="1.8"/><circle cx="18.5" cy="16.5" r="1.8"/>`],
      schiff: [['[data-name*="SchiffPitchfork" i] svg', '[aria-label="Schiff pitchfork" i] svg'], `<line x1="6" y1="15" x2="22" y2="7"/><line x1="11" y1="9" x2="20" y2="18"/><circle cx="6" cy="21" r="1.7"/><circle cx="11" cy="9" r="1.7"/><circle cx="20" cy="18" r="1.7"/>`],
      modschiff: [['[data-name*="SchiffPitchfork2" i] svg', '[aria-label*="Modified Schiff" i] svg'], `<line x1="8.5" y1="15" x2="22" y2="7"/><line x1="11" y1="9" x2="20" y2="18"/><circle cx="6" cy="21" r="1.7"/><circle cx="11" cy="9" r="1.7"/><circle cx="20" cy="18" r="1.7"/>`],
      inside: [['[data-name*="InsidePitchfork" i] svg', '[aria-label*="Inside pitchfork" i] svg'], `<line x1="8" y1="14" x2="22" y2="10"/><line x1="6" y1="9" x2="10" y2="19"/><circle cx="6" cy="9" r="1.7"/><circle cx="10" cy="19" r="1.7"/><circle cx="20" cy="10.5" r="1.7"/>`],
      fibo: [['[data-name*="FibRetracement" i] svg', '[aria-label*="Fib retracement" i] svg'], `<line x1="5" y1="7.5" x2="18.5" y2="7.5"/><line x1="22" y1="7.5" x2="23.5" y2="7.5"/><circle cx="20.2" cy="7.5" r="1.8"/><line x1="5" y1="12" x2="23.5" y2="12"/><line x1="5" y1="16.5" x2="23.5" y2="16.5"/><line x1="5" y1="21" x2="7.2" y2="21"/><line x1="10.8" y1="21" x2="23.5" y2="21"/><circle cx="9" cy="21" r="1.8"/>`],
      fibext: [['[data-name*="FibExtension" i] svg', '[aria-label*="Trend-based fib extension" i] svg'], `<polyline points="8.5 11.5 18.5 6.5 11.5 14"/><circle cx="7" cy="12.5" r="1.8"/><circle cx="20" cy="6" r="1.8"/><circle cx="10" cy="15" r="1.8"/><line x1="12" y1="15" x2="23.5" y2="15"/><line x1="6" y1="19" x2="23.5" y2="19"/><line x1="6" y1="23" x2="23.5" y2="23"/>`],
      fibchannel: [['[data-name*="FibChannel" i] svg', '[aria-label*="Fib channel" i] svg'], `<line x1="6" y1="18" x2="21" y2="8"/><line x1="6" y1="22" x2="21" y2="12"/><line x1="6" y1="13" x2="21" y2="4"/><circle cx="6" cy="18" r="1.6"/><circle cx="21" cy="8" r="1.6"/>`],
      fibfan: [['[data-name*="FibSpeedResistanceFan" i] svg', '[aria-label*="Fib speed resistance fan" i] svg'], `<rect x="6" y="7" width="16" height="14"/><line x1="6" y1="21" x2="22" y2="7"/><line x1="6" y1="21" x2="22" y2="13"/><line x1="6" y1="21" x2="14" y2="7"/>`],
      fibarcs: [['[data-name*="FibSpeedResistanceArcs" i] svg', '[aria-label*="Fib speed resistance arcs" i] svg'], `<line x1="6" y1="20" x2="18" y2="10"/><path d="M9 21a9 9 0 0112-8"/><path d="M12 21a6 6 0 018-5"/>`],
      fibcircles: [['[data-name*="FibCircles" i] svg', '[aria-label*="Fib circles" i] svg'], `<circle cx="14" cy="14" r="8"/><circle cx="14" cy="14" r="4.5"/><circle cx="14" cy="14" r="1.5"/>`],
      fibspiral: [['[data-name*="FibSpiral" i] svg', '[aria-label*="Fib spiral" i] svg'], `<path d="M14 14a2 2 0 012 2 4 4 0 01-4 4 6 6 0 01-6-6 8 8 0 018-8 10 10 0 0110 10"/>`],
      fibwedge: [['[data-name*="FibWedge" i] svg', '[aria-label*="Fib wedge" i] svg'], `<line x1="6" y1="21" x2="22" y2="8"/><line x1="6" y1="21" x2="22" y2="21"/><path d="M13 21a7 7 0 00-2.5-5.3"/><path d="M18 21a12 12 0 00-4.2-9.2"/>`],
      fibtimeext: [['[data-name*="TrendBasedFibTime" i] svg', '[aria-label*="Trend-based fib time" i] svg'], `<line x1="6" y1="5" x2="6" y2="23"/><line x1="12" y1="5" x2="12" y2="23"/><line x1="16" y1="5" x2="16" y2="23"/><line x1="22" y1="5" x2="22" y2="23"/><polyline points="6 14 12 9 16 17" stroke-width="1.2"/>`],
      sector: [['[data-name*="Sector" i] svg', '[aria-label="Sector" i] svg'], `<path d="M7 20L7 7a13 13 0 0113 13z"/>`],
      xabcd: [['[data-name*="5PointsPattern" i] svg', '[aria-label*="XABCD" i] svg'], `<polyline points="5 19 9.5 8 14.5 17 19.5 6 23.5 15"/>`],
      cypher: [['[data-name*="Cypher" i] svg', '[aria-label*="Cypher" i] svg'], `<polyline points="5 19 9.5 8 14.5 17 19.5 5 23.5 14"/>`],
      abcd: [['[data-name*="ABCD" i] svg', '[aria-label*="ABCD" i] svg'], `<polyline points="6 19 11 8 16 17 22 6"/>`],
      headshoulders: [['[data-name*="HeadAndShoulders" i] svg', '[aria-label*="Head and shoulders" i] svg'], `<polyline points="4 19 8 12 11 16 14 6 17 16 20 12 24 19"/>`],
      threedrives: [['[data-name*="ThreeDrives" i] svg', '[aria-label*="Three drives" i] svg'], `<polyline points="4 18 8 12 11 16 14 9 17 14 20 6 24 12"/>`],
      elliott12345: [['[data-name*="ElliottImpulse" i] svg', '[aria-label*="Elliott impulse" i] svg'], `<polyline points="4 20 8 11 11 15 16 6 19 11 24 4"/>`],
      elliottabc: [['[data-name*="ElliottCorrection" i] svg', '[aria-label*="Elliott correction" i] svg'], `<polyline points="6 8 12 18 17 11 22 21"/>`],
      elliottabcde: [['[data-name*="ElliottTriangle" i] svg', '[aria-label*="Elliott triangle" i] svg'], `<polyline points="5 8 10 20 14 10 18 18 22 12 24 15"/>`],
      elliottwxy: [['[data-name*="ElliottDouble" i] svg', '[aria-label*="Elliott double" i] svg'], `<polyline points="6 9 12 18 17 11 22 20"/>`],
      elliottwxyxz: [['[data-name*="ElliottTriple" i] svg', '[aria-label*="Elliott triple" i] svg'], `<polyline points="4 10 8 18 12 12 16 19 20 13 24 20"/>`],
      anchoredvwap: [['[data-name*="AnchoredVWAP" i] svg', '[aria-label*="Anchored VWAP" i] svg'], `<path d="M5 17c4-4 7-1 11-5s4-3 7-6"/><circle cx="5" cy="17" r="1.8"/>`],
      barspattern: [['[data-name*="BarsPattern" i] svg', '[aria-label*="Bars pattern" i] svg'], `<line x1="8" y1="8" x2="8" y2="20"/><line x1="14" y1="6" x2="14" y2="18"/><line x1="20" y1="10" x2="20" y2="22"/>`],
      ghostfeed: [['[data-name*="GhostFeed" i] svg', '[aria-label*="Ghost feed" i] svg'], `<line x1="8" y1="10" x2="8" y2="20" stroke-dasharray="2 2"/><line x1="14" y1="7" x2="14" y2="17" stroke-dasharray="2 2"/><line x1="20" y1="11" x2="20" y2="21" stroke-dasharray="2 2"/>`],
      pitchfan: [['[data-name*="Pitchfan" i] svg', '[aria-label*="Pitchfan" i] svg'], `<line x1="6" y1="21" x2="22" y2="7"/><line x1="6" y1="21" x2="22" y2="14"/><line x1="6" y1="21" x2="14" y2="6"/><circle cx="6" cy="21" r="1.7"/>`],
      fibtime: [['[data-name*="FibTime" i] svg', '[aria-label*="Fib time zone" i] svg'], `<line x1="7.5" y1="5" x2="7.5" y2="23"/><line x1="11.5" y1="5" x2="11.5" y2="23"/><line x1="16" y1="5" x2="16" y2="23"/><line x1="21" y1="5" x2="21" y2="23"/><circle cx="7.5" cy="11" r="1.8"/><circle cx="16" cy="17" r="1.8"/>`],
      gannbox: [['[data-name*="GannSquare" i] svg', '[aria-label*="Gann box" i] svg'], `<rect x="6" y="6" width="16" height="16"/><line x1="6" y1="11.3" x2="22" y2="11.3"/><line x1="6" y1="16.7" x2="22" y2="16.7"/><line x1="11.3" y1="6" x2="11.3" y2="22"/><line x1="16.7" y1="6" x2="16.7" y2="22"/><circle cx="6" cy="22" r="2" fill="#181a20"/><circle cx="22" cy="6" r="2" fill="#181a20"/>`],
      gannfixed: [['[data-name*="GannFixed" i] svg', '[aria-label*="Gann square fixed" i] svg'], `<rect x="6" y="6" width="16" height="16"/><path d="M6 22A16 16 0 0122 6"/><line x1="6" y1="22" x2="22" y2="6"/><line x1="6" y1="14" x2="22" y2="14"/>`],
      gannsquare: [['[data-name*="GannComplex" i] svg', '[aria-label="Gann square" i] svg'], `<rect x="6" y="6" width="16" height="16"/><path d="M6 22A16 16 0 0122 6"/><line x1="6" y1="22" x2="22" y2="6"/><line x1="14" y1="6" x2="14" y2="22"/>`],
      gannfan: [['[data-name*="GannFan" i] svg', '[aria-label*="Gann fan" i] svg'], `<line x1="7.5" y1="20.5" x2="22" y2="6"/><line x1="7.5" y1="20.5" x2="23" y2="13"/><line x1="7.5" y1="20.5" x2="14" y2="5"/><circle cx="6" cy="22" r="2"/><circle cx="17" cy="11" r="1.8"/>`],
      cyclic: [['[data-name*="Cyclic" i] svg', '[aria-label*="Cyclic lines" i] svg'], `<line x1="7.5" y1="5" x2="7.5" y2="23"/><line x1="14" y1="5" x2="14" y2="23"/><line x1="20.5" y1="5" x2="20.5" y2="23"/><circle cx="7.5" cy="14" r="1.8"/><circle cx="14" cy="14" r="1.8"/>`],
      timecycles: [['[data-name*="TimeCycles" i] svg', '[aria-label*="Time cycles" i] svg'], `<path d="M5 17a4.5 4.5 0 019 0"/><path d="M14 17a4.5 4.5 0 019 0"/><circle cx="5" cy="17" r="1.5"/><circle cx="14" cy="17" r="1.5"/>`],
      sineline: [['[data-name*="SineLine" i] svg', '[aria-label*="Sine line" i] svg'], `<path d="M5 14c3-7 6-7 9 0s6 7 9 0"/><circle cx="5" cy="14" r="1.5"/><circle cx="23" cy="14" r="1.5"/>`],
      box: [['[data-name*="Rectangle" i] svg', '[aria-label*="Rectangle" i] svg'], `<rect x="6.5" y="7.5" width="15" height="13"/><circle cx="6.5" cy="7.5" r="2" fill="#181a20"/><circle cx="21.5" cy="7.5" r="2" fill="#181a20"/><circle cx="6.5" cy="20.5" r="2" fill="#181a20"/><circle cx="21.5" cy="20.5" r="2" fill="#181a20"/>`],
      rotatedrect: [['[data-name*="RotatedRectangle" i] svg', '[aria-label*="Rotated rectangle" i] svg'], `<polygon points="14,5 22,13 14,21 6,13"/><circle cx="14" cy="5" r="1.8" fill="#181a20"/><circle cx="22" cy="13" r="1.8" fill="#181a20"/><circle cx="14" cy="21" r="1.8" fill="#181a20"/>`],
      circle: [['[data-name*="Circle" i] svg', '[aria-label*="Circle" i] svg'], `<circle cx="14" cy="14" r="8"/><circle cx="14" cy="6" r="1.8" fill="#181a20"/>`],
      ellipse: [['[data-name*="Ellipse" i] svg', '[aria-label*="Ellipse" i] svg'], `<ellipse cx="14" cy="14" rx="9" ry="5.5"/><circle cx="5" cy="14" r="1.8" fill="#181a20"/><circle cx="23" cy="14" r="1.8" fill="#181a20"/>`],
      triangle: [['[data-name*="Triangle" i] svg', '[aria-label*="Triangle" i] svg'], `<polygon points="14,6 22,21 6,21"/><circle cx="14" cy="6" r="1.8" fill="#181a20"/><circle cx="22" cy="21" r="1.8" fill="#181a20"/><circle cx="6" cy="21" r="1.8" fill="#181a20"/>`],
      arc: [['[data-name*="Arc" i] svg', '[aria-label="Arc" i] svg'], `<path d="M6 20A14 14 0 0 0 20 6"/><line x1="6" y1="20" x2="20" y2="6" stroke-dasharray="2 2"/><circle cx="6" cy="20" r="1.8" fill="#181a20"/><circle cx="20" cy="6" r="1.8" fill="#181a20"/>`],
      curve: [['[data-name*="Bezier" i] svg', '[data-name*="Curve" i] svg', '[aria-label="Curve" i] svg'], `<path d="M6 21Q9 8 22 7"/><circle cx="6" cy="21" r="1.8" fill="#181a20"/><circle cx="10" cy="10" r="1.8" fill="#181a20"/><circle cx="22" cy="7" r="1.8" fill="#181a20"/>`],
      doublecurve: [['[data-name*="DoubleCurve" i] svg', '[aria-label*="Double curve" i] svg'], `<path d="M6 21C6 11 22 17 22 7"/><circle cx="6" cy="21" r="1.8" fill="#181a20"/><circle cx="22" cy="7" r="1.8" fill="#181a20"/>`],
      path: [['[data-name*="Path" i] svg', '[aria-label="Path" i] svg'], `<polyline points="6 20 11 10 17 16 22 7"/><polyline points="18 7 22 7 22 11"/><circle cx="6" cy="20" r="1.8" fill="#181a20"/><circle cx="11" cy="10" r="1.8" fill="#181a20"/><circle cx="17" cy="16" r="1.8" fill="#181a20"/>`],
      polyline: [['[data-name*="Polyline" i] svg', '[aria-label="Polyline" i] svg'], `<polyline points="7 19 10 9 18 11 20 19 11 21"/><circle cx="7" cy="19" r="1.6" fill="#181a20"/><circle cx="10" cy="9" r="1.6" fill="#181a20"/><circle cx="18" cy="11" r="1.6" fill="#181a20"/><circle cx="20" cy="19" r="1.6" fill="#181a20"/>`],
      brush: [['[data-name*="Brush" i] svg', '[aria-label*="Brush" i] svg'], `<path d="M19 5l4 4-9.5 9.5c-1.5 1.5-4.5 2-6 1 .5-1.5 1-4.5 2.5-6L19 5z"/>`],
      highlighter: [['[data-name*="Highlighter" i] svg', '[aria-label*="Highlighter" i] svg'], `<path d="M16 5l7 7-9 9H7v-7l9-9z"/><line x1="5" y1="23" x2="23" y2="23"/>`],
      pattern: [['[data-name*="XABCD" i] svg', '[aria-label*="XABCD" i] svg'], `<polyline points="5 19 9.5 8 14.5 17 19.5 6 23.5 15"/><circle cx="5" cy="19" r="1.6" fill="#181a20"/><circle cx="9.5" cy="8" r="1.6" fill="#181a20"/><circle cx="14.5" cy="17" r="1.6" fill="#181a20"/><circle cx="19.5" cy="6" r="1.6" fill="#181a20"/>`],
      long: [['[data-name*="RiskRewardLong" i] svg', '[aria-label*="Long position" i] svg'], `<line x1="5.5" y1="7" x2="22.5" y2="7"/><line x1="5.5" y1="14" x2="22.5" y2="14"/><line x1="5.5" y1="21" x2="22.5" y2="21"/><circle cx="5.5" cy="7" r="1.8" fill="#181a20"/><circle cx="5.5" cy="21" r="1.8" fill="#181a20"/><path d="M12.5 10.5v5.5h3" stroke-width="1.4"/>`],
      short: [['[data-name*="RiskRewardShort" i] svg', '[aria-label*="Short position" i] svg'], `<line x1="5.5" y1="7" x2="22.5" y2="7"/><line x1="5.5" y1="14" x2="22.5" y2="14"/><line x1="5.5" y1="21" x2="22.5" y2="21"/><circle cx="5.5" cy="7" r="1.8" fill="#181a20"/><circle cx="5.5" cy="21" r="1.8" fill="#181a20"/><path d="M15.5 11.2c0-.7-.7-1-1.5-1s-1.5.4-1.5 1c0 1.4 3 1.1 3 2.6 0 .7-.7 1.2-1.5 1.2s-1.5-.4-1.5-1.1" stroke-width="1.3"/>`],
      forecast: [['[data-name*="Forecast" i] svg', '[aria-label*="Position forecast" i] svg'], `<path d="M6 19Q18 19 21 7"/><circle cx="6" cy="19" r="1.8"/><circle cx="21" cy="7" r="1.8"/>`],
      frvp: [['[data-name*="FixedRangeVolumeProfile" i] svg', '[aria-label*="Fixed range volume" i] svg'], `<line x1="6" y1="5" x2="6" y2="23"/><rect x="7" y="7" width="8" height="2.5"/><rect x="7" y="11" width="14" height="2.5"/><rect x="7" y="15" width="10" height="2.5"/><rect x="7" y="19" width="6" height="2.5"/>`],
      anchoredvp: [['[data-name*="AnchoredVolumeProfile" i] svg', '[aria-label*="Anchored volume" i] svg'], `<line x1="6" y1="5" x2="6" y2="23"/><circle cx="6" cy="14" r="2"/><rect x="14" y="7" width="8" height="2.5"/><rect x="10" y="11" width="12" height="2.5"/><rect x="13" y="15" width="9" height="2.5"/>`],
      measure: [['[data-name*="PriceRange" i] svg', '[aria-label*="Price range" i] svg'], `<line x1="14" y1="5" x2="14" y2="23"/><polyline points="10.5 8.5 14 5 17.5 8.5"/><polyline points="10.5 19.5 14 23 17.5 19.5"/>`],
      daterange: [['[data-name*="DateRange" i] svg', '[aria-label*="Date range" i] svg'], `<line x1="5" y1="14" x2="23" y2="14"/><polyline points="8.5 10.5 5 14 8.5 17.5"/><polyline points="19.5 10.5 23 14 19.5 17.5"/>`],
      datepricerange: [['[data-name*="DateAndPrice" i] svg', '[aria-label*="Date and price" i] svg'], `<rect x="6" y="6" width="16" height="16"/><line x1="6" y1="22" x2="22" y2="6"/>`],
      text: [['[data-name*="LineToolText" i] svg', '[aria-label="Text" i] svg'], `<path d="M8 7h12M14 7v14M10.5 21h7"/>`],
      textnote: [['[data-name*="TextNote" i] svg', '[aria-label*="Text note" i] svg'], `<circle cx="6.5" cy="20.5" r="2"/><line x1="8" y1="19" x2="14" y2="13"/><rect x="13" y="6.5" width="10.5" height="8" rx="2"/>`],
      pricenote: [['[data-name*="PriceNote" i] svg', '[aria-label*="Price note" i] svg'], `<circle cx="6.5" cy="20.5" r="2"/><line x1="8" y1="19" x2="14" y2="13"/><rect x="13" y="7" width="10" height="7" rx="2"/><line x1="15.5" y1="10.5" x2="20.5" y2="10.5"/>`],
      note: [['[data-name*="LineToolNote" i] svg', '[aria-label="Note" i] svg'], `<path d="M14 23s-5.5-5.6-5.5-10a5.5 5.5 0 1111 0c0 4.4-5.5 10-5.5 10z"/><circle cx="14" cy="13" r="2"/>`],
      table: [['[data-name*="LineToolTable" i] svg', '[aria-label="Table" i] svg'], `<rect x="5.5" y="6.5" width="17" height="15" rx="1.5"/><line x1="5.5" y1="11.5" x2="22.5" y2="11.5"/><line x1="5.5" y1="16.5" x2="22.5" y2="16.5"/><line x1="11.5" y1="6.5" x2="11.5" y2="21.5"/><line x1="17" y1="6.5" x2="17" y2="21.5"/>`],
      callout: [['[data-name*="Callout" i] svg', '[aria-label*="Callout" i] svg'], `<path d="M5.5 6.5h17v11h-11l-4 4v-4h-2z"/>`],
      comment: [['[data-name*="LineToolComment" i] svg', '[aria-label="Comment" i] svg'], `<path d="M6 19.5V12a6 6 0 016-6h4a6 6 0 016 6v1.5a6 6 0 01-6 6H6z"/>`],
      pricelabel: [['[data-name*="PriceLabel" i] svg', '[aria-label*="Price label" i] svg'], `<path d="M5.5 14l5.5-5.5h11.5v11H11l-5.5-5.5z"/><circle cx="11" cy="14" r="1.5"/>`],
      signpost: [['[data-name*="Signpost" i] svg', '[aria-label*="Signpost" i] svg'], `<rect x="6.5" y="6.5" width="15" height="8.5" rx="2"/><line x1="14" y1="15" x2="14" y2="23"/>`],
      flag: [['[data-name*="FlagMark" i] svg', '[aria-label*="Flag" i] svg'], `<line x1="8.5" y1="6.5" x2="8.5" y2="22.5"/><path d="M8.5 7.5h11l-2.5 3.5 2.5 3.5h-11"/>`],
      arrow: [['[data-name*="LineToolArrow" i] svg', '[aria-label="Arrow" i] svg'], `<line x1="7" y1="21" x2="21" y2="7"/><polyline points="14.5 7 21 7 21 13.5"/>`],
      arrowup: [['[data-name*="ArrowMarkUp" i] svg', '[aria-label*="Arrow mark up" i] svg'], `<line x1="14" y1="22" x2="14" y2="6"/><polyline points="8.5 11.5 14 6 19.5 11.5"/>`],
      arrowdown: [['[data-name*="ArrowMarkDown" i] svg', '[aria-label*="Arrow mark down" i] svg'], `<line x1="14" y1="6" x2="14" y2="22"/><polyline points="8.5 16.5 14 22 19.5 16.5"/>`],
      eraser: [['[data-name*="Eraser" i] svg', '[aria-label*="Eraser" i] svg'], `<path d="M7 20.5h14M6.5 15.5l7-7 6 6-5 5H9l-2.5-4z"/>`],
    };
    const def = map[toolId];
    return def ? tvIcon(def[0], def[1], 17) : `<svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.25"><circle cx="14" cy="14" r="5"/></svg>`;
  }

  const TOOL_NAMES = {
    cursor: "Cursor",
    trend: "Trendline",
    ray: "Ray",
    infoline: "Info line",
    ext: "Extended line",
    trendangle: "Trend angle",
    arrow: "Arrow",
    arrowup: "Arrow mark up",
    arrowdown: "Arrow mark down",
    hline: "Horizontal line",
    hray: "Horizontal ray",
    vline: "Vertical line",
    cross: "Crossline",
    fibo: "Fib retracement",
    fibext: "Trend-based fib extension",
    fibtime: "Fib time zone",
    gannbox: "Gann box",
    gannfixed: "Gann square fixed",
    gannsquare: "Gann square",
    gannfan: "Gann fan",
    box: "Rectangle",
    circle: "Circle",
    ellipse: "Ellipse",
    triangle: "Triangle",
    channel: "Parallel channel",
    flatchannel: "Flat top/bottom",
    disjointchannel: "Disjoint channel",
    regression: "Regression trend",
    pitchfork: "Pitchfork",
    schiff: "Schiff pitchfork",
    modschiff: "Modified Schiff pitchfork",
    inside: "Inside pitchfork",
    long: "Long position",
    short: "Short position",
    measure: "Price range",
    daterange: "Date range",
    datepricerange: "Date and price range",
    brush: "Brush",
    highlighter: "Highlighter",
    path: "Path",
    polyline: "Polyline",
    arc: "Arc",
    curve: "Curve",
    doublecurve: "Double curve",
    rotatedrect: "Rotated rectangle",
    pattern: "Pattern",
    xabcd: "XABCD pattern",
    cypher: "Cypher pattern",
    abcd: "ABCD pattern",
    headshoulders: "Head and shoulders",
    threedrives: "Three drives",
    elliott12345: "Elliott 1-2-3-4-5",
    elliottabc: "Elliott A-B-C",
    elliottabcde: "Elliott A-B-C-D-E",
    elliottwxy: "Elliott W-X-Y",
    elliottwxyxz: "Elliott W-X-Y-X-Z",
    fibspiral: "Fib spiral",
    fibwedge: "Fib wedge",
    fibtimeext: "Trend-based fib time",
    sector: "Sector",
    anchoredvwap: "Anchored VWAP",
    frvp: "Fixed range volume profile",
    anchoredvp: "Anchored volume profile",
    forecast: "Position forecast",
    barspattern: "Bars pattern",
    ghostfeed: "Ghost feed",
    cyclic: "Cyclic lines",
    text: "Text",
    textnote: "Text note",
    pricenote: "Price note",
    note: "Note",
    table: "Table",
    callout: "Callout",
    comment: "Comment",
    pricelabel: "Price label",
    signpost: "Signpost",
    flag: "Flag mark",
    eraser: "Eraser",
  };

  const TV_PALETTE = [
    "#ffffff", "#e0e3eb", "#d1d4dc", "#b2b5be", "#9598a1", "#787b86", "#5d606b", "#434651", "#2a2e39", "#000000",
    "#f23645", "#ff9800", "#ffeb3b", "#4caf50", "#089981", "#00bcd4", "#2962ff", "#673ab7", "#9c27b0", "#e91e63",
    "#fccbcd", "#ffe0b2", "#fff9c4", "#c8e6c9", "#b2dfdb", "#b2ebf2", "#bbd9fb", "#d1c4e9", "#e1bee7", "#f8bbd0",
    "#faa1a4", "#ffcc80", "#fff59d", "#a5d6a7", "#80cbc4", "#80deea", "#90bff9", "#b39ddb", "#ce93d8", "#f48fb1",
    "#f77c80", "#ffb74d", "#fff176", "#81c784", "#4db6ac", "#4dd0e1", "#5b9cf6", "#9575cd", "#ba68c8", "#f06292",
    "#f7525f", "#ffa726", "#ffee58", "#66bb6a", "#26a69a", "#26c6da", "#3179f5", "#7e57c2", "#ab47bc", "#ec407a",
    "#b22833", "#f57c00", "#fbc02d", "#388e3c", "#00695c", "#00838f", "#1848cc", "#4527a0", "#6a1b9a", "#ad1457",
    "#801922", "#e65100", "#f57f17", "#1b5e20", "#004d40", "#006064", "#0c3299", "#311b92", "#4a148c", "#880e4f",
  ];

