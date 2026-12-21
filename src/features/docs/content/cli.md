# Quick Terminal CLI (`snaps`)

Install the lightweight `snaps` command in one line — then render 1–3 screenshots into PNG or SVG from **any folder** without typing `curl -F ...` flags.

## 1. One-Line Install

```bash
curl -fsSL {{API_ORIGIN}}/cli | bash
```

> Installs `~/.local/bin/snaps`. Make sure `~/.local/bin` is in your `PATH`.

## 2. Usage in Any Folder

```bash
# Single screenshot -> mockup.png
snaps ./screen.png

# Dual (Desktop + Mobile overlap) + Title -> mockup.png
snaps ./desktop.png ./mobile.png -t "KROK by Sandra" -o mockup.png

# Custom corner rotation (0..4) & 4K size
snaps *.png -t "Release v2" -v 2 -s 2560x1600 -o release.png
```

## 3. Flags

| Flag | Description | Default |
|---|---|---|
| `-t, --text` | Heading text above devices | — |
| `-f, --font` | Google Font family (e.g. `Pacifico`, `Unbounded`) | `Inter` |
| `-o, --out` | Output path (`.png` via `rsvg-convert` or `.svg`) | `mockup.png` |
| `-d, --device` | Primary device model ID (`macbook-air-13`, `iphone-16-pro`) | auto |
| `-l, --layout` | `overlap-right`, `overlap-left`, `side-by-side`, `single` | `overlap-right` |
| `-b, --bg` | `magic`, `transparent`, or HEX color | `magic` |
| `-c, --colors` | Comma-separated Magic corner HEX colors | auto |
| `-v, --variant` | Magic corner rotation `0..4` | `0` |
| `-s, --size` | Canvas resolution `WIDTHxHEIGHT` | `1920x1280` |
| `--logo` | Optional corner logo image | — |

> Public fair-use tier allows **15 renders/min** (60/hour, max 6 MB). Export `SNAPS_API_KEY` in your shell profile for higher limits.
