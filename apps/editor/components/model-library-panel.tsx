'use client'

import { useState, useEffect, useCallback } from 'react'
import { Icon as IconifyIcon } from '@iconify/react'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useEditor } from '@pascal-app/editor'

interface ModelItem {
  id: string
  name: string
  thumbnail: string
  category: string
}

// TODO: Replace with actual API call to load models from /public/items/
const SAMPLE_MODELS: ModelItem[] = [
  { id: 'bed', name: 'Bed', thumbnail: '/items/bed/thumbnail.webp', category: 'Bedroom' },
  { id: 'sofa', name: 'Sofa', thumbnail: '/items/sofa/thumbnail.webp', category: 'Living Room' },
  { id: 'table', name: 'Dining Table', thumbnail: '/items/table/thumbnail.webp', category: 'Dining' },
  { id: 'chair', name: 'Chair', thumbnail: '/items/chair/thumbnail.webp', category: 'Dining' },
  { id: 'bookshelf', name: 'Bookshelf', thumbnail: '/items/bookshelf/thumbnail.webp', category: 'Office' },
]

export function ModelLibraryPanel() {
  const [models, setModels] = useState<ModelItem[]>(SAMPLE_MODELS)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const isSidebarOpen = useEditor((state) => state.isSidebarOpen)

  // Load models from /public/items/ (TODO: implement proper scanning)
  useEffect(() => {
    // For now, use sample models
    // In production, scan /public/items/ directory or call API
    setModels(SAMPLE_MODELS)
  }, [])

  const filteredModels = models.filter((model) =>
    model.name.toLowerCase().includes(search.toLowerCase()) ||
    model.category.toLowerCase().includes(search.toLowerCase())
  )

  const handleDragStart = useCallback((event: React.DragEvent, modelId: string) => {
    event.dataTransfer.setData('modelId', modelId)
    event.dataTransfer.effectAllowed = 'copy'
  }, [])

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    const modelId = event.dataTransfer.getData('modelId')
    if (!modelId) return

    // TODO: Implement actual model placement in 3D scene
    console.log('Drop model:', modelId, 'at position:', event.clientX, event.clientY)
    
    // In production, this would:
    // 1. Load GLB model from /items/{modelId}/model.glb
    // 2. Calculate 3D position from drop coordinates (raycasting)
    // 3. Add to scene via MCP tool or direct state update
  }, [])

  if (!isSidebarOpen) return null

  return (
    <div className="flex h-full flex-col border-l border-border/50 bg-background/95">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 px-3 py-2">
        <h3 className="text-sm font-semibold">Model Library</h3>
        <span className="text-xs text-muted-foreground">{filteredModels.length} models</span>
      </div>

      {/* Search */}
      <div className="border-b border-border/50 px-3 py-2">
        <Input
          placeholder="Search models..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 text-xs"
        />
      </div>

      {/* Model Grid */}
      <ScrollArea className="flex-1">
        <div className="grid grid-cols-2 gap-2 p-3">
          {filteredModels.map((model) => (
            <div
              key={model.id}
              draggable
              onDragStart={(e) => handleDragStart(e, model.id)}
              className="flex flex-col items-center gap-1.5 rounded-lg border border-border/50 p-2 transition-colors hover:border-border hover:bg-accent/50 cursor-grab active:cursor-grabbing"
            >
              <div className="flex h-16 w-full items-center justify-center overflow-hidden rounded-md bg-muted/50">
                {/* Thumbnail */}
                <IconifyIcon height={32} icon="lucide:box" width={32} className="text-muted-foreground/50" />
              </div>
              <span className="text-center text-xs font-medium">{model.name}</span>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Drop Zone Hint */}
      <div
        className="border-t border-border/50 px-3 py-2 text-center text-xs text-muted-foreground"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        Drop models in the 3D viewport to place them
      </div>
    </div>
  )
}
