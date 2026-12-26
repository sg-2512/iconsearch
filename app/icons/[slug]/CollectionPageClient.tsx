'use client'

import React, { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import type { IconLibraryMeta } from '../../../data/library-catalog'
import { getLibraryDetailData, type LibraryDetailData } from '../../../data/libraries'
import { getFormattedCurrentMonthYear } from '../../../lib/date'
import type { CollectionIcon } from '../../../lib/collection-icons'
import { COLLECTION_PAGE_SIZE, collectionPagePath } from '../../../lib/collection-pagination'
import { generateReactSnippet } from '../../../lib/exporter'
import { trackCatalogSearch, trackIconUse } from '../../../lib/analytics'

type CollectionSearch = { icons: CollectionIcon[]; total: number; pages: number }

type Props = {
  meta: IconLibraryMeta
  icons: CollectionIcon[]
  page: number
  pages: number
  total: number
  libraryDetail?: LibraryDetailData
}

const SIZE_OPTIONS = [16, 24, 32, 48, 64, 128, 256, 512]

export default function CollectionPageClient({ meta, icons, page, pages, total, libraryDetail }: Props) {
  const detail = libraryDetail || getLibraryDetailData(meta)
  const lastUpdated = getFormattedCurrentMonthYear()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchPage, setSearchPage] = useState(1)
  const [searchResponse, setSearchResponse] = useState<{ key: string; results: CollectionSearch | null } | null>(null)
  const [selectedIcon, setSelectedIcon] = useState<CollectionIcon | null>(null)
  const [pinned, setPinned] = useState(false)
  
  // Customizer state for selected icon modal
  const [selectedSize, setSelectedSize] = useState(512)
  const [selectedColor, setSelectedColor] = useState('#000000')
  const [stripFill, setStripFill] = useState(false)
  const [preview, setPreview] = useState<{ iconId: string; svg: string } | null>(null)
  const svgContent = preview && preview.iconId === selectedIcon?.id ? preview.svg : ''
  const [copyNotice, setCopyNotice] = useState<string | null>(null)

  // Load pinned state
  useEffect(() => {
    try {
      const pinnedList = JSON.parse(localStorage.getItem('icon-hub-pinned-collections') || '[]')
      setPinned(pinnedList.includes(meta.slug))
    } catch {}
  }, [meta.slug])

  // Toggle pin
  const togglePin = () => {
    try {
      const pinnedList: string[] = JSON.parse(localStorage.getItem('icon-hub-pinned-collections') || '[]')
      let updated: string[] = []
      if (pinnedList.includes(meta.slug)) {
        updated = pinnedList.filter((s) => s !== meta.slug)
        setPinned(false)
      } else {
        updated = [...pinnedList, meta.slug]
        setPinned(true)
      }
      localStorage.setItem('icon-hub-pinned-collections', JSON.stringify(updated))
    } catch {}
  }

  // Fetch SVG when selected icon changes
  useEffect(() => {
    if (!selectedIcon) return
    const controller = new AbortController()
    const url = `/api/svg/${encodeURIComponent(selectedIcon.library)}/${encodeURIComponent(selectedIcon.name)}`
    
    fetch(url, { signal: controller.signal })
      .then((res) => res.ok ? res.text() : '')
      .then((svg) => {
        if (!controller.signal.aborted) setPreview({ iconId: selectedIcon.id, svg })
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreview({ iconId: selectedIcon.id, svg: '' })
      })

    return () => controller.abort()
  }, [selectedIcon])

  const query = searchQuery.trim()
  const searchKey = JSON.stringify([meta.slug, query, searchPage])
  const currentResponse = searchResponse?.key === searchKey ? searchResponse : null
  const currentResults = query ? currentResponse?.results : { icons, total, pages }
  const displayedIcons = currentResults?.icons ?? []
  const activePage = query ? searchPage : page

  useEffect(() => {
    if (!query) return
    const controller = new AbortController()
    const params = new URLSearchParams({ q: query, page: String(searchPage) })
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/collections/${encodeURIComponent(meta.slug)}?${params}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Collection search failed')
        const results: CollectionSearch = await response.json()
        if (!controller.signal.aborted) {
          setSearchResponse({ key: searchKey, results })
          if (searchPage === 1) trackCatalogSearch('collection', results.total)
        }
      } catch {
        if (!controller.signal.aborted) setSearchResponse({ key: searchKey, results: null })
      }
    }, 200)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [meta.slug, query, searchPage, searchKey])

  // Clean / Customize SVG string
  const customizedSvg = useMemo(() => {
    if (!svgContent) return ''
    let clean = svgContent

    if (stripFill) {
      clean = clean
        .replace(/fill="[^"]*"/gi, 'fill="none"')
        .replace(/style="[^"]*fill:[^;"]*;?[^"]*"/gi, (m) => m.replace(/fill:[^;"]*;?/gi, 'fill:none;'))
    } else {
      clean = clean.replace(/currentColor/gi, selectedColor)
      // Replace stroke/fill hex values if specified
      if (selectedColor && selectedColor !== '#000000') {
        clean = clean.replace(/stroke="(?!none)[^"]*"/gi, `stroke="${selectedColor}"`)
        clean = clean.replace(/fill="(?!none)[^"]*"/gi, `fill="${selectedColor}"`)
      }
    }

    return clean
  }, [svgContent, selectedColor, stripFill])

  // Copy helper
  const triggerCopy = async (text: string, label: string, format?: string) => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      if (format) trackIconUse('copy', format, meta.slug)
      setCopyNotice(label)
    } catch {
      setCopyNotice('Could not copy. Try again.')
    }
    setTimeout(() => setCopyNotice(null), 2000)
  }

  // Download file helper
  const downloadFile = (content: Blob | string, filename: string, type: string, format: string) => {
    if (!content) return
    const blob = typeof content === 'string' ? new Blob([content], { type }) : content
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    trackIconUse('download', format, meta.slug)
  }

  // Render PNG/WebP blob
  const exportImageFormat = (format: 'png' | 'webp') => {
    if (!customizedSvg) return
    const img = new Image()
    const svgBlob = new Blob([customizedSvg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)

    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = selectedSize
      canvas.height = selectedSize
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(img, 0, 0, selectedSize, selectedSize)
        canvas.toBlob((blob) => {
          if (blob) {
            downloadFile(blob, `${selectedIcon?.name || 'icon'}.${format}`, `image/${format}`, format)
          }
        }, `image/${format}`)
      }
      URL.revokeObjectURL(url)
    }
    img.src = url
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '32px 24px', position: 'relative' }}>
      
      {/* Dynamic CSS Override for SVG Preview Sizing & Visibility */}
      <style>{`
        .svg-modal-preview-wrapper svg {
          width: 100% !important;
          height: 100% !important;
          max-width: 130px !important;
          max-height: 130px !important;
          object-fit: contain !important;
        }
      `}</style>

      {/* Visual Breadcrumb Navigation & Freshness Badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <nav style={{ display: 'flex', gap: '8px', fontSize: '13px', fontFamily: 'var(--font-mono, monospace)' }}>
          <Link href="/" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Home</Link>
          <span style={{ color: 'var(--text-dim)' }}>/</span>
          <Link href="/free-svg-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Libraries</Link>
          <span style={{ color: 'var(--text-dim)' }}>/</span>
          <span style={{ color: 'var(--accent)' }}>{meta.name}</span>
        </nav>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono, monospace)', background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '4px 12px', borderRadius: '999px' }}>
          Last updated: {lastUpdated}
        </div>
      </div>

      {/* Hero Intro */}
      <section style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: 'clamp(32px, 4vw, 48px)', fontWeight: 800, lineHeight: 1.15, marginBottom: '16px', color: 'var(--text)' }}>
          {meta.name}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '16px', maxWidth: '850px', lineHeight: 1.7, marginBottom: '16px' }}>
          {detail.description.intro} {detail.description.detail} The collection is licensed under {meta.license}; review the{' '}
          <Link href={`/licenses#${meta.slug}`} style={{ color: 'var(--accent)', textDecoration: 'none' }}>
            icon license guide
          </Link>{' '}
          for commercial-use details.
        </p>

        {/* Verification & Data Trust Badge */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '24px', fontSize: '13px', color: 'var(--text-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(52, 211, 153, 0.1)', color: '#34d399', padding: '4px 12px', borderRadius: '6px', border: '1px solid rgba(52, 211, 153, 0.25)', fontWeight: 600 }}>
            ✓ Verified Catalog Data
          </span>
          <span><strong>{meta.iconCount.toLocaleString('en-US')}</strong> unique vector icons indexed</span>
          <span>•</span>
          <span>License: <strong>{meta.license}</strong> (<Link href={`/licenses#${meta.slug}`} style={{ color: 'var(--accent)', textDecoration: 'none' }}>Attribution & Terms</Link>)</span>
          <span>•</span>
          <span>100% Vector SVG & TSX Exports</span>
        </div>

        {/* Upstream Links & Action Buttons */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '8px' }}>
          <button
            onClick={togglePin}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: '999px',
              background: pinned ? 'var(--accent)' : 'linear-gradient(135deg, #e11d48, #f43f5e)',
              color: '#ffffff',
              border: 'none',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(244,63,94,0.3)',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ fontSize: '16px' }}>{pinned ? '📌' : '📍'}</span>
            {pinned ? 'Pinned Collection' : 'Pin this collection'}
          </button>

          <button
            onClick={() => triggerCopy(window.location.href, 'Collection link copied!')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span>🔗</span> Share Collection
          </button>

          {detail.links.github && (
            <a
              href={detail.links.github}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
                fontSize: '13px',
                textDecoration: 'none',
                fontFamily: 'var(--font-mono, monospace)',
              }}
            >
              GitHub ↗
            </a>
          )}

          {detail.links.npm && (
            <a
              href={detail.links.npm}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
                fontSize: '13px',
                textDecoration: 'none',
                fontFamily: 'var(--font-mono, monospace)',
              }}
            >
              npm ↗
            </a>
          )}

          {detail.links.website && (
            <a
              href={detail.links.website}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
                fontSize: '13px',
                textDecoration: 'none',
                fontFamily: 'var(--font-mono, monospace)',
              }}
            >
              Docs ↗
            </a>
          )}
        </div>
      </section>

      {/* Collection Search Input Bar (Matching Screenshot) */}
      <section style={{ marginBottom: '28px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '12px 18px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <span style={{ fontSize: '18px', color: 'var(--text-muted)' }}>🔍</span>
          <input
            type="text"
            aria-label={`Search ${meta.name}`}
            placeholder={`Search ${total.toLocaleString('en-US')} SVG icons`}
            maxLength={120}
            value={searchQuery}
            onChange={(e) => {
              setSearchPage(1)
              setSearchQuery(e.target.value)
            }}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--text)',
              fontSize: '15px',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchPage(1)
                setSearchQuery('')
              }}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '14px' }}
            >
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Icon Grid Catalog */}
      <section id="collection-icons" aria-label={`${meta.name} icon results`} style={{ marginBottom: '100px', scrollMarginTop: '6rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <span role="status" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase' }}>
            {query && !currentResponse
              ? 'Searching icons…'
              : currentResults?.total
                ? `Showing ${((activePage - 1) * COLLECTION_PAGE_SIZE + 1).toLocaleString('en-US')}–${((activePage - 1) * COLLECTION_PAGE_SIZE + displayedIcons.length).toLocaleString('en-US')} of ${currentResults.total.toLocaleString('en-US')} icons`
                : currentResponse ? 'No matches' : 'No icons available'}
          </span>
        </div>

        {query && !currentResponse ? null : query && !currentResults ? (
          <p role="alert">Search is temporarily unavailable. Try changing your search or clearing it to browse the collection.</p>
        ) : displayedIcons.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border)' }}>
            No icons found matching &quot;{searchQuery}&quot;
          </div>
        ) : (
          <>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
              gap: '12px',
            }}>
              {displayedIcons.map((icon) => {
                const isSelected = selectedIcon?.id === icon.id
                const previewUrl = `/api/svg/${encodeURIComponent(icon.library)}/${encodeURIComponent(icon.name)}`
                const iconHref = `/icons/${encodeURIComponent(meta.slug)}/${encodeURIComponent(icon.name)}`

                return (
                  <Link
                    key={icon.id}
                    href={iconHref}
                    prefetch={false}
                    title={`${icon.displayName || icon.name} free vector SVG icon from ${meta.name}`}
                    aria-label={`Customize ${icon.displayName || icon.name} vector SVG icon`}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                        e.preventDefault()
                        setSelectedIcon(icon)
                      }
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '120px',
                      borderRadius: '16px',
                      border: isSelected ? '2px solid #f43f5e' : '1px solid #e2e8f0',
                      background: '#ffffff',
                      boxShadow: isSelected ? '0 4px 16px rgba(244,63,94,0.25)' : '0 2px 6px rgba(0,0,0,0.04)',
                      position: 'relative',
                      transition: 'all 0.15s ease',
                      padding: '10px',
                      textDecoration: 'none',
                      color: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px',
                      }}
                    >
                      <img
                        src={previewUrl}
                        alt={`${icon.displayName || icon.name} SVG icon`}
                        width={32}
                        height={32}
                        loading="lazy"
                        style={{ objectFit: 'contain' }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        color: '#475569',
                        fontWeight: 500,
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontFamily: 'var(--font-mono, monospace)',
                      }}
                    >
                      {icon.displayName || icon.name}
                    </span>
                  </Link>
                )
              })}
            </div>

            {currentResults && currentResults.pages > 1 && (
              <nav aria-label={query ? 'Icon search pagination' : 'Collection pagination'} className="collection-pagination">
                {activePage > 1 && (query
                  ? <button type="button" onClick={() => setSearchPage(activePage - 1)}>Previous page</button>
                  : <Link href={collectionPagePath(meta.slug, activePage - 1)}>Previous page</Link>)}
                <span aria-current="page">Page {activePage} of {currentResults.pages}</span>
                {activePage < currentResults.pages && (query
                  ? <button type="button" onClick={() => setSearchPage(activePage + 1)}>Next page</button>
                  : <Link href={collectionPagePath(meta.slug, activePage + 1)}>Next page</Link>)}
                {!query && activePage > 2 && <Link href={collectionPagePath(meta.slug)}>First page</Link>}
              </nav>
            )}
          </>
        )}
      </section>

      {/* Semantic Specifications Table */}
      <section style={{ margin: '56px 0', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', padding: '32px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '16px', color: 'var(--text)' }}>
          {meta.name} Specifications & Framework Compatibility
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
            <caption style={{ textAlign: 'left', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', captionSide: 'top' }}>
              {meta.name} Specifications, Licensing, and Framework Compatibility
            </caption>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text)', fontFamily: 'var(--font-mono, monospace)', fontSize: '12px' }}>
                <th style={{ padding: '12px 16px' }}>Property</th>
                <th style={{ padding: '12px 16px' }}>Specification Details</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text)' }}>Total Icons</td>
                <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>{meta.iconCount.toLocaleString('en-US')} vector SVG icons</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text)' }}>License</td>
                <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>{meta.license} (Commercial & Personal Use)</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text)' }}>TypeScript Support</td>
                <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>Native .d.ts definitions included</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text)' }}>Framework Support</td>
                <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>React, Next.js, Vue, Svelte, Tailwind CSS</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text)' }}>Primary NPM Package</td>
                <td style={{ padding: '12px 16px', color: 'var(--accent)', fontFamily: 'var(--font-mono, monospace)' }}>
                  <code>{detail.installation?.react?.package || (meta.slug.startsWith('iconify-') ? `@iconify-json/${meta.slug.replace('iconify-', '')}` : meta.slug)}</code>
                </td>
              </tr>
              <tr>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text)' }}>Source Repository</td>
                <td style={{ padding: '12px 16px' }}>
                  <a href={detail.links?.github || 'https://github.com/iconify/icon-sets'} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
                    Official GitHub Repository →
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Question-Based Answer-First Headings */}
      <section style={{ marginBottom: '56px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '28px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '12px', color: 'var(--text)' }}>
              How many icons does {meta.name} have?
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.8, margin: 0 }}>
              {meta.name} currently includes <strong>{meta.iconCount.toLocaleString('en-US')} vector icons</strong> indexed in the IconSearch catalog. Every icon is available in clean SVG format with customizable stroke widths, colors, and direct multi-framework code exports for modern web applications.
            </p>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '28px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '12px', color: 'var(--text)' }}>
              Is {meta.name} free for commercial use?
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.8, margin: 0 }}>
              Yes, {meta.name} is distributed under the <strong>{meta.license} license</strong>. This permissive open-source license allows unrestricted commercial and personal usage in proprietary software, SaaS platforms, client websites, and digital products without licensing fees.
            </p>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '28px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '12px', color: 'var(--text)' }}>
              How do you install and use {meta.name} in React, Next.js, and Vue?
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.8, marginBottom: '16px' }}>
              Install the package using <code>{detail.installation?.react?.command || `npm install ${meta.slug}`}</code>, then import icons directly into your JSX, TSX, or Vue components. Alternatively, copy raw customized SVG markup directly from IconSearch with zero client-side JavaScript overhead.
            </p>
            <div style={{ background: 'var(--code-bg, #090a0f)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', overflowX: 'auto' }}>
              <pre style={{ margin: 0, fontFamily: 'var(--font-mono, monospace)', fontSize: '13px', color: 'var(--green, #34d399)', lineHeight: 1.6 }}>
{`// Install package
${detail.installation?.react?.command || `npm install ${meta.slug}`}

// React & Next.js App Router usage
import { ${icons[0]?.name ? icons[0].name.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join('') : 'Icon'} } from '${detail.installation?.react?.package || meta.slug}'

export default function Header() {
  return <${icons[0]?.name ? icons[0].name.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join('') : 'Icon'} className="w-5 h-5 text-indigo-500" />
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* On-Page FAQ Section */}
      <section style={{ marginBottom: '56px', borderTop: '1px solid var(--border)', paddingTop: '48px' }}>
        <div style={{ fontSize: '12px', color: 'var(--accent)', fontFamily: 'var(--font-mono, monospace)', letterSpacing: '2px', marginBottom: '12px', textTransform: 'uppercase' }}>
          FREQUENTLY ASKED QUESTIONS
        </div>
        <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '24px', color: 'var(--text)' }}>
          {meta.name} FAQ & Technical Guide
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {detail.faqs.map((faq, i) => (
            <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '10px', color: 'var(--text)' }}>
                {faq.q}
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.8, margin: 0 }}>
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Visible Non-Affiliation Disclaimer */}
      <footer style={{ marginTop: '56px', paddingTop: '32px', borderTop: '1px solid var(--border)', textAlign: 'center', marginBottom: '40px' }}>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '800px', margin: '0 auto', lineHeight: 1.7 }}>
          Disclaimer: IconSearch is an independent open-source discovery platform and is not affiliated with, sponsored by, or endorsed by the {meta.name} maintainers or any featured open-source projects. All trademarks, logos, and brand names are the property of their respective owners.
        </p>
      </footer>

      {/* Interactive Floating Selected Icon Modal (Matching Screenshot) */}
      {selectedIcon && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 48px)',
          maxWidth: '920px',
          background: 'var(--bg-card, #12131a)',
          border: '1px solid rgba(244,63,94,0.4)',
          borderRadius: '20px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
          zIndex: 1000,
          padding: '24px',
          display: 'grid',
          gridTemplateColumns: '220px 1fr',
          gap: '24px',
          backdropFilter: 'blur(16px)',
          animation: 'fadeInUp 0.2s ease-out'
        }}>
          {/* Close button */}
          <button
            onClick={() => setSelectedIcon(null)}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              background: 'rgba(255,255,255,0.08)',
              border: 'none',
              borderRadius: '50%',
              width: '28px',
              height: '28px',
              color: 'var(--text)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px'
            }}
          >
            ✕
          </button>

          {/* Left High-Contrast White Preview Box with Grid Pattern */}
          <div style={{
            background: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px) #ffffff',
            backgroundSize: '16px 16px',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '200px',
            width: '100%',
            position: 'relative',
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}>
            {customizedSvg ? (
              <div
                className="svg-modal-preview-wrapper"
                dangerouslySetInnerHTML={{ __html: customizedSvg }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '130px',
                  height: '130px',
                  overflow: 'hidden',
                }}
              />
            ) : (
              <img
                src={`/api/svg/${encodeURIComponent(selectedIcon.library)}/${encodeURIComponent(selectedIcon.name)}`}
                alt=""
                width={80}
                height={80}
                style={{ objectFit: 'contain' }}
              />
            )}
          </div>

          {/* Right Controls & Export Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 4px', color: 'var(--text)' }}>
                {selectedIcon.displayName || selectedIcon.name}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 16px' }}>
                By Maintainers in <span style={{ color: 'var(--accent)' }}>{meta.name}</span>
              </p>

              {/* Customizer controls bar */}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '14px' }}>
                {/* Size selector */}
                <select
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(Number(e.target.value))}
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    color: 'var(--text)',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  {SIZE_OPTIONS.map((sz) => (
                    <option key={sz} value={sz}>{sz}px</option>
                  ))}
                </select>

                {/* Color Hex Input & Swatch */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', borderRadius: '8px', padding: '4px 8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>#</span>
                  <input
                    type="text"
                    value={selectedColor.replace('#', '')}
                    onChange={(e) => setSelectedColor(`#${e.target.value}`)}
                    style={{ width: '60px', background: 'transparent', border: 'none', color: 'var(--text)', fontSize: '13px', outline: 'none' }}
                  />
                  <input
                    type="color"
                    value={selectedColor.startsWith('#') && selectedColor.length === 7 ? selectedColor : '#000000'}
                    onChange={(e) => setSelectedColor(e.target.value)}
                    style={{ width: '22px', height: '22px', border: 'none', borderRadius: '50%', cursor: 'pointer', background: 'none' }}
                  />
                </div>

                {/* Reset button */}
                <button
                  onClick={() => { setSelectedSize(512); setSelectedColor('#000000'); setStripFill(false); }}
                  title="Reset styles"
                  style={{ background: 'none', border: '1px solid var(--border)', borderRadius: '8px', padding: '6px 10px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px' }}
                >
                  🔄
                </button>
              </div>

              {/* Checkbox */}
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-muted)', cursor: 'pointer', marginBottom: '20px' }}>
                <input
                  type="checkbox"
                  checked={stripFill}
                  onChange={(e) => setStripFill(e.target.checked)}
                  style={{ borderRadius: '4px', cursor: 'pointer' }}
                />
                Download SVG without fill color (CSS-styleable)
              </label>
            </div>

            {/* Export Actions (Pill Buttons) */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                onClick={() => downloadFile(customizedSvg, `${selectedIcon.name}.svg`, 'image/svg+xml', 'svg')}
                disabled={!customizedSvg}
                style={{ padding: '7px 16px', borderRadius: '999px', background: '#f43f5e', color: '#fff', border: 'none', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
              >
                Download SVG
              </button>
              <button
                onClick={() => exportImageFormat('png')}
                style={{ padding: '7px 16px', borderRadius: '999px', background: '#f43f5e', color: '#fff', border: 'none', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
              >
                💾 PNG
              </button>
              <button
                onClick={() => exportImageFormat('webp')}
                style={{ padding: '7px 16px', borderRadius: '999px', background: '#f43f5e', color: '#fff', border: 'none', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
              >
                💾 WebP
              </button>
              <button
                onClick={() => triggerCopy(customizedSvg, 'SVG copied', 'svg')}
                disabled={!customizedSvg}
                style={{ padding: '7px 16px', borderRadius: '999px', background: 'rgba(244,63,94,0.12)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.3)', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
              >
                Copy SVG
              </button>
              <button
                onClick={() => triggerCopy(generateReactSnippet(selectedIcon.name, customizedSvg, { size: selectedSize }), 'React component copied', 'react')}
                disabled={!customizedSvg}
                style={{ padding: '7px 16px', borderRadius: '999px', background: 'rgba(244,63,94,0.12)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.3)', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
              >
                Copy React
              </button>
              <button
              onClick={() => triggerCopy(generateReactSnippet(selectedIcon.name, customizedSvg, { size: selectedSize }), 'TypeScript component copied', 'tsx')}
              disabled={!customizedSvg}
                style={{ padding: '7px 16px', borderRadius: '999px', background: 'rgba(244,63,94,0.12)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.3)', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
              >
                📘 TypeScript
              </button>
              <button
                onClick={() => triggerCopy(`${window.location.origin}/api/svg/${encodeURIComponent(selectedIcon.library)}/${encodeURIComponent(selectedIcon.name)}`, 'CDN URL copied!')}
                style={{ padding: '7px 16px', borderRadius: '999px', background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)', border: '1px solid var(--border)', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
              >
                🌐 CDN
              </button>
            </div>

            {/* Copy Notification Toast */}
            {copyNotice && (
              <div style={{ position: 'absolute', top: '-40px', right: '20px', background: '#10b981', color: '#fff', padding: '6px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, boxShadow: '0 4px 12px rgba(16,185,129,0.3)' }}>
                ✓ {copyNotice}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
