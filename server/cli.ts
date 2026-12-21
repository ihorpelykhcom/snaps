#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { MOCKUP_CATALOG } from '../src/data/mockupCatalog.ts'
import {
  renderShot,
  type HeadlessFormat,
  type HeadlessLayout,
  type HeadlessMagicStyle,
  type RenderDeviceInput,
} from './render.ts'

function parseArgs(argv: string[]) {
  const args: Record<string, string | boolean> = {}
  const positional: string[] = []
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token.startsWith('--')) {
      const key = token.slice(2)
      const next = argv[i + 1]
      if (!next || next.startsWith('-')) {
        args[key] = true
      } else {
        args[key] = next
        i++
      }
    } else if (token.startsWith('-') && token.length === 2) {
      const shortMap: Record<string, string> = {
        d: 'device',
        v: 'variant',
        b: 'bg',
        o: 'out',
        s: 'size',
        t: 'text',
        l: 'layout',
        f: 'format',
        h: 'help',
      }
      const key = shortMap[token[1]] ?? token[1]
      const next = argv[i + 1]
      if (!next || next.startsWith('-')) {
        args[key] = true
      } else {
        args[key] = next
        i++
      }
    } else {
      positional.push(token)
    }
  }
  return { args, positional }
}

function printHelp() {
  console.log(`
Snaps CLI — Render studio device mockups from any folder

Usage:
  snaps <image.png> [options]

Options:
  -d, --device <name>       Device model (e.g. macbook-air-13, iphone-16-pro, imac-24)
  -v, --variant <color>     Color finish (e.g. silver, space-black, natural-titanium)
  --image2 <path>           Optional 2nd screenshot (for dual/trio mockup)
  --device2 <name>          Optional 2nd device model
  --variant2 <color>        Optional 2nd device color
  --image3 <path>           Optional 3rd screenshot (for trio mockup)
  --device3 <name>          Optional 3rd device model
  -b, --bg <mode>           Background: magic (default), transparent, or #hex
  --style <name>            Magic style: mesh (default), dark, soft, diagonal
  -l, --layout <name>       overlap-right (default), side-by-side, overlap-left, single
  -s, --size <WxH>          Output size (default: 1920x1280)
  -t, --text <string>       Optional heading text
  -f, --format <fmt>        png (default), jpeg, webp
  -o, --out <path>          Output file path (default: ./snaps-mockup.<format>)
  --list-devices            List all 54 available device models
  -h, --help                Show help
`)
}

async function main() {
  const { args, positional } = parseArgs(process.argv.slice(2))

  if (args.help) {
    printHelp()
    return
  }

  if (args['list-devices']) {
    for (const m of MOCKUP_CATALOG) {
      const variants = m.variants.map((v) => v.label).join(', ')
      console.log(`${m.id.padEnd(40)} [${m.category}] ${m.name} (${variants})`)
    }
    return
  }

  const primaryPath = (args.image as string) || positional[0]
  if (!primaryPath) {
    printHelp()
    process.exit(1)
  }

  const devices: RenderDeviceInput[] = [
    {
      image: fs.readFileSync(path.resolve(primaryPath)),
      device: args.device as string | undefined,
      variant: args.variant as string | undefined,
    },
  ]

  if (typeof args.image2 === 'string') {
    devices.push({
      image: fs.readFileSync(path.resolve(args.image2)),
      device: args.device2 as string | undefined,
      variant: args.variant2 as string | undefined,
    })
  }
  if (typeof args.image3 === 'string') {
    devices.push({
      image: fs.readFileSync(path.resolve(args.image3)),
      device: args.device3 as string | undefined,
      variant: args.variant3 as string | undefined,
    })
  }

  const format = ((args.format as string) || 'png') as HeadlessFormat
  const outPath = path.resolve((args.out as string) || `./snaps-mockup.${format}`)

  let width: number | undefined
  let height: number | undefined
  if (typeof args.size === 'string') {
    const m = args.size.match(/^(\d{3,4})[x×:](\d{3,4})$/i)
    if (m) {
      width = Number(m[1])
      height = Number(m[2])
    }
  }

  const result = await renderShot({
    devices,
    background: (args.bg as string) || 'magic',
    magicStyle: (args.style as HeadlessMagicStyle) || 'mesh',
    layout: (args.layout as HeadlessLayout) || undefined,
    width,
    height,
    text: (args.text as string) || undefined,
    format,
  })

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, result.buffer)
  console.log(
    `Saved ${outPath} (${result.width}×${result.height} ${result.format.toUpperCase()}, palette: ${result.palette.join(', ')})`,
  )
}

main().catch((err) => {
  console.error('Snaps CLI error:', err instanceof Error ? err.message : err)
  process.exit(1)
})
