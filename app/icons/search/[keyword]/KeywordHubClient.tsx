'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import type { KeywordMatchedIcon } from '../../../../lib/keyword-icons'
import { generateReactSnippet } from '../../../../lib/exporter'
import { trackCatalogSearch, trackIconUse } from '../../../../lib/analytics'

interface KeywordHubClientProps {
  icons: KeywordMatchedIcon[]
  keyword: string
  heading: string
}

export default function KeywordHubClient({ icons, keyword, heading }: KeywordHubClientProps) {
  const [selectedLibrary, setSelectedLibrary] = useState<string>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [copiedType, setCopiedType] = useState<string | null>(null)
  const [iconSize, setIconSize] = useState<number>(28)
  const [strokeColor, setStrokeColor] = useState<string>('currentColor')

  useEffect(() => {
    trackCatalogSearch('keyword_landing', icons.length)
  }, [keyword, icons.length])

  const libraries = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; count: number }>()
    for (const icon of icons) {
      const existing = map.get(icon.librarySlug)
      if (existing) {
        existing.count++
      } else {
        map.set(icon.librarySlug, {
          slug: icon.librarySlug,
          name: icon.libraryName,
          count: 1,
        })
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [icons])

  const filteredIcons = useMemo(() => {
    if (selectedLibrary === 'all') return icons
    return icons.filter((i) => i.librarySlug === selectedLibrary)
  }, [icons, selectedLibrary])

  const handleCopySvg = async (icon: KeywordMatchedIcon, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const res = await fetch(icon.svgUrl)
      if (res.ok) {
        const svgText = await res.text()
        await navigator.clipboard.writeText(svgText)
        trackIconUse('copy', 'svg', icon.librarySlug)
        setCopiedId(icon.id)
        setCopiedType('SVG')
        setTimeout(() => setCopiedId(null), 2000)
      }
    } catch (err) {
      console.error('Failed to copy SVG', err)
    }
  }

  const handleCopyJsx = async (icon: KeywordMatchedIcon, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const res = await fetch(icon.svgUrl)
      if (res.ok) {
        const jsx = generateReactSnippet(icon.name, await res.text())
        await navigator.clipboard.writeText(jsx)
        trackIconUse('copy', 'react', icon.librarySlug)
        setCopiedId(icon.id)
        setCopiedType('React JSX')
        setTimeout(() => setCopiedId(null), 2000)
      }
    } catch (err) {
      console.error('Failed to copy JSX', err)
    }
  }

  return (
    <div>
      {/* Controls & Filter Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          padding: '16px 20px',
          background: 'var(--bg-card)',
          borderRadius: '16px',
          border: '1px solid var(--border)',
          marginBottom: '28px',
        }}
      >
        {/* Library Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Library:</span>
          <button
            onClick={() => setSelectedLibrary('all')}
            style={{
              padding: '6px 14px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: selectedLibrary === 'all' ? '1px solid var(--accent)' : '1px solid var(--border)',
              background: selectedLibrary === 'all' ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg)',
              color: selectedLibrary === 'all' ? 'var(--accent)' : 'var(--text)',
              transition: 'all 0.15s ease',
            }}
          >
            All Libraries ({icons.length})
          </button>
          {libraries.slice(0, 5).map((lib) => (
            <button
              key={lib.slug}
              onClick={() => setSelectedLibrary(lib.slug)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                border: selectedLibrary === lib.slug ? '1px solid var(--accent)' : '1px solid var(--border)',
                background: selectedLibrary === lib.slug ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg)',
                color: selectedLibrary === lib.slug ? 'var(--accent)' : 'var(--text-muted)',
                transition: 'all 0.15s ease',
              }}
            >
              {lib.name} ({lib.count})
            </button>
          ))}
        </div>

        {/* Size Slider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>Size: {iconSize}px</span>
          <input
            type="range"
            min={18}
            max={48}
            value={iconSize}
            onChange={(e) => setIconSize(Number(e.target.value))}
            style={{ width: '90px', accentColor: 'var(--accent)', cursor: 'pointer' }}
          />
        </div>
      </div>

      {/* Copied Notification Toast */}
      {copiedId && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: 'var(--accent)',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            fontSize: '14px',
            fontWeight: 600,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>✓</span>
          <span>Copied {copiedType} code to clipboard!</span>
        </div>
      )}

      {/* Grid of Matching Icons */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
          gap: '12px',
        }}
      >
        {filteredIcons.map((icon) => (
          <div
            key={icon.id}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              minHeight: '140px',
              padding: '14px 10px 10px 10px',
              borderRadius: '14px',
              border: '1px solid var(--border)',
              background: 'var(--bg-card)',
              transition: 'transform 0.15s ease, border-color 0.15s ease',
            }}
          >
            <Link
              href={`/icons/${encodeURIComponent(icon.librarySlug)}/${encodeURIComponent(icon.name)}`}
              title={`${icon.displayName} icon from ${icon.libraryName}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textDecoration: 'none',
                color: 'inherit',
                width: '100%',
              }}
            >
              <div
                style={{
                  height: '52px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '8px',
                }}
              >
                <img
                  src={icon.svgUrl}
                  alt={`${icon.displayName} SVG`}
                  width={iconSize}
                  height={iconSize}
                  loading="lazy"
                  style={{ objectFit: 'contain' }}
                />
              </div>

              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--text)',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  fontFamily: 'var(--font-mono, monospace)',
                  marginBottom: '2px',
                }}
              >
                {icon.name}
              </span>

              <span
                style={{
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  marginBottom: '8px',
                }}
              >
                {icon.libraryName}
              </span>
            </Link>

            {/* Quick Action Buttons */}
            <div style={{ display: 'flex', gap: '4px', width: '100%' }}>
              <button
                onClick={(e) => handleCopySvg(icon, e)}
                title="Copy pure SVG code"
                style={{
                  flex: 1,
                  padding: '4px 0',
                  fontSize: '10px',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                SVG
              </button>
              <button
                onClick={(e) => handleCopyJsx(icon, e)}
                title="Copy React JSX component"
                style={{
                  flex: 1,
                  padding: '4px 0',
                  fontSize: '10px',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                JSX
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
