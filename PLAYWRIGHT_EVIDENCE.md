# Playwright / real-browser evidence

Run on 2026-11-29 against https://mahmoudabdalpaqy.github.io/forge-ai/ (commit 85b71be) with playwright-core 1.x driving system Google Chrome (headless). Script: tests/e2e/editor.e2e.cjs.

Measured results:
- Monaco loads from ./vendor/monaco/vs (loader 200); Forge.ide.editor mode is "monaco", not the fallback.
- A new file e2e/hello.ts opens in a real .monaco-editor instance (1 instance in the DOM).
- Real keystrokes typed into the editor reach the workspace draft; the file becomes dirty, saveFile clears the dirty flag.
- The TypeScript worker runs: "Type 'number' is not assignable to type 'string'." reported as a marker on the typed file.
- Console: only a favicon 404. No page errors. No HTTP status 400 or higher on app resources.
- The first-run "how it works" overlay (#howx) covers the page on first visit and must be dismissed before clicking tabs. This is by design.

Not covered: live Ollama / LM Studio / cloud model calls, mobile layout interaction, multi-file refactors.
