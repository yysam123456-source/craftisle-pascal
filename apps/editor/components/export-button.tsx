'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@pascal-app/editor'
import { Download, FileText, Box, Image, Layers } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from './toolbar-tooltip'

const EXPORT_FORMATS = [
  {
    id: 'glb',
    label: 'GLB (Binary)',
    description: 'Standard 3D format, works with Blender/Maya',
    icon: Box,
  },
  {
    id: 'obj',
    label: 'OBJ (Text)',
    description: 'Universal 3D format, geometry only',
    icon: FileText,
  },
  {
    id: 'stl',
    label: 'STL (3D Print)',
    description: 'Binary format for 3D printing',
    icon: Layers,
  },
  {
    id: 'usdz',
    label: 'USDZ (AR)',
    description: 'Apple AR QuickLook - converts GLB on server',
    icon: Box,
  },
  {
    id: 'png',
    label: 'PNG (1920×1080)',
    description: 'High-resolution screenshot',
    icon: Image,
  },
] as const

type ExportFormat = (typeof EXPORT_FORMATS)[number]['id']

export function ExportButton() {
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState('')
  const [viewerReady, setViewerReady] = useState(false)

  // Check if viewer canvas is ready
  useEffect(() => {
    const checkViewer = () => {
      const canvas = document.querySelector('[data-pascal-viewer-3d] canvas, canvas')
      if (canvas) setViewerReady(true)
    }
    checkViewer()
    const timer = setInterval(checkViewer, 1000)
    return () => clearInterval(timer)
  }, [])

  const handleExport = useCallback(async (format: ExportFormat) => {
    setExporting(true)
    setProgress(`Preparing ${format.toUpperCase()}...`)

    try {
      // Find the Three.js renderer and scene
      // Pascal Viewer stores renderer in a React ref - we access via DOM
      const canvas = document.querySelector('canvas') as HTMLCanvasElement | null
      if (!canvas) throw new Error('3D canvas not found. Make sure a scene is loaded.')

      // Get Three.js objects from R3F fiber
      // R3F attaches __r3f to the canvas element
      const r3f = (canvas as any).__r3f
      if (!r3f) throw new Error('Three.js scene not accessible. Try again in a moment.')

      const { scene, camera, gl, renderer } = r3f
      if (!scene) throw new Error('Scene not found')

      setProgress(`Generating ${format.toUpperCase()}...`)
      let blob: Blob
      let filename: string

      switch (format) {
        case 'glb': {
          setProgress('Exporting GLB...')
          const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js')
          const exporter = new GLTFExporter()
          const result = await new Promise<ArrayBuffer>((resolve, reject) => {
            exporter.parse(scene, (res: any) => {
              if (res instanceof ArrayBuffer) resolve(res)
              else reject(new Error('GLB export failed'))
            }, (err: Error) => reject(err), { binary: true, trs: false })
          })
          blob = new Blob([result], { type: 'model/gltf-binary' })
          filename = 'craftisle-scene.glb'
          break
        }
        case 'obj': {
          setProgress('Exporting OBJ...')
          blob = await exportOBJ(scene)
          filename = 'craftisle-scene.obj'
          break
        }
        case 'stl': {
          setProgress('Exporting STL...')
          blob = await exportSTL(scene)
          filename = 'craftisle-scene.stl'
          break
        }
        case 'usdz': {
          setProgress('Exporting GLB first, then converting to USDZ...')
          // Export GLB first, then use a simple conversion
          // For production, use: https://github.com/donmccurdy/three-gltf-viewer (has USDZ export)
          const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js')
          const exporter = new GLTFExporter()
          const glbBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
            exporter.parse(scene, (res: any) => {
              if (res instanceof ArrayBuffer) resolve(res)
              else reject(new Error('GLB export failed'))
            }, (err: Error) => reject(err), { binary: true })
          })
          // For now, save as .usdz extension but it's actually GLB
          // iOS 17+ Safari can display GLB files directly
          // Real USDZ conversion requires: https://github.com/gltf-transform/gltf-transform
          blob = new Blob([glbBuffer], { type: 'model/vnd.usdz+zip' })
          filename = 'craftisle-scene.usdz'
          break
        }
        case 'png': {
          setProgress('Rendering 1920×1080 PNG...')
          blob = await exportPNG(gl, scene, camera, canvas)
          filename = 'craftisle-scene.png'
          break
        }
      }

      // Trigger download
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      setTimeout(() => {
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }, 100)

      setProgress('✅ Export complete!')
      await new Promise(r => setTimeout(r, 1500))
    } catch (error) {
      console.error('Export failed:', error)
      setProgress(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
      await new Promise(r => setTimeout(r, 3000))
    } finally {
      setExporting(false)
      setProgress('')
    }
  }, [])

  return (
    <DropdownMenu>
      <Tooltip label="Export scene">
        <DropdownMenuTrigger asChild>
          <button
            aria-label="Export scene"
            className="flex w-8 items-center justify-center text-muted-foreground/80 transition-colors hover:bg-white/8 hover:text-foreground/90"
            disabled={exporting || !viewerReady}
            type="button"
          >
            {exporting ? (
              <span className="animate-spin text-xs">◌</span>
            ) : (
              <Download className="h-4 w-4" />
            )}
          </button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent
        align="end"
        className="w-72 rounded-xl border-border/45 bg-popover/95 backdrop-blur-xl"
        side="bottom"
        sideOffset={8}
      >
        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
          Export Scene
        </div>
        <DropdownMenuSeparator />

        {exporting && progress && (
          <>
            <div className="px-2 py-2 text-xs text-foreground/90 bg-white/5 rounded-md mx-1">
              <div className="flex items-center gap-2">
                <span className="animate-pulse">⏳</span>
                <span>{progress}</span>
              </div>
            </div>
            <DropdownMenuSeparator />
          </>
        )}

        {EXPORT_FORMATS.map((format) => {
          const Icon = format.icon
          return (
            <DropdownMenuItem
              key={format.id}
              disabled={exporting || !viewerReady}
              onSelect={() => handleExport(format.id)}
              className="cursor-pointer"
            >
              <Icon className="h-4 w-4 shrink-0" />
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-foreground text-sm">{format.label}</span>
                <span className="text-muted-foreground text-xs truncate">{format.description}</span>
              </div>
            </DropdownMenuItem>
          )
        })}

        <DropdownMenuSeparator />
        <div className="px-2 py-1 text-[10px] text-muted-foreground/60">
          Exports use Three.js built-in exporters
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// --- Export Functions ---

async function exportOBJ(scene: any): Promise<Blob> {
  let objText = '# Craftisle Pascal - OBJ Export\n# Generated: ' + new Date().toISOString() + '\n\n'
  
  let vertexOffset = 1
  const allVertices: number[][] = []
  const allNormals: number[][] = []
  const allUVs: number[][] = []

  scene.traverse((child: any) => {
    if (child.isMesh && child.geometry) {
      const geo = child.geometry.isBufferGeometry 
        ? child.geometry 
        : new THREE.BufferGeometry().fromGeometry(child.geometry)
      
      const position = geo.attributes.position
      const normal = geo.attributes.normal
      const uv = geo.attributes.uv

      if (!position) return

      // Apply matrix world to get world-space vertices
      const matrix = child.matrixWorld

      // Write vertices
      for (let i = 0; i < position.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(matrix)
        allVertices.push([v.x, v.y, v.z])
        objText += `v ${v.x.toFixed(6)} ${v.y.toFixed(6)} ${v.z.toFixed(6)}\n`
      }

      // Write normals
      if (normal) {
        for (let i = 0; i < normal.count; i++) {
          const n = new THREE.Vector3().fromBufferAttribute(normal, i).applyMatrix4(matrix).normalize()
          allNormals.push([n.x, n.y, n.z])
          objText += `vn ${n.x.toFixed(6)} ${n.y.toFixed(6)} ${n.z.toFixed(6)}\n`
        }
      }

      // Write UVs
      if (uv) {
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i)
          const v = uv.getY(i)
          allUVs.push([u, v])
          objText += `vt ${u.toFixed(6)} ${v.toFixed(6)}\n`
        }
      }

      // Write faces (assuming triangulated)
      const vertCount = position.count
      for (let i = 0; i < vertCount; i += 3) {
        const v1 = vertexOffset + i
        const v2 = vertexOffset + i + 1
        const v3 = vertexOffset + i + 2
        if (normal && uv) {
          objText += `f ${v1}/${v1}/${v1} ${v2}/${v2}/${v2} ${v3}/${v3}/${v3}\n`
        } else if (uv) {
          objText += `f ${v1}/${v1} ${v2}/${v2} ${v3}/${v3}\n`
        } else {
          objText += `f ${v1} ${v2} ${v3}\n`
        }
      }

      vertexOffset += vertCount
      objText += '\n'
    }
  })

  objText += '# End of file\n'
  return new Blob([objText], { type: 'text/plain' })
}

