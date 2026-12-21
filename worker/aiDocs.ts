export function buildCliInstallerScript(origin: string): string {
  return `#!/usr/bin/env bash
set -euo pipefail
mkdir -p "$HOME/.local/bin"
cat > "$HOME/.local/bin/snaps" <<'SNAPS_EOF'
#!/usr/bin/env bash
set -euo pipefail

API="\${SNAPS_URL:-${origin}}/v1/render"
OUT="mockup.png"
TEXT=""
BG="magic"
SIZE="1920x1280"
LAYOUT=""
VARIANT=""
COLORS=""
LOGO=""
FONT=""
DEV1=""
DEV2=""
DEV3=""
FILES=()

while [[ \$# -gt 0 ]]; do
  case "\$1" in
    -t|--text) TEXT="\$2"; shift 2 ;;
    -o|--out) OUT="\$2"; shift 2 ;;
    -b|--bg|--background) BG="\$2"; shift 2 ;;
    -s|--size) SIZE="\$2"; shift 2 ;;
    -l|--layout) LAYOUT="\$2"; shift 2 ;;
    -c|--colors) COLORS="\$2"; shift 2 ;;
    -v|--variant) VARIANT="\$2"; shift 2 ;;
    -f|--font) FONT="\$2"; shift 2 ;;
    --logo) LOGO="\$2"; shift 2 ;;
    -d|--device) DEV1="\$2"; shift 2 ;;
    --d2|--device2) DEV2="\$2"; shift 2 ;;
    --d3|--device3) DEV3="\$2"; shift 2 ;;
    -h|--help)
      echo "Usage: snaps <img1> [img2] [img3] [-t 'Title'] [-o out.png] [-s 1920x1280] [-b magic|transparent|#hex] [-v 0..4]"
      exit 0 ;;
    *) FILES+=("\$1"); shift ;;
  esac
done

if [[ \${#FILES[@]} -eq 0 ]]; then
  echo "Usage: snaps <img1> [img2] [-t 'Title'] [-o mockup.png]" >&2
  exit 1
fi

ARGS=(-fsSL -X POST "\$API" -F "image=@\${FILES[0]}" -F "background=\$BG" -F "size=\$SIZE")
[[ -n "\$DEV1" ]] && ARGS+=(-F "device=\$DEV1")
[[ \${#FILES[@]} -ge 2 ]] && ARGS+=(-F "image2=@\${FILES[1]}")
[[ -n "\$DEV2" ]] && ARGS+=(-F "device2=\$DEV2")
[[ \${#FILES[@]} -ge 3 ]] && ARGS+=(-F "image3=@\${FILES[2]}")
[[ -n "\$DEV3" ]] && ARGS+=(-F "device3=\$DEV3")
[[ -n "\$LAYOUT" ]] && ARGS+=(-F "layout=\$LAYOUT")
[[ -n "\$TEXT" ]] && ARGS+=(-F "text=\$TEXT")
[[ -n "\$FONT" ]] && ARGS+=(-F "fontFamily=\$FONT")
[[ -n "\$COLORS" ]] && ARGS+=(-F "colors=\$COLORS")
[[ -n "\$VARIANT" ]] && ARGS+=(-F "magicVariant=\$VARIANT")
[[ -n "\$LOGO" ]] && ARGS+=(-F "logo=@\$LOGO")
[[ -n "\${SNAPS_API_KEY:-}" ]] && ARGS+=(-H "Authorization: Bearer \${SNAPS_API_KEY}")

if ! [[ "\$SIZE" =~ ^[0-9]+[xX][0-9]+\$ ]]; then
  echo "Invalid size: \$SIZE (expected WIDTHxHEIGHT, e.g. 1920x1280)" >&2
  exit 1
fi

TMP_SVG="\$(mktemp /tmp/snaps-XXXXXX.svg)"
TMP_HTML=""
trap 'rm -f "\$TMP_SVG" "\$TMP_HTML"' EXIT
curl "\${ARGS[@]}" -o "\$TMP_SVG"

if [[ "\$OUT" == *.svg ]]; then
  mv "\$TMP_SVG" "\$OUT"
elif [[ -n "\$FONT" ]] && (command -v chromium >/dev/null 2>&1 || command -v google-chrome >/dev/null 2>&1); then
  CHROME="\$(command -v chromium || command -v google-chrome)"
  TMP_HTML="\$(mktemp /tmp/snaps-XXXXXX.html)"
  printf '<!doctype html><body style="margin:0;overflow:hidden;background:transparent">%s</body>' "\$(cat "\$TMP_SVG")" > "\$TMP_HTML"
  W="\${SIZE%%[xX]*}"; H="\${SIZE##*[xX]}"
  "\$CHROME" --headless --disable-gpu --hide-scrollbars --default-background-color=00000000 --window-size="\${W:-1920},\${H:-1280}" --screenshot="\$OUT" "file://\$TMP_HTML" 2>/dev/null
  rm -f "\$TMP_HTML"
elif command -v rsvg-convert >/dev/null 2>&1; then
  W="\${SIZE%%[xX]*}"
  rsvg-convert -w "\${W:-1920}" "\$TMP_SVG" -o "\$OUT"
elif command -v magick >/dev/null 2>&1; then
  magick "\$TMP_SVG" "\$OUT"
else
  OUT="\${OUT%.*}.svg"
  mv "\$TMP_SVG" "\$OUT"
fi
echo "Saved \$OUT"
SNAPS_EOF
chmod +x "$HOME/.local/bin/snaps"
echo "Installed snaps CLI to $HOME/.local/bin/snaps"
`
}

