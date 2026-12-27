# yoooo.fun

Personal homepage of Purple Mystic (紫玄), deployed with GitHub Pages from
`main`.

## Stack

- Static HTML, CSS, and vanilla JavaScript
- Full-viewport WebGL sakura scene loaded after the first paint
- Responsive layout, dark theme, keyboard-accessible controls, and
  `prefers-reduced-motion` support
- Audio loads only after the user clicks the footer music control

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Homepage markup, metadata, and structured data |
| `index.css` | Scene overlay, centered identity, footer, and responsive rules |
| `app.js` | Daily track rotation, footer music toggle, and deferred scene loading |
| `sakura.js` | WebGL blossom scene with DPR/particle caps and visibility pause |
| `404.html` | Standalone not-found page |
| `assets/` | Avatar and favicon assets |
| `audio/` | 96 kbps AAC versions of the Qin's Moon tracks |
| `scripts/stamp-assets.mjs` | Stamps content versions on CSS and JS references |
| `robots.txt` | Crawler rules and sitemap location |
| `sitemap.xml` | Sitemap for the homepage |
| `CNAME` | GitHub Pages custom domain (`yoooo.fun`) |

## Local preview

The site has no build command. Serve the repository root with any static file
server, for example:

```shell
python3 -m http.server 8080
```

Then open <http://127.0.0.1:8080/>.

## Asset versions

After editing `index.css`, `app.js`, or `sakura.js`, run:

```shell
node scripts/stamp-assets.mjs
```

The script uses only Node.js built-in modules. It computes a short SHA-256
hash for `index.css` and `sakura.js`, writes the corresponding `?v=` query
strings into `index.html` and `app.js`, and then stamps `app.js` itself. The
result is idempotent. Run `node scripts/stamp-assets.mjs --check` to verify
that committed references are current without changing files.

## Scene and audio

The sakura scene keeps the original WebGL particle renderer, but caps device
pixel ratio and particle count and pauses its animation loop while the page is
hidden. It renders a static frame when reduced motion is requested and falls
back to the CSS gradient when WebGL is unavailable. When sustained animation
falls below roughly 28 fps, it lowers the internal render resolution one step
at a time; quality never scales back up during the same page view, avoiding
oscillation. The scene is not fetched while the tab is hidden, and animation
stays paused until the page becomes visible again.

The avatar links to the blog. The footer keeps the annual copyright and a
single-line music toggle: the weekday track is shown there and is fetched only
after clicking it. If loading fails, the next click retries the request. The
audio files in `audio/` are 96 kbps AAC conversions of the previous
`qin_moon/*.mp3` assets.
