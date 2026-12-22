import { useEffect, useRef, useState } from 'react'
import { niceTicks } from './data.js'

const MARGIN = { top: 14, right: 14, bottom: 30, left: 48 }

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

// points: [{ x, label, value, note? }], sorted by x.
export default function LineChart({ points, label, format, tickLabel, domain, height = 230 }) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState(null)

  const values = points.map((p) => p.value)
  const ticks = domain ? niceTicks(...domain) : niceTicks(Math.min(...values), Math.max(...values))
  const [low, high] = [ticks[0], ticks.at(-1)]
  const [firstX, lastX] = [points[0].x, points.at(-1).x]
  const right = width - MARGIN.right
  const bottom = height - MARGIN.bottom
  const toX = (x) => MARGIN.left + ((x - firstX) / (lastX - firstX || 1)) * (right - MARGIN.left)
  const toY = (v) => bottom - ((v - low) / (high - low)) * (bottom - MARGIN.top)
  const line = points.map((p) => `${toX(p.x).toFixed(1)},${toY(p.value).toFixed(1)}`).join(' L')

  const labelCount = Math.max(2, Math.min(7, Math.floor(width / 95)))
  const labelled = Array.from({ length: labelCount }, (_, i) =>
    Math.round((i / (labelCount - 1)) * (points.length - 1)),
  )
  const point = points[active]

  function pointAt(event) {
    const x = event.clientX - ref.current.getBoundingClientRect().left
    let nearest = 0
    points.forEach((p, i) => {
      if (Math.abs(toX(p.x) - x) < Math.abs(toX(points[nearest].x) - x)) nearest = i
    })
    setActive(nearest)
  }

  function onKeyDown(event) {
    const last = points.length - 1
    const from = Math.min(active ?? last, last)
    const next = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[event.key]
    if (event.key === 'Escape') setActive(null)
    if (next === undefined) return
    event.preventDefault()
    setActive(Math.max(0, Math.min(last, next)))
  }

  return (
    <div
      ref={ref}
      className="chart"
      style={{ height }}
      tabIndex={0}
      role="group"
      aria-label={`${label}. Use the left and right arrow keys to read each value.`}
      onPointerMove={pointAt}
      onPointerDown={pointAt}
      onPointerLeave={() => setActive(null)}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
    >
      {width > 0 && (
        <svg width={width} height={height} aria-hidden="true">
          {ticks.map((tick) => (
            <g key={tick}>
              <line className="grid" x1={MARGIN.left} x2={right} y1={toY(tick)} y2={toY(tick)} />
              <text x={MARGIN.left - 10} y={toY(tick)} dy="0.35em" textAnchor="end">{format(tick)}</text>
            </g>
          ))}
          {labelled.map((index, i) => (
            <text
              key={index}
              x={toX(points[index].x)}
              y={height - 6}
              textAnchor={i === 0 ? 'start' : i === labelled.length - 1 ? 'end' : 'middle'}
            >
              {tickLabel(points[index])}
            </text>
          ))}
          <path className="line" d={`M${line}`} />
          {point && (
            <>
              <line className="crosshair" x1={toX(point.x)} x2={toX(point.x)} y1={MARGIN.top} y2={bottom} />
              <circle className="dot" cx={toX(point.x)} cy={toY(point.value)} r="5" />
            </>
          )}
        </svg>
      )}
      <div
        className="tooltip"
        hidden={!point}
        role="status"
        style={point && { left: Math.max(80, Math.min(width - 80, toX(point.x))), top: toY(point.value) }}
        data-below={point && toY(point.value) < 90 ? '' : undefined}
      >
        {point && <><b>{format(point.value, true)}</b><span>{point.label}</span>{point.note && <span>{point.note}</span>}</>}
      </div>
    </div>
  )
}

export function ChartTable({ points, format, columns }) {
  return (
    <details>
      <summary>Show as a table</summary>
      <div className="table-scroll" tabIndex={0} role="group" aria-label={columns.join(' and ')}>
        <table>
          <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {points.map((p) => <tr key={p.x}><td>{p.label}</td><td>{format(p.value, true)}</td></tr>)}
          </tbody>
        </table>
      </div>
    </details>
  )
}
