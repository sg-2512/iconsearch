import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sameOriginRedirect } from '../lib/same-origin-redirect'
import { telemetryPageUrl } from '../lib/telemetry-url'
import { readBoundedSvg, validateSvg, MAX_SVG_BYTES } from '../lib/svg-validation'
import { enrichExtensionIcon } from '../lib/icon-source-sets'

test('auth return paths stay on the website', () => {
  const origin = 'https://www.iconsearch.info'
  assert.equal(sameOriginRedirect('/connect?product=figma', origin).href, origin + '/connect?product=figma')
  assert.equal(sameOriginRedirect('https://example.com', origin).href, origin + '/account')
  assert.equal(sameOriginRedirect('/\\example.com', origin).href, origin + '/account')
  assert.equal(sameOriginRedirect('/path/..//example.com', origin).href, origin + '/account')
})

test('telemetry excludes sensitive pages and removes query strings and fragments', () => {
  assert.equal(telemetryPageUrl('https://www.iconsearch.info/connect?userCode=synthetic'), null)
  assert.equal(telemetryPageUrl('https://www.iconsearch.info/oauth/canva/authorize'), null)
  assert.equal(telemetryPageUrl('https://www.iconsearch.info/account#keys'), null)
  assert.equal(telemetryPageUrl('https://www.iconsearch.info/icon-search?q=test#item'), 'https://www.iconsearch.info/icon-search')
})

test('SVG validation preserves shapes and local references only', () => {
  const markup = '<svg viewBox="0 0 24 24"><defs><path id="shape" d="M0 0h5"/></defs>' +
    '<use href="#shape"/><use href="https://example.com/art.svg#shape"/><image href="https://example.com/a.png"/>' +
    '<rect width="8" height="8" style="fill: red"/></svg>'
  const validated = validateSvg(markup)
  assert.match(validated, /<path id="shape"/)
  assert.match(validated, /href="#shape"/)
  assert.doesNotMatch(validated, /example\.com|<image| style=/)
  assert.equal(validateSvg('<svg><path></svg>'), '')
  assert.equal(validateSvg('<html/>'), '')
})

test('SVG reader stops at the byte limit', async () => {
  const chunk = new Uint8Array(MAX_SVG_BYTES)
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(chunk)
      controller.enqueue(new Uint8Array([32]))
      controller.close()
    },
  })
  assert.equal(await readBoundedSvg(new Response(stream)), '')
  assert.equal(await readBoundedSvg(new Response('<svg/>')), '<svg/>')
})

test('restricted catalog items advertise raster previews and no export snippet', () => {
  const icon = enrichExtensionIcon({
    library: 'untitled-ui-icons',
    name: 'alarm-clock',
    reactImport: 'import { AlarmClock } from "example"',
  })
  assert.equal(icon.exportAllowed, false)
  assert.equal(icon.svgUrl, '/api/icon-preview/untitled-ui-icons/alarm-clock')
  assert.equal(icon.reactImport, undefined)
})
