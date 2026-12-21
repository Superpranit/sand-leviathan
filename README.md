# Vardaan · The Desert Calls

A personalised eclipse encounter that runs in the browser. The poster acts as a tracking target. Hold the eclipse for three beats to bring a sandworm out of the print. The camera stops at the transition to the dark scene where gold particles form the name. The Hindi message ends with a return to the eclipse.

## Included editions

- **OPEN.html** is a double-click desktop preview with the model, backdrop, score and fonts embedded. Leave the site folder next to it for video fallback.
- **site/** is the publishing folder. It has local Three.js and MindAR modules, the GLB, tracking target, audio, fallback video and interface. No build step is required for hosting.
- **site/film.mp4** is the non-interactive recording. It completes the hold automatically.
- **print/** includes the layered design inputs, generated poster JPEG, exact 300 × 400 mm PDF and QR destination. The QR sits in a light block for contrast.
- **tools/** contains the scripts used to compile the poster target, bundle the offline preview, mix sound, capture video and run tests.

## Publishing

The poster is prepared for https://superpranit.github.io/sand-leviathan/?ar . No deployment is performed by unzipping this file. Check your hosted address on a phone before printing.

Upload the **contents** of site/ to the root of an HTTPS path. Leave vendor/ intact. On a desktop, use the main page to choose interactive preview or camera. The ?ar route requests the camera. Use ?play for a camera-free run or ?movie for video. A browser may require a tap to hear audio. A hardware-accelerated WebGL 2 browser is needed for real-time graphics. Motion reduction follows the operating system preference.

For the preconfigured GitHub Pages address, use a dedicated repository named sand-leviathan under Superpranit. With Git authenticated in that account, the following command replaces the contents of its gh-pages branch, retaining the previous history. Use it only for a branch dedicated to this experience.

```sh
bash tools/deploy.sh https://github.com/Superpranit/sand-leviathan.git
```

In repository Settings → Pages, select **Deploy from a branch**, **gh-pages** and **/ (root)**. Once live, check the camera flow on a phone against an untrimmed print. No credentials are included in this package.

## Change the QR or the artwork

Use Node.js 22 or later and Python 3.10 or later from this directory. The following commands are for a Mac or Linux terminal.

```sh
npm ci
npx playwright install chromium
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r tools/requirements.txt
npm run poster -- "https://example.org/vardaan/?ar"
npm run target
npm run offline
```

Replace the example URL first. Keep ?ar for the automatic camera request. The poster script composites print/Eclipse.png, the custom site/name.svg lettering, ornament and QR. Recompile after any artwork change. Publish the updated site and replace the print as a pair. If the eclipse moves within a new picture, adjust the centre and radius in site/main.js and the spine origin in site/worm.js.

## Preview, test and edit

```sh
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000/ on the same computer. A phone needs a secure hosted URL. While using the camera, keep the full poster in view under soft lighting. The last detected pose is retained if tracking briefly drops. The camera is released before the name reveal. The app does not upload camera frames.

| What to change | Location |
| --- | --- |
| Titles, Hindi transliteration and playback controls | site/index.html |
| Hold time, unfolding sequence and camera pose | site/main.js |
| Ring motion, shockwaves, sparks and lettering particles | site/effects.js |
| Worm spline, light, scale, material and motion | site/worm.js |
| Name artwork | site/name.svg |
| Printed composition and QR size | tools/print.cjs |
| Music, Hindi speech mix, rumble and percussion | tools/soundtrack.py |

Rebuild the web audio with `python3 tools/soundtrack.py` and the recording with `npm run record`. Both need FFmpeg. This creates 780 JPEG frames and a 20 fps H.264 film. After source changes, regenerate OPEN.html with `npm run offline`. Run `npm test` for the offline file and `npm run check:ar` for the simulated camera. Set the CHROMIUM environment variable to use an existing Chromium executable. The camera check uses a synthetic moving poster. Physical iPhone and Android testing is still required.

## Assets

The worm uses the supplied Sandworm.glb geometry, optimised to 4.46 MB. Original eclipse artwork, custom lettering and a procedural stereo soundscape are included. The three spoken lines are synthetic Hindi vocals from the Piper hi_IN-rohan-medium voice. Its model card and dataset attribution are in tools/voices. The model weights are not distributed. Third-party runtime and font licences are in site/vendor.
