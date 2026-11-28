# Ridge Run — sharing the current run

Share score is available once a run has started, including paused and terminal runs. Opening it pauses driving, clears pedals and snapshots the latest simulation score and distance. Closing or cancelling sharing leaves the run paused. Retry/reload clears the score and closes the old snapshot; no gameplay records are stored or restored.

The panel offers:

- Native text/link sharing when `navigator.share` is available. Cancellation is quiet, other failures leave all fallback options available. “Share menu opened” does not claim that a message was delivered.
- WhatsApp using the [documented prefilled-message URL](https://faq.whatsapp.com/5913398998672934/), with encoded score, distance, challenge text and game URL. The player chooses a recipient and sends it.
- Copy score & link, with selectable text when clipboard access is unavailable.
- Save image: an original 1080×1920 PNG with current score/distance, the game's Canvas scene, branding and URL. Share image is offered when the device reports file-sharing support. The file and snapshot are in memory until the user explicitly exports/shares; the game never reads them back as progress.

For Instagram, the panel explains image sharing through the device menu where offered, or saving the card and adding it to a Story. Copying the URL supports a Story link sticker or direct message. There is no promise of a browser-to-Instagram Stories shortcut: Meta's [documented direct Stories flow](https://developers.facebook.com/documentation/instagram-platform/sharing-to-stories) is for native Android/iOS integrations. Available native share targets depend on the device, per the [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share).

URLs use this page's configured canonical URL when present, otherwise its current address; query strings and fragments are removed. Scores never enter the URL, so opening a received link starts a fresh run. Local previews intentionally share the local preview address; a shareable public URL needs the normal verified HTTPS deployment first. No deployment or catalog change is included here.

Verification: Node 22.23.5 `npm run check`, `npm run build` and `npm test` pass (61 unit tests). The full built-preview Ridge Run browser suite passes 33 checks with one expected WebKit skip for CDP-only multi-touch. New sharing scenarios run in Chromium and emulated iPhone WebKit and cover current-run snapshot/pause, clean WhatsApp payload, copy, downloaded PNG, reset/disabled sharing, native text and image payloads, cancellation/rejection, blocked clipboard, 320px accessibility and expanded 667×375 dialog fit/Escape. The image is decoded to confirm PNG type and 1080×1920 dimensions. After a visual adjustment to keep distance text clear of the image and preserve the scene's aspect ratio, sharing checks are rerun on the rebuilt preview.

Evidence: `phone-share-panel.png` and `score-card.png` show the actual WebKit-emulated 179-point run (79m + a 100-point airtime bonus) and local preview URL. Both browser captures had no page errors. The browser test also verifies that configured canonical URLs override the preview host. OS share choosers and clipboard failures are simulated in browser tests; no WhatsApp/Instagram message or post was sent. Actual app handoff on physical phones remains unverified.
