# Render a Mockup via curl

The `POST {{API_ORIGIN}}/v1/render` endpoint accepts `multipart/form-data` (1–3 screenshots + optional corner logo) or `application/json` and returns a studio-grade SVG mockup (`image/svg+xml`).

> **AI-ready docs:** Point any AI agent to [`{{API_ORIGIN}}/llms.txt`]({{API_ORIGIN}}/llms.txt) or [`{{API_ORIGIN}}/v1/openapi.json`]({{API_ORIGIN}}/v1/openapi.json) to learn every parameter and device ID automatically.

---

## 1. Single Device + Magic Background + Corner Logo

```bash
curl -X POST {{API_ORIGIN}}/v1/render \
  -F "image=@./screenshot.png" \
  -F "device=macbook-air-13" \
  -F "variant=silver" \
  -F "background=magic" \
  -F "magicStyle=mesh" \
  -F "logo=@./brand-logo.png" \
  -F "logoPosition=top-left" \
  -F "logoSize=64" \
  -F "size=1920x1280" \
  -F "format=webp" \
  -o mockup.webp
```

## 2. Dual Devices (MacBook + iPhone Overlap) + Heading + Magic Corners

```bash
curl -fsSL -X POST {{API_ORIGIN}}/v1/render \
  -F "image=@./desktop.png" \
  -F "device=macbook-air-13" \
  -F "variant=midnight" \
  -F "image2=@./mobile.png" \
  -F "device2=iphone-16-pro" \
  -F "variant2=natural titanium" \
  -F "layout=overlap-right" \
  -F "background=magic" \
  -F "colors=#faf7fb,#50184a,#3da7b5,#d97a1f" \
  -F "magicVariant=0" \
  -F "text=KROK by Sandra" \
  -F "size=1920x1280" \
  -o duo-mockup.svg
```

## 3. Transparent PNG or AVIF

```bash
curl -X POST {{API_ORIGIN}}/v1/render \
  -F "image=@./mobile.png" \
  -F "device=iphone-16-pro" \
  -F "background=transparent" \
  -F "size=1080x1920" \
  -F "format=avif" \
  -o phone.avif
```

---

## Request Parameters

| Field | Type | Default | Description |
|---|---|---|---|
| `image` | file | *required* | Primary screenshot (also supports `image2`, `image3`) |
| `device` | string | `macbook-air-13` | Model ID or partial name (`iphone-16-pro`, `imac-24`, `ipad-pro-11`) |
| `variant` | string | first variant | Hardware finish (`silver`, `space black`, `midnight`, `natural titanium`) |
| `fit` | string | `cover-top` | Image fit inside screen: `cover-top`, `cover-center`, `contain` |
| `background` | string | `magic` | `magic`, `transparent`, or hex color (`#18181b`) |
| `magicStyle` | string | `mesh` | Magic gradient style: `mesh`, `dark`, `soft`, `diagonal` |
| `layout` | string | `overlap-right` | `overlap-right`, `side-by-side`, `overlap-left`, `single` |
| `size` | string | `1920x1280` | Output size in pixels (or separate `width` and `height`) |
| `padding` | number | `72` | Outer canvas padding in pixels |
| `text` | string | — | Optional heading text (`textPosition=top|bottom`) |
| `logo` | file | — | Logo image (PNG/SVG/WebP) pinned to one of the 4 corners |
| `logoPosition` | string | `top-left` | `top-left`, `top-right`, `bottom-left`, `bottom-right` |
| `logoSize` | number | `64` | Logo height in pixels (`24–240`) |
| `format` | string | `png` | `png`, `jpeg`, `webp`, or `avif` |

## Response Headers

- `X-Snaps-Width` / `X-Snaps-Height` — exact output pixel dimensions.
- `X-Snaps-Tier` — active tier (`public` or `owner`).
- `X-RateLimit-Limit` / `X-RateLimit-Remaining` / `X-RateLimit-Reset` — per-IP rate limit state.

## Rate Limits & Fair Use

| Tier | Renders / Min | Renders / Hour | Max Payload | Max Resolution |
|---|---|---|---|---|
| **Public** (no key) | 15 | 60 | 6 MB | 2560 × 1600 |
| **Owner** (`Authorization: Bearer <SNAPS_API_KEY>`) | 300 | 5,000 | 12 MB | 3840 × 2160 |

When a limit is exceeded, the API returns `429 Too Many Requests` with a `Retry-After` header.
