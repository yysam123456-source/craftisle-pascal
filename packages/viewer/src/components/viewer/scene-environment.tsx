'use client'

import { Component, type ReactNode } from 'react'
import { Environment } from '@react-three/drei'
import { Suspense } from 'react'

/**
 * Scene IBL — drei's prefiltered environment map, exported as an opt-in
 * <Viewer> *child* rather than baked into the Viewer component, so embed /
 * thumbnail surfaces that don't want the HDRI fetch simply don't mount it.
 *
 * Wrapped in ErrorBoundary because drei's <Environment preset="sunset">
 * fetches venice_sunset_1k.hdr from CDN (unpkg), which can fail in
 * restricted networks (China, corporate firewalls).  When the fetch fails
 * the scene still works — it just falls back to basic lighting without
 * PBR reflections.
 */
class EnvErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

export function SceneEnvironment() {
  return (
    <EnvErrorBoundary>
      <Suspense fallback={null}>
        <Environment preset="sunset" environmentIntensity={0.6} />
      </Suspense>
    </EnvErrorBoundary>
  )
}
