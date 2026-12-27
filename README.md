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
| `CNAME` | GitHub Pages custom domain (`yoooo.fun`) |

## Local preview

The site has no build command. Serve the repository root with any static file
server, for example:

```shell
python3 -m http.server 8080
```

Then open <http://127.0.0.1:8080/>.

## Scene and audio

The sakura scene keeps the original WebGL particle renderer, but caps device
pixel ratio and particle count and pauses its animation loop while the page is
hidden. It renders a static frame when reduced motion is requested and falls
back to the CSS gradient when WebGL is unavailable.

The avatar links to the blog. The footer keeps the annual copyright and a
single-line music toggle: the weekday track is shown there and is fetched only
after clicking it. The audio files in `audio/` are 96 kbps AAC conversions of
the previous `qin_moon/*.mp3` assets.
