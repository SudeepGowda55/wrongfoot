# Wrongfoot: project rules

A booth mini game. Three gates, 40 passes, 60 seconds. A guard learns your habits and picks the gate it expects before you tap. You get through by going where it doesn't expect.

- Plain JavaScript, HTML and CSS. No framework, no package.json, no dependencies, no installs, no build step.
- Source files in src/ are classic scripts, not ES modules, and share one global object: `globalThis.WF`. Reason: index.html must also work when booth staff open it by double-click (file://), where modules are blocked. Node scripts in tools/ load the same files with `import '../src/x.js'` and read globalThis.WF.
- No network calls of any kind at runtime. No analytics, no outbound links, no personal data. Fonts are local files.
- Original names, art and sound only. Nothing from any existing game, team or brand.
- Works by touch, mouse and keyboard, from 360 px phones to large landscape touchscreens. Respect prefers-reduced-motion. Buttons are real <button> elements with labels.
- Small readable files. Comments say why, not what. No dead code, no options nobody uses.
- No test files, no CI.
- Work only inside this project folder. Do not commit, push, install or start long-running servers.
- Do not edit data/, tools/prep-human-data.py, README.md, AI_SHOWCASE.md, LICENSE or .junie/ unless the task says so.
