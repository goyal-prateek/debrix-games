# Debrix Games originals

Goal: build and deploy Merge 2048, Perfect Stack, Pocket Snake, and Pair Garden, in that order. Each title must work on the real HTTPS domain before entering the public catalog. Provider catalogs remain archived; blocked games will not be promoted alongside working originals.

## Design

Keep the existing ivory, ink, burnt orange and condensed editorial typography. Game scenes are code-native shapes, numbers and original SVG illustrations; no borrowed provider art or sounds. A shared player provides click-to-load, expansion and stop. Each game owns its rules, controls, persistence and pause state. Menus and boards use semantic HTML where practical; only continuous scenes need Canvas. No new runtime dependencies.

Merge 2048: a warm ivory square board on a sage tray, generously spaced numbered tiles, orange high-value tiles, score and best above the board. Swipe, arrow keys and visible directional controls. One-step undo; a new run requires confirmation; milestone at 2048 allows continued play. Save board, score and undo locally. Invalid storage is ignored. Invalid moves never spawn a tile. Rules are pure TypeScript; UI is separate React.

Perfect Stack: pale architectural tower on a dark navy scene, moving terracotta slab, a large Drop control, precise overlap/cut rules, best height, pause and restart. Frame timing is capped; background tabs pause rather than advance.

Pocket Snake: sage grid, ink snake and orange fruit; swipe, arrows and four visible controls. No immediate reversal or repeated direction input within one tick. Pause and game-over states; best score saved locally.

Pair Garden: twelve botanical cards (six original geometric garden symbols), clear turn count, untimed play, flip/match feedback, finish state, restart and local best. Two cards per turn, mismatches remain visible briefly, pending timers stop while paused.

## Delivery checkpoints

1. Design and implement Merge 2048. Verify merging, directional mapping, no-op moves, score, game over, win, undo and save validation with unit tests; verify swipe, controls, pause, restart and restore in Chromium and WebKit.
2. Deploy Merge 2048 alone and replace blocked catalog entries after real-origin checks. Hide categories without working games.
3. Implement Perfect Stack, then Pocket Snake, then Pair Garden as independent vertical slices. Add rule tests, browser tests and original thumbnails for each; add only reviewed titles to catalog.
4. Verify all four live players and browsing at 320, 390, 768 and 1440 pixels; no third-party requests from original games. Check saved scores, keyboard, mobile touch, expand/stop and background pause. Update docs and public deployment.

Browser mobile emulation is not physical iPhone/Android verification. No backend, accounts, global leaderboard or advertising in the original games.
