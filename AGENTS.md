# Personal Website

Single-page portfolio for Ryan Wetzstein: React 19, Vite, deployed to GitHub Pages at ryanwetzstein.com.

Workspace rules live in `Dev/AGENTS.md`. This file holds only what is specific to this site.

## Design family

Neither Ferrite nor Nexis. RAW Titanium palette (`brand/heptagram/palettes/`).

## Commands

| Task | Command |
|---|---|
| Dev server | `npm run dev` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Preview build | `npm run preview` |
| Browser + accessibility tests | `npm run build` then `npm run test:e2e` (Edge on Windows, Chromium elsewhere) |
| Regenerate brand assets | `npm run brand` |

## Layout

| Path | What lives there |
|---|---|
| `src/stage/` | One-viewport Stage, Constellation, project data, scenes, routing and rail |
| `src/brand/` | Inline heptagram, morph silhouettes and canonical mark data |
| `src/components/` | Command palette and retained original resume-aligned content sources |
| `public/` | Static assets |
| `markdown_files/` | Content sources |
| `docs/` | Notes |
| `dist/` | Build output (do not edit or commit) |
| `CNAME` | The custom domain. Do not change |

## Do not touch

- `CNAME`: changing it takes the site offline.
- Experience must stay in step with the resume.
- Pushing to `main` publishes. Do not push without being asked.

## Why it is built this way

- Home and About use RAW Titanium with Geist Sans. The user authorized project identities to theme the complete project page, including header and rail, via `--stage-*` guest tokens.
- The five slots are Nexis, Ateru, BibleLM, Halcyra and Logscope. Design families are not projects in the showcase. Ateru and Halcyra are private; do not expose private repository links or imply an App Store release.
- Typography belongs to its context: Geist Sans for portfolio chrome, Space Grotesk for Nexis display type, blackletter/Garamond for BibleLM, rounded system type with Nunito fallback for Ateru, and a monospace title only for the Logscope terminal tool. Do not put monospace labels back into home, About or the footer.
- No shared gradient behind project screens. Use the app's flat surfaces, framing and restrained ornaments. Keep logo morphing: Nexis has a rainbow terminal mark; BibleLM resolves into a dithered book.
- Hash routes (`#/nexis` etc.) work on GitHub Pages without rewrites. Legacy `#nexis` normalizes locally; it must never redirect off-site.
- Home is the name at poster scale with a titanium-coated glass heptagram (`src/stage/TitaniumMark.jsx`) in front of it, translucent so the name reads through it (the frost of `brand/heptagram/palettes/nexis-frosted-glass`), then one row of five real captures with intentional desktop hover previews, or compact rows on small screens. The sculpture is ray-marched from a distance field of the real mark; the pointer heat-tints it and pointing at a project tile or dock tab reforges it into that emblem. It is the one loud thing on the page: no eyebrow, slogan, call to action or second effect beside it. Its size and place are set in units of the name (`--hero-type`), so keep the two together. Do not restore the tiny orbiting cards or Letter Glitch. Each project lazy-loads its own React Bits WebGL2 background; no Three.js is loaded. Nexis Grainient; Ateru Threads; BibleLM Dither; Halcyra Ghost Fibers; Logscope Faulty Terminal. Keep effects behind translucent previews, matched to project colors, static under reduced motion, and paused on hidden tabs.
- Real app media only; posters under reduced motion, pause videos on hidden tabs. Record provenance in `docs/showcase-media.md`.
- Keep the detailed heptagram in sync with `docs/brand/` and the workspace brand source. `npm run brand` regenerates the favicon, PNG icons and OG image.
- About is a full page at `#/about`, with current school progress, direct email/social links and a React Bits Flex Carousel of the user's own photos. It carries "Why I build", Ryan's personal statement: his words, so change it only when he asks. Keep resume content, experience and skills out of About. Retain the Experience source data without altering it.
- Ateru's morph uses the actual default AppIcon SVG geometry. Halcyra and Logscope use only their animated backgrounds, with no decorative SVG diagrams; the one addition is Halcyra's demo module (`src/stage/HalcyraDemo.jsx`), which plays `halcyon-demo.mp3` on hover and stops on leave, stays a real button for touch and keyboard, downloads nothing until asked, and says "Click once to listen" where the browser blocks sound. Its label reads "Produced using Halcyra", Ryan's wording. Captures float without enclosing panels; preserve Ateru phone sizes and the borderless rubber dock.

