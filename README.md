# Snaps

Studio-grade device mockup editor, CLI, REST API, MCP server, and Cloudflare Worker.

Wrap 1–3 screenshots in MacBook, iPhone, iPad, iMac, Android, or Windows device frames with Magic mesh gradients, adaptive drop shadows, headings, callouts, and optional corner logos — right in your browser or automated via API, CLI, and MCP.

## Features

- **Browser Editor** — Paste (`Ctrl/⌘+V`), drag-and-drop, or upload screenshots onto 1–3 devices with automatic aspect-ratio detection and frame switching.
- **Magic Mesh Gradients** — Extracts color palettes directly from your primary screenshot, with editable color swatches and corner rotation (`R`).
- **Multi-Slide Carousels** — Build up to 10 slides with shared or custom styling, undo/redo history, and saved style presets.
- **Persistent Workspace** — Automatically saves workspace state in `localStorage` and uploaded screenshot blobs in IndexedDB so your work survives page reloads.
- **Shareable Preset Links** — Serialize non-image styling (background, padding, shadows, radius, layout, frame, text) into a `#preset=<base64url>` URL hash and share it with one click.
- **Flexible Exports** — Export PNG, JPEG, WebP, AVIF (with automatic fallback extension matching), SVG, multi-slide `.ZIP` archives, and a 4-size **Social Pack** (`X/Twitter 1600×900`, `Instagram 1080×1350`, `LinkedIn 1200×627`, `Square 1080×1080`). Canvas dimensions are safely capped at `8192px` per axis.
- **Mobile Preview** — Dismiss the desktop recommendation notice on `< 800px` screens to preview the canvas read-only, copy a share link, or open `/docs`.
- **Edge API & Caching** — Cloudflare Workers runtime with SHA-256 Cache API caching (`X-Snaps-Cache: HIT | MISS`) for identical `POST /v1/render` requests.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, `lucide-react`, `html-to-image`, `jszip`
- **Local Server & CLI:** Node.js, `sharp`, `@modelcontextprotocol/sdk`
- **Edge Runtime:** Cloudflare Workers (static assets + edge SVG renderer + Cache API)
- **Tooling:** `pnpm`, Oxlint, `node --test`, GitHub Actions

## Quick Start

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite to launch the editor.

### Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Vite dev server |
| `pnpm build` | Type-check (`tsc -b`) and build the web app |
| `pnpm typecheck` | Run TypeScript type checking without emitting |
| `pnpm test` | Run unit tests via `node --test` |
| `pnpm lint` | Run Oxlint |
| `pnpm api` | Start the local Node HTTP API (`server/api.ts`) |
| `pnpm cli -- <img.png>` | Render a mockup from the CLI (`server/cli.ts`) |
| `pnpm mcp` | Start the stdio MCP server (`server/mcp.ts`) |
| `pnpm deploy` | Build and deploy to Cloudflare Workers (`wrangler deploy`) |

## Keyboard Shortcuts

Press `?` inside the editor to open the shortcuts modal.

| Shortcut | Action |
| --- | --- |
| `1` / `2` / `3` / `4` | Switch left panel tabs (Slide, Mockup, Text, Callout) |
| `[` / `]` | Toggle left / right sidebars |
| `Ctrl/⌘ + Z` | Undo |
| `Ctrl/⌘ + Shift + Z` | Redo |
| `Ctrl/⌘ + V` | Paste screenshot from clipboard |
| `R` | Shuffle / rotate Magic background |
| `Ctrl/⌘ + S` | Export PNG |

## REST API

### Local Server

```bash
pnpm api
# Listening on http://localhost:3456
```

### Endpoints

| Method & Path | Description |
| --- | --- |
| `GET /health` | Service status, catalog summary, and rate limits |
| `GET /v1/devices?category=&q=` | List device models and color variants |
| `POST /v1/render` | Render a mockup (`multipart/form-data` or `application/json`) |
| `GET /v1/openapi.json` | OpenAPI 3.0.3 specification |
| `GET /llms.txt` | Concise agent-readable documentation (Worker) |
| `GET /cli` | Standalone shell installer script (Worker) |
| `POST /mcp` | JSON-RPC 2.0 MCP endpoint |

### Example

```bash
curl -fsSL -X POST "http://localhost:3456/v1/render" \
  -F "image=@./screen.png" \
  -F "device=macbook-air-13" \
  -F "background=magic" \
  -F "text=Launch Day" \
  -o mockup.png
```

## CLI & MCP Server

### CLI

```bash
pnpm cli -- ./desktop.png -d macbook-air-13 -t "My App" -o ./out.png
pnpm cli -- --list-devices
```

The Cloudflare Worker also serves a standalone shell installer at `GET /cli` that calls the edge `/v1/render` endpoint.

### MCP Server (Stdio)

```bash
pnpm mcp
```

Tools exposed:
- `list_devices` — Filter catalog models and color variants
- `render_mockup` — Render 1–3 local screenshot paths to disk
- `extract_magic_palette` — Extract a 5-color Magic palette from a local image

### MCP Server (HTTP / Worker)

Send JSON-RPC 2.0 requests to `POST /mcp`. Supports `initialize`, `tools/list`, and `tools/call` (`list_devices`, `render_mockup`).

## Privacy & Security

- **Local-first editing:** Screenshots uploaded in the web editor stay in your browser (`blob:` URLs + local IndexedDB). Shareable `#preset=` URLs never include image data.
- **Strict input validation:** API and MCP endpoints accept only image buffers, raw base64, or `data:image/(png|jpeg|webp|avif|gif);base64,...` URLs (no SVG/HTML injection or arbitrary local file reads).
- **SVG & CSS sanitization:** Color values are strictly validated and XML text/palette values are escaped before rendering.
- **Rate limiting & limits:** Sliding-window per-IP rate limiting (`429`), strict payload size limits (`413`), and constant-time API key comparison (`timingSafeEqual`).
- **Security headers:** Responses attach `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy`.

## Deploy to Cloudflare Workers

Configured via `wrangler.jsonc` with static assets from `./dist` and Worker routes for `/health`, `/llms.txt`, `/cli`, `/v1/*`, and `/mcp`.

```bash
pnpm deploy
```

Set your custom domain route in `wrangler.jsonc` (currently configured for `snaps.ihorpelykh.com`).

### Optional Worker Environment Variables / Secrets

- `SNAPS_API_KEY` — Enables the owner tier (higher rate limits, 12 MB payload, 4K output). Set with `wrangler secret put SNAPS_API_KEY`.
- `SNAPS_REQUIRE_AUTH` — Set to `"true"` to require `Authorization: Bearer <SNAPS_API_KEY>` (or `X-API-Key`) on `/v1/render` and `/mcp`.

Public tier defaults: 15 renders/min, 60 renders/hour per IP, 6 MB max payload, 2560×1600 max output.

CI/CD workflows live in `.github/workflows/ci.yml` (typecheck, build, test) and `.github/workflows/deploy.yml` (deploys when `CLOUDFLARE_API_TOKEN` is configured).

## License

MIT
