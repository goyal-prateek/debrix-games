# Debrix Games originals

Goal: build and deploy Merge 2048, Perfect Stack, Pocket Snake, and Pair Garden, in that order. Each title must work on the real HTTPS domain before entering the public catalog. Provider catalogs remain archived; blocked games will not be promoted alongside working originals.

## Design

Keep the existing ivory, ink, burnt orange and condensed editorial typography. Game scenes are code-native shapes, numbers and original SVG illustrations; no borrowed provider art or sounds. A shared player provides click-to-load, expansion and stop. Each game owns its rules, controls and pause state. Menus and boards use semantic HTML where practical; only continuous scenes need Canvas. No new runtime dependencies.

Merge 2048: a warm ivory square board on a sage tray, generously spaced numbered tiles, orange high-value tiles, score and highest tile above the board. Swipe, arrow keys and visible directional controls. One-step undo; a new run requires confirmation; milestone at 2048 allows continued play. Keep board, score and undo in memory for this run only; refresh or leaving starts fresh. Invalid moves never spawn a tile. Rules are pure TypeScript; UI is separate React.

Perfect Stack: pale architectural tower on a dark navy scene, moving terracotta slab, a large Drop control, precise overlap/cut rules, current height, pause and restart. Frame timing is capped; background tabs pause rather than advance.

Pocket Snake: sage grid, ink snake and orange fruit; swipe, arrows and four visible controls. No immediate reversal or repeated direction input within one tick. Pause and game-over states; current-run score only.

Pair Garden: twelve botanical cards (six original geometric garden symbols), clear turn count, untimed play, flip/match feedback, finish state, restart and current turn count. Two cards per turn, mismatches remain visible briefly, pending timers stop while paused.

## Delivery checkpoints

1. Design and implement Merge 2048. Verify merging, directional mapping, no-op moves, score, game over, win, undo and goal behavior with unit tests; verify swipe, controls, pause, restart and fresh-run behavior in Chromium and WebKit.
2. Deploy Merge 2048 alone and replace blocked catalog entries after real-origin checks. Hide categories without working games.
3. Implement Perfect Stack, then Pocket Snake, then Pair Garden as independent vertical slices. Add rule tests, browser tests and original thumbnails for each; add only reviewed titles to catalog.
4. Verify all four live players and browsing at 320, 390, 768 and 1440 pixels; no third-party requests from original games. Check live-only scores, keyboard, mobile touch, expand/stop and background pause. Update docs and public deployment.

Browser mobile emulation is not physical iPhone/Android verification. No backend, accounts, global leaderboard or advertising in the original games.

The current local AGENTS.md and README prohibit all original-game persistence; those rules supersede earlier save/best ideas. No localStorage, sessionStorage, IndexedDB, cookies or gameplay backend is used.

## Release verification — November 29, 2026

All four original titles passed real gameplay at https://games.debrix.io in Chromium and WebKit mobile emulation before catalog inclusion. Evidence and observations are recorded in `docs/qa/originals/verification.json`. Checks include actual score changes, a full Pair Garden win, empty browser storage, fresh runs after refresh, pause/restart, desktop controls, touch input and player lifecycle. Landscape scenes use a compact two-column arrangement. Search remains inactive until its filtering script attaches, preventing early input from being lost on slow connections. Physical-device testing remains outstanding.

## Layout and merge feedback refinement

Reduced browsing and player header spacing. Embedded originals omit the duplicate in-game heading, retain accessible controls, and fit their restart controls within the frame at 320px and 390px widths. Scene dimensions stay fixed during play; Perfect Stack still trims block widths as part of its rules. Pair Garden uses equal grid tracks for both face-down and revealed cards.

Merge 2048 uses four equal rows and columns, including empty cells and long numbers. The pure move result identifies merge destinations; only those numbers receive a 180ms transform animation. Reduced-motion preferences disable the effect. Browser regressions assert visible square cells inside the real embedded player as well as the standalone board.

## Sliding and colour transitions

2048 move results retain each source tile and its destination. An aria-hidden overlay moves the original tiles with 120ms CSS transforms over the fixed grid. Animation completion commits the merged board and spawns the next tile, then the destination transitions from its source colour to its new colour over 180ms while the number pops. A guarded fallback settles a move if an animation event is unavailable. No per-frame React updates or animation dependency is used.

During a slide, the latest direction is buffered for the next move. Undo and restart cancel pending movement, pause settles the current move and drops queued input, and reduced motion bypasses the slide and colour effect. Tests sample intermediate positions and colours in Chromium and WebKit, exercise rapid directions, and confirm cancellation and reduced-motion behaviour.

## Motion for Stack, Snake and Garden

Perfect Stack moves its active block with a compositor transform, settles newly placed blocks, lets trimmed overhang fall away, and eases its tower camera. The number of visible levels adapts to the actual scene height through ResizeObserver; a 12-block mobile run and rotation check prevent the active block from disappearing above a short player. Overhang coordinates come from the tested placement result.

Pocket Snake interpolates each segment with a 160ms transform transition between its existing 180ms logical ticks. Fruit appears with a short scale effect and collection leaves a brief ring. Turning and collision rules remain immediate at their normal tick boundaries.

Pair Garden has separate back/front faces with a 180ms flip and a small delayed match pulse. Buttons retain fixed hit areas and accessible labels; both visual faces are hidden from assistive technology. Functional state updates reject excess reveals; fresh deals remount card faces so a restart cannot briefly expose the new deck.

A shared animation-pause hook freezes active CSS transitions and keyframes at their current time and resumes only those effects. Finished effects are not replayed. Reduced motion removes decorative effects and keeps essential Stack movement. Browser checks cover actual intermediate Snake positions and Garden rotations, pause/resume, restart, fixed scenes and mobile controls. No animation dependency was added.

WebKit card rendering uses explicit visibility changes at the flip midpoint as well as backface hiding. Native screenshot review caught face-down artwork showing through the initial 3D-only implementation; a regression now requires every unrevealed front face to remain hidden. Button appearance is reset so its browser-specific rendering does not control the card faces.
