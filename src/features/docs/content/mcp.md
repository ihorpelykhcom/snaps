# Connecting Snaps MCP (Antigravity / Claude / Cursor)

**Snaps** exposes a remote **MCP** endpoint at `{{API_ORIGIN}}/mcp`, enabling AI agents to browse device models, extract Magic color palettes, and render static mockups with an optional corner logo.

## MCP Configuration

Add this entry to your MCP client settings (Antigravity, Claude Desktop, or Cursor):

```json
{
  "mcpServers": {
    "snaps": {
      "url": "{{API_ORIGIN}}/mcp",
      "headers": {
        "Authorization": "Bearer ${SNAPS_API_KEY}"
      }
    }
  }
}
```

> The `headers` block is optional — without it, MCP runs on the public fair-use tier (**15 renders/min**, **60/hour**, max 6 MB). Adding your `SNAPS_API_KEY` unlocks owner limits.

---

## Available MCP Tools

| Tool | Parameters | Description |
|---|---|---|
| `list_devices` | `category?`, `query?` | Returns available device models and color variants |
| `render_mockup` | `imageBase64`, `device?`, `variant?`, `image2Base64?`, `device2?`, `background?`, `magicStyle?`, `layout?`, `width?`, `height?`, `text?`, `logoBase64?`, `logoPosition?`, `logoSize?`, `format?` | Renders a static mockup (`png / jpeg / webp / avif`) and returns the image + extracted Magic palette |
| `extract_magic_palette` | `imageBase64` | Extracts 5 Magic studio colors from a screenshot |

## Example AI Prompt

> "Take `./screenshots/desktop.png`, `./screenshots/mobile.png`, and `./brand/logo.png`, render a dual mockup (MacBook Air 13 Silver + iPhone 16 Pro) via Snaps with a Magic background and the logo in the top-left corner, format `webp`, size 1920×1280."
