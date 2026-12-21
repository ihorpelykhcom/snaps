import fs from 'node:fs'
import path from 'node:path'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { MOCKUP_CATALOG } from '../src/data/mockupCatalog.ts'
import {
  extractPaletteFromBuffer,
  renderShot,
  type HeadlessFormat,
  type HeadlessLayout,
  type HeadlessMagicStyle,
  type LogoPosition,
  type RenderDeviceInput,
} from './render.ts'

const server = new Server(
  { name: 'snaps-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } },
)

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'list_devices',
      description:
        'List all available Snaps mockup device models and color variants (MacBook, iPhone, iPad, Mac Desktop, Android, Windows).',
      inputSchema: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            description: 'Optional category filter (e.g. MacBook, iOS, iPadOS, Mac Desktop)',
          },
          query: {
            type: 'string',
            description: 'Optional search substring (e.g. "iphone 16", "macbook pro")',
          },
        },
      },
    },
    {
      name: 'render_mockup',
      description:
        'Render a studio-quality static device mockup PNG/JPEG/WebP from 1 to 3 local screenshot paths and save it to disk.',
      inputSchema: {
        type: 'object',
        required: ['imagePath', 'outputPath'],
        properties: {
          imagePath: { type: 'string', description: 'Absolute path to the primary screenshot' },
          device: {
            type: 'string',
            description: 'Device model ID or name (default: macbook-macbook-air-13)',
          },
          variant: { type: 'string', description: 'Color variant (e.g. silver, space-black)' },
          image2Path: { type: 'string', description: 'Optional 2nd screenshot path' },
          device2: { type: 'string', description: 'Optional 2nd device (default: ios-iphone-16-pro)' },
          variant2: { type: 'string', description: 'Optional 2nd device color' },
          image3Path: { type: 'string', description: 'Optional 3rd screenshot path' },
          device3: { type: 'string', description: 'Optional 3rd device (default: iPad Pro 11)' },
          background: {
            type: 'string',
            description: '"magic" (auto-extracted from screenshot), "transparent", or "#hex"',
          },
          magicStyle: {
            type: 'string',
            enum: ['mesh', 'dark', 'soft', 'diagonal'],
            description: 'Magic gradient style (default: mesh)',
          },
          layout: {
            type: 'string',
            enum: ['overlap-right', 'side-by-side', 'overlap-left', 'single'],
          },
          width: { type: 'number', description: 'Canvas width in px (default: 1920)' },
          height: { type: 'number', description: 'Canvas height in px (default: 1280)' },
          text: { type: 'string', description: 'Optional heading text overlay' },
          textPosition: { type: 'string', enum: ['top', 'bottom'] },
          logoPath: { type: 'string', description: 'Optional path to logo image overlay' },
          logoPosition: {
            type: 'string',
            enum: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
          },
          logoSize: { type: 'number', description: 'Logo height in px (default: 64)' },
          format: { type: 'string', enum: ['png', 'jpeg', 'webp', 'avif'] },
          outputPath: { type: 'string', description: 'Absolute output file path to write' },
        },
      },
    },
    {
      name: 'extract_magic_palette',
      description:
        'Extract a 5-color Magic studio palette (site base, primary brand, contrasting accent) from a local screenshot.',
      inputSchema: {
        type: 'object',
        required: ['imagePath'],
        properties: {
          imagePath: { type: 'string', description: 'Absolute path to image file' },
        },
      },
    },
  ],
}))

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params

  if (name === 'list_devices') {
    const cat = typeof args.category === 'string' ? args.category.toLowerCase().trim() : ''
    const q = typeof args.query === 'string' ? args.query.toLowerCase().trim() : ''
    const items = MOCKUP_CATALOG.filter((m) => {
      if (cat && m.category.toLowerCase() !== cat) return false
      if (q && !m.name.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) return false
      return true
    }).map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      resolution: m.resolution,
      variants: m.variants.map((v) => v.label),
    }))
    return {
      content: [{ type: 'text', text: JSON.stringify({ total: items.length, devices: items }, null, 2) }],
    }
  }

  if (name === 'extract_magic_palette') {
    const imgPath = String(args.imagePath)
    const buf = fs.readFileSync(imgPath)
    const palette = await extractPaletteFromBuffer(buf)
    return {
      content: [{ type: 'text', text: JSON.stringify({ imagePath: imgPath, palette }, null, 2) }],
    }
  }

  if (name === 'render_mockup') {
    const devices: RenderDeviceInput[] = [
      {
        image: fs.readFileSync(path.resolve(String(args.imagePath))),
        device: typeof args.device === 'string' ? args.device : undefined,
        variant: typeof args.variant === 'string' ? args.variant : undefined,
      },
    ]
    if (typeof args.image2Path === 'string' && args.image2Path) {
      devices.push({
        image: fs.readFileSync(path.resolve(args.image2Path)),
        device: typeof args.device2 === 'string' ? args.device2 : undefined,
        variant: typeof args.variant2 === 'string' ? args.variant2 : undefined,
      })
    }
    if (typeof args.image3Path === 'string' && args.image3Path) {
      devices.push({
        image: fs.readFileSync(path.resolve(args.image3Path)),
        device: typeof args.device3 === 'string' ? args.device3 : undefined,
      })
    }

    const outputPath = path.resolve(String(args.outputPath))
    const result = await renderShot({
      devices,
      background: typeof args.background === 'string' ? args.background : 'magic',
      magicStyle: (args.magicStyle as HeadlessMagicStyle) || 'mesh',
      layout: (args.layout as HeadlessLayout) || undefined,
      width: typeof args.width === 'number' ? args.width : undefined,
      height: typeof args.height === 'number' ? args.height : undefined,
      text: typeof args.text === 'string' ? args.text : undefined,
      textPosition: (args.textPosition as 'top' | 'bottom') || 'top',
      logo:
        typeof args.logoPath === 'string' && args.logoPath
          ? fs.readFileSync(path.resolve(args.logoPath))
          : undefined,
      logoPosition: (args.logoPosition as LogoPosition) || undefined,
      logoSize: typeof args.logoSize === 'number' ? args.logoSize : undefined,
      format: (args.format as HeadlessFormat) || 'png',
    })

    fs.mkdirSync(path.dirname(outputPath), { recursive: true })
    fs.writeFileSync(outputPath, result.buffer)

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              ok: true,
              outputPath,
              width: result.width,
              height: result.height,
              format: result.format,
              palette: result.palette,
            },
            null,
            2,
          ),
        },
      ],
    }
  }

  throw new Error(`Unknown tool: ${name}`)
})

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch((err) => {
  console.error('Snaps MCP fatal error:', err)
  process.exit(1)
})
