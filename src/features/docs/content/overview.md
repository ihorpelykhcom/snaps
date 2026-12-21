# Snaps — Mockup Studio & API

**Snaps** (`{{API_ORIGIN}}`) is a fast studio for creating crisp static device mockups across **54 real device models** (154 color variants: MacBook, iPhone, iPad, Studio Display, iMac, Pixel, Dell XPS, Surface) with **Magic Gradients** automatically extracted from your screenshots, multi-slide carousels, and **PNG / JPEG / WebP / AVIF / SVG / ZIP** export.

---

## Ways to use Snaps

| Mode | Endpoint / Tool | Best for |
|---|---|---|
| **Web Studio** | `{{API_ORIGIN}}` | Interactive editor, Smart Auto-Detect, Google Fonts, Callouts (Badge, Arrow, Logo), 3D Tilt, ZIP export |
| **HTTP API (`curl`)** | `{{API_ORIGIN}}/v1/render` | Rendering mockups from any folder via `curl`, shell scripts, or CI/CD |
| **MCP for AI** | `{{API_ORIGIN}}/mcp` | Connecting Claude, Cursor, or Antigravity to render mockups directly |

---

## Health Check

```bash
curl {{API_ORIGIN}}/health
```

```json
{
  "ok": true,
  "service": "snaps-api",
  "models": 54
}
```
