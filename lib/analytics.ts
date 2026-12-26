import { startGoogleAnalytics } from './google-analytics'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SearchEvent {
  query: string
  library: string
  category: string
  style: string
  sort: string
  legalOnly: boolean
  resultCount: number
}

export interface ExportEvent {
  /** 'zip' | 'json' | 'react' | 'vue' | 'tailwind' | 'csv' */
  format: string
  method?: 'copy' | 'download'
  iconCount: number
  /** Comma-separated list of libraries present in the export */
  libraries: string
  /** Comma-separated list of icon names */
  iconNames: string
}

export interface AddToCartEvent {
  iconId: string
  iconName: string
  library: string
}

export interface CartImportEvent {
  source: 'shared_url'
  iconCount: number
  libraries: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Queue a GA event even if the external script is still loading. */
function fireGtagEvent(eventName: string, params: Record<string, unknown>) {
  try {
    startGoogleAnalytics()?.('event', eventName, params)
  } catch {
    // silently swallow — analytics should never break the app
  }
}

export function trackIconUse(method: 'copy' | 'download', format: string, library: string, count = 1) {
  fireGtagEvent('icon_use', {
    method,
    export_format: format,
    library,
    icon_count: count,
  })
}

export function trackCatalogSearch(surface: 'collection' | 'keyword_landing', resultCount: number) {
  fireGtagEvent('icon_search', { surface, result_count: resultCount })
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Track a search event.
 * Debounced by the caller (fires once the API response arrives).
 */
export function trackSearch(event: SearchEvent) {
  fireGtagEvent('icon_search', {
    library: event.library,
    category: event.category,
    style: event.style,
    sort: event.sort,
    legal_only: event.legalOnly,
    result_count: event.resultCount,
  })

}

/**
 * Track an icon being added to the cart.
 */
export async function trackAddToCart(event: AddToCartEvent) {
  fireGtagEvent('add_to_cart', {
    items: [{
      item_id: event.iconId,
      item_name: event.iconName,
      item_category: event.library,
      quantity: 1,
    }],
  })
}

/**
 * Track a cart restored from an external/shared source.
 */
export function trackCartImport(event: CartImportEvent) {
  const libraries = event.libraries.split(',').filter(Boolean)
  fireGtagEvent('cart_import', {
    import_source: event.source,
    icon_count: event.iconCount,
    library_count: libraries.length,
    primary_library: libraries[0] || 'unknown',
  })
}

/**
 * Track a ZIP or code-format export.
 */
export function trackExport(event: ExportEvent) {
  const libraries = event.libraries.split(',').filter(Boolean)

  // GA4
  fireGtagEvent('icon_export', {
    export_format: event.format,
    icon_count: event.iconCount,
    library_count: libraries.length,
    primary_library: libraries[0] || 'unknown',
  })
  if (event.method) trackIconUse(event.method, event.format, libraries[0] || 'unknown', event.iconCount)

}
