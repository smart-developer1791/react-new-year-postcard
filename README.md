<div align="center">

# ❄ Winter Wishes

**A full-screen New Year postcard with Alpine backdrops and interactive snowfall**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](#netlify)
[![MIT License](https://img.shields.io/badge/License-MIT-E3B341?style=for-the-badge)](LICENSE)

*Write a greeting, customize the winter scene, and share the postcard as a link.*

</div>

---

## ✨ Highlights

- Three responsive Alpine backdrops with an optional WebGL2 frost dissolve and a CSS crossfade fallback.
- A customizable garland, frosted glass, and two firs whose branches catch falling snow.
- A snowdrift that builds up along the bottom of the viewport. Sweep it with a mouse, a finger, or the keyboard.
- A live editor for greetings, weather, decorations, and artwork, with built-in looks and JSON import and export.
- Shareable recipient links, motion controls, and support for reduced motion.

## 🎄 Use the postcard

| Control | Action |
| --- | --- |
| Landscape buttons | Switch between the three backdrops |
| **Broom** | Move the mouse or drag a finger across the snow to sweep it |
| Arrow keys with focus on the scene | Move the active broom |
| **Pause motion** | Hold the animation while keeping the broom available |
| **H** in the author view | Open or close **Postcard settings** |
| **Escape** | Close the editor or leave broom mode |

Open **Postcard settings** to preview changes in the same full-screen scene.

### Customize the scene

- **Scene** selects a backdrop, transition and slideshow timing.
- **Weather** controls snowfall, wind, the accumulation on the ground and branches, and the amount of frost.
- **Decorations** controls the top garland, the visible portion of the firs and optional hanging ornaments. All placement is relative to the viewport.
- **Artwork** edits SVG markup live or replaces an element with SVG, PNG or WebP. Each default has a standalone SVG and corresponding PNG download.
- **Looks & presets** contains built-in and browser-local presets, with JSON import and export. Settings files from Alpine Afterglow can also be imported.

## 💌 Share a greeting

1. Open the published site and edit **Greeting** under **Postcard settings**.
2. Select **Copy postcard link**. The URL fragment carries the optional recipient and the message.
3. Share the complete address. If you use a URL shortener, include the part after `#`. Recipients can switch backdrops, pause motion, and use the broom.

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Interface | React 19, TypeScript 5.9, Lucide React, CSS |
| Rendering | Canvas 2D for snow and decorations, WebGL2 and GLSL for the frost dissolve |
| State | localStorage for settings and saved looks, IndexedDB for artwork, URL fragments for greetings |
| Build | Vite 8, npm, Node.js 24.14.0 |
| Hosting | Netlify or Cloudflare Pages |

## 🧱 Architecture

The decoration canvas redraws when the viewport or layer settings change. A second canvas handles the weather. A small alpha map of the fir artwork supplies the ledges that catch falling flakes. The ground and branches keep bounded snow profiles in memory. The broom removes snow along its path and lifts a short puff of powder while the animation runs. Hidden tabs and the reduced-motion preference suspend animation.

The postcard loads the editor on demand. The WebGL2 frost dissolve runs during slide changes and falls back to a CSS crossfade when the browser cannot render the shader.

## 🗂️ Project Structure

```text
react-new-year-postcard/
├── public/
│   ├── decorations/   # Default SVG and PNG artwork
│   ├── fonts/         # Local fonts and licenses
│   └── images/        # Alpine backdrops and thumbnails
├── src/
│   ├── assets/        # Artwork uploads and storage
│   ├── atmosphere/    # Decoration canvas, snowfall, and accumulation
│   ├── card/          # Backdrops, frost dissolve, broom input, and greeting links
│   ├── config/        # Settings, presets, and browser storage
│   ├── studio/        # On-demand postcard editor
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
├── .node-version
├── netlify.toml
├── package.json
├── vite.config.ts
└── wrangler.jsonc
```

## 🚀 Local Development

Use the Node.js version pinned in `.node-version`.

```bash
npm ci
npm run dev
```

`npm run build` checks TypeScript and writes the static site to `dist/`. `npm run preview` serves the production build locally.

## 🌐 Deployment

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

Choose **Add new project** → **Import a Git repository**, connect GitHub and select the repository and production branch.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank for a standalone repository. Use `react-new-year-postcard` if the project is inside a larger repository. |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.14.0` from `.node-version` |

Netlify reads the build settings from [netlify.toml](netlify.toml). Choose **Publish** and open the site URL to create a postcard. [Netlify guide for Vite](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

### Cloudflare Pages

[![Open Cloudflare Pages](https://img.shields.io/badge/Deploy_to-Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://dash.cloudflare.com/?to=/:account/workers-and-pages)

Choose **Create application**, **Continue to Pages** and **Import an existing Git repository**. Select the repository and its production branch.

| Setting | Value |
| --- | --- |
| Project name | `react-new-year-postcard` |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank for a standalone repository. Use `react-new-year-postcard` in this workspace layout. |

Choose **Save and Deploy**. The app runs in the browser and needs no environment variables.

## Credits

The Alpine backdrops were made with ImageGen. The postcard uses Instrument Serif and Inter. [Font licenses](public/fonts/)

## 📄 License

The application code is licensed under [MIT](LICENSE).
