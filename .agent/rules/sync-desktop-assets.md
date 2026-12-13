---
trigger: always_on
---

# Sync with NoLineLimit Desktop

Before starting any feature, bug fix, or asset update in `NoLineLimit-Mobile`:

1. **Check the Desktop repository first:**
   - Remote: `https://github.com/KuroHere/NoLineLimit`
   - Local checkout (if present): `C:\Users\pigku\.gemini\antigravity\scratch\tv-draw-injector`
   - Run `git fetch` and inspect recent commits (`git log --oneline -n 10 origin/main`) to see if `assets/` or drawing/anchor/i18n logic changed.
2. **Sync important shared changes:**
   - Shared pure-logic files (`assets/core/anchor.js`, `assets/core/state.js`, `assets/draw/hit.js`, `assets/draw/render.js`, `assets/i18n/*.js`, `assets/ui/shapes/*.js`) should stay in sync with Desktop.
   - Mobile-adapted files (`assets/core/events.js`, `assets/ui/bars.js`, `assets/ui/modal.js`, `assets/ui/styles.js`) must preserve mobile-specific adaptations (`window.__TV_DRAW_MOBILE__`, touch event bridge, Flutter `tvDrawStateChanged` / `tvDrawBridge`, hidden desktop shortcuts tab, and mobile modal spacing) when merging Desktop changes.
3. **Report synced changes:**
   - Briefly mention any Desktop commits or asset files synced before proceeding with the user's task.
