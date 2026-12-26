import { SaxesParser } from 'saxes'

const SVG_NS = 'http://www.w3.org/2000/svg'
const XLINK_NS = 'http://www.w3.org/1999/xlink'
export const MAX_SVG_BYTES = 512 * 1024

const tags = new Set(
  'svg g defs path rect circle ellipse line polyline polygon use symbol title desc text tspan clipPath mask pattern linearGradient radialGradient stop marker filter feBlend feColorMatrix feComponentTransfer feFuncR feFuncG feFuncB feFuncA feComposite feDropShadow feFlood feGaussianBlur feMerge feMergeNode feOffset'.split(' '),
)
const attributes = new Set(
  'id viewBox width height x y x1 x2 y1 y2 cx cy r rx ry fx fy fr d points transform gradientTransform gradientUnits spreadMethod offset stop-color stop-opacity patternUnits patternContentUnits patternTransform preserveAspectRatio fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit opacity clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits color vector-effect shape-rendering color-interpolation color-interpolation-filters paint-order display visibility overflow marker-start marker-mid marker-end markerUnits markerWidth markerHeight refX refY orient filter filterUnits primitiveUnits in in2 result mode type values operator k1 k2 k3 k4 stdDeviation dx dy flood-color flood-opacity slope intercept amplitude exponent tableValues text-anchor dominant-baseline font-family font-weight font-size letter-spacing role aria-hidden aria-label'.split(' '),
)
const fragment = /^#[a-z_][\w.:-]*$/i
const localPaint = /^url\(\s*#[a-z_][\w.:-]*\s*\)$/i

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function addSvgAttribution(svg: string, attribution: string) {
  return svg.replace(/^<svg(?:\s[^>]*)?>/, (root) => `${root}<desc>${escapeXml(attribution)}</desc>`)
}

export function validateSvg(input: string) {
  if (!input || Buffer.byteLength(input, 'utf8') > MAX_SVG_BYTES) return ''

  const parser = new SaxesParser({ xmlns: true })
  const output: string[] = []
  const stack: (string | null)[] = []
  let rootSeen = false
  let elementCount = 0

  parser.on('doctype', () => { throw new Error('Unsupported SVG document type') })
  parser.on('opentag', (node) => {
    if (++elementCount > 10_000 || stack.length >= 64) throw new Error('SVG is too complex')
    const svgNamespace = !node.uri || node.uri === SVG_NS
    if (stack.length === 0) {
      if (rootSeen || !svgNamespace || node.local !== 'svg') throw new Error('Invalid SVG root')
      rootSeen = true
    }
    if (!svgNamespace || !tags.has(node.local) || stack.at(-1) === null) {
      stack.push(null)
      return
    }

    const safeAttributes = new Map<string, string>()
    if (stack.length === 0) safeAttributes.set('xmlns', SVG_NS)
    for (const { local, uri, value } of Object.values(node.attributes)) {
      if (local === 'href' && (!uri || uri === XLINK_NS) && fragment.test(value)) {
        safeAttributes.set('href', value)
      } else if (!uri && attributes.has(local) &&
        (!/url\s*\(|[\\\u0000-\u001f]/i.test(value) || localPaint.test(value))) {
        safeAttributes.set(local, value)
      }
    }
    output.push(`<${node.local}${[...safeAttributes].map(([name, value]) => ` ${name}="${escapeXml(value)}"`).join('')}>`)
    stack.push(node.local)
  })
  parser.on('closetag', () => {
    const name = stack.pop()
    if (name) output.push(`</${name}>`)
  })
  parser.on('text', (value) => {
    if (['title', 'desc', 'text', 'tspan'].includes(stack.at(-1) || '')) output.push(escapeXml(value))
  })

  try {
    parser.write(input).close()
    return rootSeen ? output.join('') : ''
  } catch {
    return ''
  }
}

export async function readBoundedSvg(response: Response) {
  if (!response.body || Number(response.headers.get('content-length')) > MAX_SVG_BYTES) return ''
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let content = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return content + decoder.decode()
      bytes += value.byteLength
      if (bytes > MAX_SVG_BYTES) {
        await reader.cancel()
        return ''
      }
      content += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }
}
