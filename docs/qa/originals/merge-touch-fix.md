# Merge 2048 mobile touch repair — November 29, 2026

The live CloudFront invalidation was completed for `/*`; the deployed page already included sliding code. Trusted Chromium mobile swipes worked, but the board depended solely on Pointer Events and a valid touch-only event sequence did nothing in a WebKit regression. That compatibility gap is now covered independently of the animation rules.

The board has local non-passive touch listeners that track one touch identifier, prevent browser panning/selection, and commit at most one move at touch end. Short gestures, multi-touch and cancelled gestures do not move. Pause removes pending touch state. Native touch events take precedence once observed, while touch screens emitting only Pointer Events retain the pointer path. Touch input does not require explicit pointer capture. Mouse dragging and keyboard controls remain supported. WebKit selection and touch-callout suppression is scoped to the board.

Production-preview verification: 69 unit tests, type check and build passed. The focused 2048/touch browser suite passed 41 checks; one native WebKit drag check is explicitly skipped because that automation interface supplies native taps, not drags. WebKit touch-only event regressions are synthetic handler tests. Trusted Chromium CDP touch gestures cover all four directions and confirm that the surrounding page does not scroll. Existing merge/undo/restart/animation and reduced-motion checks pass.

Physical-device confirmation of the originally reported phone failure remains outstanding. This is a targeted compatibility fix, not a claim that the exact physical-device failure was reproduced.

Live verification: commit `5528fae769efb76ed3553492258320c5adab51b5` deployed successfully through GitHub Actions run `46249857020`. CloudFront invalidation `I3Q6RJPXV0RV7S1HNNG2WUQU1Y` completed for `/*`. The same focused suite against `https://games.debrix.io` passed 41 checks with the one native WebKit drag skip (27.3 seconds). This includes trusted Chromium touch gestures and synthetic WebKit touch-handler checks, not physical-device testing.