- The bottom project dock adapts React Bits Rubber Segment while retaining tab semantics and arrow/number/Escape navigation. Keep the rubber thumb decorative and obey reduced motion; the thumb alone marks the selected tab (the user removed the coloured bar).
- No interface about the interface. The user removed the Immerse mode, the "Ready" loading chip, copy toasts, keyboard hints and the 00 to 04 numbering as generated-looking filler; do not bring them back. A control confirms in its own label ("Copied"), and loading stays silent: `src/stage/warmup.js` (authorized by the user on 5 November 2026) downloads other pages' code and posters at idle and compiles their shaders off the main thread with `KHR_parallel_shader_compile`, because a first-visit compile froze the site for up to a second. It skips when Save-Data is on, and hovering or focusing a dock tab moves that page to the front. New effects must list their programs in `shaderPrograms`. Never download videos, draw, or attach a canvas as part of warmup.
- The dock must never wait for the page. A mouse selects on press and touch on the browser's click; every pixel of the track belongs to a tab. The field mounts only after the dock has rested for `settleMs`, so pages flicked past build nothing. Do not put `backdrop-filter` or animated `filter` over the moving fields. Check changes with real input at the user's 4K, 150% setup, not just at 1×.
- Worlds crossfade: the next field fades in while the outgoing one dissolves (no expanding circle or ring; the user removed it). Nothing anywhere on the site tells people to play with the backgrounds; the user removed those hints. Depth tilt is fine-pointer and motion-allowed only.
- About shows the real portrait, a date-computed degree meter and campus time. About's world is an SVG line heptagram, not WebGL.
- The 404 is its own Vite entry (`404.html`, `src/lost/`): "Lost in the Constellation", vanilla Canvas 2D, game code loaded only on Play, `?seed=` for tests. Orbits decay on a fuse, static sits beside (never on) the line between stars, upcoming stars pull flights from Ateru on, and three perfect catches raise a one-hit shield. The aim line uses the same flight step as play, and `snapshot().aim` is what the test autopilot follows; seeds 7, 11, 23, 42 and 99 reach home. Back to work must stay visible in every state.
- Phones must keep every necessary flow working by touch (`tests/mobile.spec.js`): the Resume link stays in the phone header, and short landscape screens fit the stage instead of scrolling it.
- Phones get their own media: 960-pixel recordings and posters (`*-small.mp4`, `*-small.webp`, chosen by `compact` in `projects.js`). The emblem distance fields are measured in a worker (`distanceField.worker.js`), and the About gallery starts its WebGL only when nearly in view. Keep main-thread work off phones' first load.
- Nexis is both a terminal and an ADE (AI-assisted development environment); never describe it as only a terminal. BibleLM's controls are set in EB Garamond and Ateru's in SF Pro Rounded (the system copy; Nunito elsewhere, since Apple's font cannot be hosted).
- The dock thumb is exactly the selected tab's box on all four sides, and that tab draws no background of its own. Recordings sit in `.media-frame`, sized to the picture, because Nexis was captured with white outside its rounded corners.
- Wide screens (1100 × 700 and up) give each project its own composition: Nexis split, Ateru phones-first fan, BibleLM book spread with a spine, Halcyra faceplate over the synth, Logscope terminal with a status line. The outgoing world dissolves but keeps its React key; never remount a field during travel.
