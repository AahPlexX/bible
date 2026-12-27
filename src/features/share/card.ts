/** Draws a passage onto a canvas. All backgrounds are generated, so nothing is downloaded. */

export const SHAPES = {
  story: { label: 'Tall', width: 1080, height: 1920 },
  square: { label: 'Square', width: 1080, height: 1080 },
  wide: { label: 'Wide', width: 1920, height: 1080 },
} as const

export const BACKGROUNDS = {
  dawn: { label: 'Dawn', colors: ['#f6d5b1', '#e58f7b', '#6d597a'], ink: '#2b1a24' },
  sea: { label: 'Still water', colors: ['#cfe8ef', '#6fa8b8', '#1f4e66'], ink: '#0c2533' },
  hills: { label: 'Hills', colors: ['#f4ecd2', '#a9b97e', '#3f5a36'], ink: '#1f2a17' },
  night: { label: 'Night sky', colors: ['#0b1026', '#1b2a5a', '#41336b'], ink: '#f7f3e8' },
  paper: { label: 'Paper', colors: ['#faf3e2', '#f3e9d2', '#e9dab4'], ink: '#38301f' },
} as const

export interface CardStyle {
  shape: keyof typeof SHAPES
  background: keyof typeof BACKGROUNDS
  frame: 'none' | 'line' | 'panel'
  position: 'top' | 'middle' | 'bottom'
  align: 'left' | 'center'
  photo?: ImageBitmap
}

function paintBackground(context: CanvasRenderingContext2D, style: CardStyle) {
  const { width, height } = context.canvas
  if (style.photo) {
    const scale = Math.max(width / style.photo.width, height / style.photo.height)
    const [w, h] = [style.photo.width * scale, style.photo.height * scale]
    context.drawImage(style.photo, (width - w) / 2, (height - h) / 2, w, h)
    context.fillStyle = 'rgb(0 0 0 / 0.45)'
    context.fillRect(0, 0, width, height)
    return
  }
  const { colors } = BACKGROUNDS[style.background]
  const gradient = context.createLinearGradient(0, 0, 0, height)
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color))
  context.fillStyle = gradient
  context.fillRect(0, 0, width, height)

  if (style.background === 'night') {
    context.fillStyle = 'rgb(255 255 255 / 0.7)'
    for (let star = 0; star < 160; star++)
      context.fillRect((star * 397) % width, (star * 631) % Math.round(height * 0.7), 3, 3)
  }
  if (style.background === 'hills' || style.background === 'sea') {
    context.fillStyle = 'rgb(255 255 255 / 0.12)'
    for (let band = 0; band < 4; band++) {
      const base = height * (0.68 + band * 0.08)
      context.beginPath()
      context.moveTo(0, base)
      context.quadraticCurveTo(width * (0.2 + band * 0.2), base - height * 0.09, width, base)
      context.lineTo(width, height)
      context.lineTo(0, height)
      context.fill()
    }
  }
}

function wrap(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line)
      line = word
    } else line = candidate
  }
  return [...lines, line]
}

export function drawCard(
  canvas: HTMLCanvasElement,
  text: string,
  citation: string,
  style: CardStyle,
) {
  const { width, height } = SHAPES[style.shape]
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  paintBackground(context, style)

  const margin = Math.round(Math.min(width, height) * 0.1)
  const boxWidth = width - margin * 2
  const maxTextHeight = height - margin * 3.5

  // Shrink until the passage fits.
  let size = 72
  let lines: string[]
  do {
    context.font = `${size}px 'Literata Variable', Georgia, serif`
    lines = wrap(context, text, boxWidth)
    size -= 3
  } while (lines.length * size * 1.45 > maxTextHeight && size > 16)

  const lineHeight = size * 1.45
  const blockHeight = lines.length * lineHeight + lineHeight * 1.4
  const top = {
    top: margin * 1.3,
    middle: (height - blockHeight) / 2,
    bottom: height - blockHeight - margin * 1.3,
  }[style.position]
  const ink = style.photo ? '#ffffff' : BACKGROUNDS[style.background].ink

  if (style.frame === 'line') {
    context.strokeStyle = ink
    context.lineWidth = 3
    context.strokeRect(margin / 2, margin / 2, width - margin, height - margin)
  }
  if (style.frame === 'panel') {
    const light = ink === '#ffffff' || style.background === 'night'
    context.fillStyle = light ? 'rgb(0 0 0 / 0.35)' : 'rgb(255 255 255 / 0.55)'
    context.beginPath()
    context.roundRect(margin / 2, top - margin / 2, width - margin, blockHeight + margin * 0.8, 36)
    context.fill()
  }

  const x = style.align === 'center' ? width / 2 : margin
  context.textAlign = style.align
  context.textBaseline = 'top'
  context.fillStyle = ink
  lines.forEach((line, index) => context.fillText(line, x, top + index * lineHeight))
  context.font = `600 ${Math.round(size * 0.65)}px 'Inter Variable', system-ui, sans-serif`
  context.fillText(citation, x, top + lines.length * lineHeight + lineHeight * 0.5)
}
