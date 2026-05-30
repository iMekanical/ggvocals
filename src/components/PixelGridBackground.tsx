import { For, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import { PIXEL_GRID_PRESETS, type PixelGridPreset } from '../backgrounds/pixelGridPresets'
import '../backgrounds/pixelGrid.css'

const DISPLAY_MS = 10000
const BLACKOUT_MS = 2000
const TICK_MS = 120

type Viewport = { width: number, height: number }
type Cell = { id: number, row: number, col: number, x: number, y: number, size: number }

function cellSize (viewport: Viewport) {
  const min = Math.min(viewport.width, viewport.height)
  return min > 1200 ? 65 : min > 950 ? 55 : min > 750 ? 45 : 35
}

function makeCells (viewport: Viewport): Cell[] {
  const size = cellSize(viewport)
  const cols = Math.ceil(viewport.width / size) + 1
  const rows = Math.ceil(viewport.height / size) + 1
  const cells: Cell[] = []
  let id = 0
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      cells.push({ id, row, col, x: col * size, y: row * size, size })
      id += 1
    }
  }
  return cells
}

function hash (row: number, col: number, seed: number) {
  const n = Math.sin(row * 127.1 + col * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function pick (palette: readonly string[], value: number) {
  return palette[Math.floor(Math.abs(value) * palette.length) % palette.length]
}

function fibonacciIndex (n: number) {
  let a = 1
  let b = 1
  let total = 2
  while (total < n) {
    const next = a + b
    a = b
    b = next
    total += next
  }
  return total
}

function cellStyle (cell: Cell, preset: PixelGridPreset, tick: number, viewport: Viewport) {
  const cols = Math.ceil(viewport.width / cell.size) + 1
  const rows = Math.ceil(viewport.height / cell.size) + 1
  const centerRow = rows / 2
  const centerCol = cols / 2
  const dx = cell.col - centerCol
  const dy = cell.row - centerRow
  const dist = Math.hypot(dx, dy)
  const maxDist = Math.hypot(centerCol, centerRow)
  const h = hash(cell.row, cell.col, Math.floor(tick / 4))
  let fill = preset.base
  let opacity = 0.82
  let scale = 1

  switch (preset.mode) {
    case 'ark-starmap': {
      const spark = hash(cell.row, cell.col, Math.floor(tick / 2)) > 0.965
      const quad = hash(Math.floor(cell.row / 2), Math.floor(cell.col / 2), Math.floor(tick / 6)) > 0.94
      fill = spark || quad ? pick(preset.accents, h) : preset.base
      opacity = spark ? 1 : quad ? .95 : .74
      break
    }
    case 'raindrops': {
      const head = (cell.row + Math.floor(hash(0, cell.col, 3) * rows) - tick) % rows
      const trail = Math.abs(head)
      const active = trail < 4 || trail > rows - 4
      fill = active ? preset.accents[Math.min(2, trail)] ?? preset.accents[0] : preset.base
      opacity = active ? 1 - Math.min(trail, rows - trail) * .14 : .68
      break
    }
    case 'eaters': {
      const walker = Math.floor((tick * .85 + cell.col * .65 + hash(cell.row, 0, 2) * 12) % rows)
      const eaten = cell.row < walker && hash(cell.row, cell.col, 7) > .25
      const mouth = Math.abs(cell.row - walker) < 2
      fill = mouth ? preset.accents[0] : eaten ? preset.accents[1] : preset.base
      opacity = mouth ? 1 : eaten ? .9 : .68
      break
    }
    case 'glass': {
      const pane = hash(Math.floor(cell.row / 2), Math.floor(cell.col / 2), Math.floor(tick / 5))
      fill = pick(preset.accents, pane)
      opacity = .52 + pane * .46
      scale = pane > .72 ? .96 : 1
      break
    }
    case 'radiator': {
      const ring = Math.abs((dist - tick * .45) % 9)
      const active = ring < 1.4
      fill = active ? pick(preset.accents, dist / maxDist + tick * .03) : preset.base
      opacity = active ? 1 : .62
      break
    }
    case 'rgby': {
      const corners = [cell.row + cell.col - tick, cell.row + (cols - cell.col) - tick, (rows - cell.row) + cell.col - tick, (rows - cell.row) + (cols - cell.col) - tick]
      const idx = corners.findIndex(v => Math.abs(v % 22) < 2)
      fill = idx >= 0 ? preset.accents[idx] : preset.base
      opacity = idx >= 0 ? .96 : .6
      break
    }
    case 'chasers': {
      const serpent = (cell.id - tick * 5 + Math.floor(h * 80)) % 120
      const active = serpent > 0 && serpent < 13
      fill = active ? pick(preset.accents, h + tick * .03) : preset.base
      opacity = active ? 1 - serpent / 20 : .56
      break
    }
    case 'particles': {
      const diagA = Math.abs(((cell.row + cell.col + tick) % 31) - 15)
      const diagB = Math.abs(((cell.row - cell.col + tick) % 37) - 18)
      const active = (diagA < 1.2 && h > .52) || (diagB < 1.2 && h > .72)
      fill = active ? pick(preset.accents, h) : preset.base
      opacity = active ? .96 : .58
      break
    }
    case 'fibonacci': {
      const threshold = fibonacciIndex((tick * 3) % Math.max(2, cell.id + 1))
      const active = cell.id < threshold % (cols * rows)
      fill = active ? pick(preset.accents, cell.id / 11) : preset.base
      opacity = active ? .92 : .58
      scale = active && h > .92 ? .72 : 1
      break
    }
    case 'orbital': {
      const ring = Math.min(cell.row, cell.col, rows - cell.row - 1, cols - cell.col - 1)
      const perimeterPhase = (cell.row + cell.col + tick + ring * 7) % 28
      const active = perimeterPhase < 2
      fill = active ? pick(preset.accents, ring / 5) : preset.base
      opacity = active ? 1 : .58
      break
    }
    case 'maze': {
      const path = (cell.row % 4 === 0 || cell.col % 5 === 0) && hash(cell.row, cell.col, 1) > .22
      const pulse = Math.abs(((cell.row + cell.col + tick) % 18) - 9) < 1.2
      fill = path ? (pulse ? preset.accents[4] : pick(preset.accents.slice(0, 4), h)) : preset.base
      opacity = path ? .98 : .65
      break
    }
  }

  return { fill, opacity, transform: `scale(${scale})` }
}

type PixelGridBackgroundProps = {
  disabled?: boolean
}

export function PixelGridBackground (props: PixelGridBackgroundProps) {
  const [viewport, setViewport] = createSignal<Viewport>({ width: 1280, height: 720 })
  const [tick, setTick] = createSignal(0)
  const [activeIndex, setActiveIndex] = createSignal(0)
  const [blackout, setBlackout] = createSignal(false)

  const preset = createMemo(() => PIXEL_GRID_PRESETS[activeIndex()])
  const cells = createMemo(() => makeCells(viewport()))
  const gap = createMemo(() => preset().cellGap ?? 2)

  onMount(() => {
    const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight })
    resize()
    window.addEventListener('resize', resize)
    const animation = window.setInterval(() => setTick(value => value + 1), TICK_MS)
    const cycle = window.setInterval(() => {
      setBlackout(true)
      window.setTimeout(() => {
        setActiveIndex(index => (index + 1) % PIXEL_GRID_PRESETS.length)
        setBlackout(false)
      }, BLACKOUT_MS)
    }, DISPLAY_MS + BLACKOUT_MS)

    onCleanup(() => {
      window.removeEventListener('resize', resize)
      window.clearInterval(animation)
      window.clearInterval(cycle)
    })
  })

  createEffect(() => {
    document.documentElement.style.setProperty('--pixel-grid-background', preset().background ?? '#000')
  })

  return (
    <div
      class={`pixel-grid-wrap${blackout() ? ' blackout' : ''}${props.disabled ? ' disabled' : ''}`}
      data-preset={preset().id}
      aria-hidden="true"
      style={{ '--pixel-grid-background': preset().background ?? '#000' }}
    >
      <div class="pixel-grid-backdrop" />
      <svg class="pixel-grid-svg" viewBox={`0 0 ${viewport().width} ${viewport().height}`} preserveAspectRatio="none">
        <For each={cells()}>{cell => {
          const style = createMemo(() => cellStyle(cell, preset(), tick(), viewport()))
          return (
            <rect
              class="pixel-grid-cell"
              x={cell.x}
              y={cell.y}
              width={Math.max(1, cell.size - gap())}
              height={Math.max(1, cell.size - gap())}
              rx={preset().mode === 'glass' ? 3 : 0}
              ry={preset().mode === 'glass' ? 3 : 0}
              fill={style().fill}
              opacity={style().opacity}
              style={{ transform: style().transform }}
            />
          )
        }}</For>
      </svg>
    </div>
  )
}