export function buildLlmsTxt(origin: string): string {
  return `# Snaps — Static Device Mockup API & MCP

> Base URL: ${origin}
> OpenAPI Spec: ${origin}/v1/openapi.json
> MCP Endpoint: ${origin}/mcp

Snaps renders studio-grade static device mockups (MacBook, iPhone, iPad, iMac, Android, Windows) with Magic mesh gradients, shadows, optional headings, and corner logos directly on the Cloudflare Edge.

## Endpoints

- \`GET ${origin}/health\` — Service status, model count, and active rate limits
- \`GET ${origin}/v1/devices?category=&q=\` — List all 54 device models and color variants
- \`POST ${origin}/v1/render\` — Render 1–3 devices into an SVG mockup (\`multipart/form-data\` or \`application/json\`)
- \`POST ${origin}/mcp\` — Model Context Protocol (JSON-RPC 2.0) with \`list_devices\` & \`render_mockup\`
- \`GET ${origin}/v1/openapi.json\` — Full OpenAPI 3.0.3 specification

## Quick curl Examples

### 1. Dual Device (MacBook + iPhone Overlap) + Heading + Magic Background
\`\`\`bash
curl -fsSL -X POST "${origin}/v1/render" \\
  -F "image=@./desktop.png" \\
  -F "device=macbook-air-13" \\
  -F "variant=midnight" \\
  -F "image2=@./mobile.png" \\
  -F "device2=iphone-16-pro" \\
  -F "variant2=natural titanium" \\
  -F "layout=overlap-right" \\
  -F "background=magic" \\
  -F "colors=#faf7fb,#50184a,#3da7b5,#d97a1f" \\
  -F "magicVariant=0" \\
  -F "text=My Product" \\
  -F "size=1920x1280" \\
  -o mockup.svg
\`\`\`

### 2. Single Device + Corner Logo
\`\`\`bash
curl -fsSL -X POST "${origin}/v1/render" \\
  -F "image=@./screen.png" \\
  -F "device=macbook-air-13" \\
  -F "background=magic" \\
  -F "logo=@./logo.png" \\
  -F "logoPosition=top-left" \\
  -F "size=1920x1280" \\
  -o single.svg
\`\`\`

## Parameters (\`POST /v1/render\`)

| Field | Type | Default | Description |
|---|---|---|---|
| \`image\` | file / base64 | required | Primary screenshot (\`imageBase64\` in JSON) |
| \`device\` | string | \`macbook-air-13\` | Model ID or partial name from \`/v1/devices\` |
| \`variant\` | string | first | Hardware finish (\`silver\`, \`midnight\`, \`natural titanium\`, etc.) |
| \`image2\`, \`image3\` | file / base64 | — | Optional 2nd & 3rd device screenshots (\`image2Base64\`, \`image3Base64\`) |
| \`device2\`, \`device3\` | string | \`iphone-16-pro\`, \`ipad-pro-11\` | Models for 2nd & 3rd devices |
| \`variant2\`, \`variant3\` | string | first | Finishes for 2nd & 3rd devices |
| \`layout\` | enum | \`overlap-right\` | \`overlap-right\`, \`overlap-left\`, \`side-by-side\`, \`single\` |
| \`background\` | string | \`magic\` | \`magic\`, \`transparent\`, or HEX color (\`#18181b\`) |
| \`colors\` | string / string[] | — | Up to 4 HEX colors for Magic corners (comma-separated in form-data) |
| \`magicVariant\` | integer | \`0\` | \`0..4\` — rotates the 4 Magic corner colors |
| \`size\` | string | \`1920x1280\` | \`WIDTHxHEIGHT\` (or \`width\` & \`height\` numbers) |
| \`padding\` | integer | \`72\` | Outer canvas padding in px (\`0..260\`) |
| \`text\` | string | — | Optional heading text (max 120 chars) |
| \`textPosition\` | enum | \`top\` | \`top\` or \`bottom\` |
| \`textColor\` | string | \`#ffffff\` | Heading HEX color |
| \`fontFamily\` | string | \`Inter\` | Font family name |
| \`logo\` | file / base64 | — | Optional corner logo (\`logoBase64\` in JSON) |
| \`logoPosition\` | enum | \`top-left\` | \`top-left\`, \`top-right\`, \`bottom-left\`, \`bottom-right\` |
| \`logoSize\` | integer | \`64\` | Logo height in px (\`24..200\`) |

## Auth & Rate Limits

- **Public tier**: 15 renders/min, 60 renders/hour per IP, max 6 MB payload, max 2560x1600.
- **Owner tier**: pass \`Authorization: Bearer <SNAPS_API_KEY>\` (or \`X-API-Key\`) for 300/min, 12 MB, 4K (3840x2160).
`
}