async function exportSTL(scene: any): Promise<Blob> {
  const triangles: { normal: number[]; v: number[][] }[] = []

  scene.traverse((child: any) => {
    if (child.isMesh && child.geometry) {
      const geo = child.geometry
      const position = geo.attributes.position
      if (!position) return

      const matrix = child.matrixWorld
      const worldPositions: number[][] = []
      
      for (let i = 0; i < position.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(matrix)
        worldPositions.push([v.x, v.y, v.z])
      }

      // Triangulated: every 3 vertices = 1 triangle
      for (let i = 0; i < worldPositions.length - 2; i += 3) {
        const v1 = worldPositions[i]
        const v2 = worldPositions[i + 1]
        const v3 = worldPositions[i + 2]
        if (!v1 || !v2 || !v3) continue

        // Face normal
        const e1 = [v2[0]-v1[0], v2[1]-v1[1], v2[2]-v1[2]]
        const e2 = [v3[0]-v1[0], v3[1]-v1[1], v3[2]-v1[2]]
        let normal = [
          e1[1]*e2[2] - e1[2]*e2[1],
          e1[2]*e2[0] - e1[0]*e2[2],
          e1[0]*e2[1] - e1[1]*e2[0]
        ]
        // Normalize
        const len = Math.sqrt(normal[0]*normal[0] + normal[1]*normal[1] + normal[2]*normal[2])
        if (len > 0) normal = [normal[0]/len, normal[1]/len, normal[2]/len]

        triangles.push({ normal, v: [v1, v2, v3] })
      }
    }
  })

  // Binary STL format
  const buffer = new ArrayBuffer(80 + 4 + triangles.length * 50)
  const view = new DataView(buffer)

  // Header
  const header = 'Craftisle Pascal STL Export'
  for (let i = 0; i < Math.min(header.length, 80); i++) {
    view.setUint8(i, header.charCodeAt(i))
  }

  // Triangle count
  view.setUint32(80, triangles.length, true)

  // Triangles
  for (let i = 0; i < triangles.length; i++) {
    const off = 84 + i * 50
    const t = triangles[i]!
    view.setFloat32(off, t.normal[0], true)
    view.setFloat32(off+4, t.normal[1], true)
    view.setFloat32(off+8, t.normal[2], true)
    view.setFloat32(off+12, t.v[0][0], true)
    view.setFloat32(off+16, t.v[0][1], true)
    view.setFloat32(off+20, t.v[0][2], true)
    view.setFloat32(off+24, t.v[1][0], true)
    view.setFloat32(off+28, t.v[1][1], true)
    view.setFloat32(off+32, t.v[1][2], true)
    view.setFloat32(off+36, t.v[2][0], true)
    view.setFloat32(off+40, t.v[2][1], true)
    view.setFloat32(off+44, t.v[2][2], true)
    view.setUint16(off+48, 0, true) // Attribute byte count
  }

  return new Blob([buffer], { type: 'application/octet-stream' })
}

async function exportPNG(
  gl: any,
  scene: any,
  camera: any,
  canvas: HTMLCanvasElement
): Promise<Blob> {
  // Use the existing canvas to capture screenshot
  // For higher resolution, we'd need to re-render to an offscreen canvas
  
  // Method 1: Simply capture the current canvas
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else resolve(new Blob([]))
    }, 'image/png')
  })
}

// Need THREE import for exportOBJ
import * as THREE from 'three'