export function buildOpenApiSpec(origin: string) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Snaps Mockup API',
      version: '1.2.0',
      description:
        'Edge mockup API & MCP server for snaps.ihorpelykh.com. Supports 1-3 devices, overlap/side-by-side layouts, Magic mesh corners, headings, and corner logos. See /llms.txt for AI-ready docs.',
    },
    servers: [{ url: origin }],
    paths: {
      '/llms.txt': { get: { summary: 'AI-readable plain-text documentation', responses: { '200': { description: 'Markdown docs' } } } },
      '/health': { get: { summary: 'Health check & tier limits', responses: { '200': { description: 'OK' } } } },
      '/v1/devices': {
        get: {
          summary: 'List all 54 device models and color variants',
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' } },
            { name: 'q', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Device catalog JSON' } },
        },
      },
      '/v1/render': {
        post: {
          summary: 'Compose a 1-3 device static SVG mockup on the Cloudflare Edge',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['image'],
                  properties: {
                    image: { type: 'string', format: 'binary' },
                    device: { type: 'string', default: 'macbook-air-13' },
                    variant: { type: 'string' },
                    image2: { type: 'string', format: 'binary' },
                    device2: { type: 'string', default: 'iphone-16-pro' },
                    variant2: { type: 'string' },
                    image3: { type: 'string', format: 'binary' },
                    device3: { type: 'string' },
                    variant3: { type: 'string' },
                    layout: { type: 'string', enum: ['overlap-right', 'overlap-left', 'side-by-side', 'single'] },
                    background: { type: 'string', default: 'magic' },
                    colors: { type: 'string', description: 'Comma-separated HEX colors (e.g. #faf7fb,#50184a,#3da7b5,#d97a1f)' },
                    magicVariant: { type: 'integer', minimum: 0, maximum: 4 },
                    size: { type: 'string', default: '1920x1280' },
                    padding: { type: 'integer', default: 72 },
                    text: { type: 'string', maxLength: 120 },
                    textPosition: { type: 'string', enum: ['top', 'bottom'] },
                    textColor: { type: 'string', default: '#ffffff' },
                    fontFamily: { type: 'string' },
                    logo: { type: 'string', format: 'binary' },
                    logoPosition: { type: 'string', enum: ['top-left', 'top-right', 'bottom-left', 'bottom-right'] },
                    logoSize: { type: 'integer', default: 64 },
                  },
                },
              },
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['imageBase64'],
                  properties: {
                    imageBase64: { type: 'string' },
                    device: { type: 'string' },
                    variant: { type: 'string' },
                    image2Base64: { type: 'string' },
                    device2: { type: 'string' },
                    variant2: { type: 'string' },
                    image3Base64: { type: 'string' },
                    device3: { type: 'string' },
                    variant3: { type: 'string' },
                    layout: { type: 'string', enum: ['overlap-right', 'overlap-left', 'side-by-side', 'single'] },
                    background: { type: 'string', default: 'magic' },
                    colors: { type: 'array', items: { type: 'string' } },
                    magicVariant: { type: 'integer', minimum: 0, maximum: 4 },
                    width: { type: 'integer' },
                    height: { type: 'integer' },
                    size: { type: 'string' },
                    padding: { type: 'integer' },
                    text: { type: 'string' },
                    textPosition: { type: 'string', enum: ['top', 'bottom'] },
                    textColor: { type: 'string' },
                    fontFamily: { type: 'string' },
                    logoBase64: { type: 'string' },
                    logoPosition: { type: 'string', enum: ['top-left', 'top-right', 'bottom-left', 'bottom-right'] },
                    logoSize: { type: 'integer' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Rendered SVG mockup', content: { 'image/svg+xml': {} } },
            '401': { description: 'API key required when SNAPS_REQUIRE_AUTH=true' },
            '413': { description: 'Payload exceeds tier limit' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
    },
  }
}
