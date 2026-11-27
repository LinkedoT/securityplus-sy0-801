import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react'
import { domains, objectiveById } from '../lib/content'
import { domainPercent, objectivePercent, useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import type { Domain, Objective } from '../lib/types'

const VIEW_W = 1200
const VIEW_H = 900
const CX = VIEW_W / 2
const CY = VIEW_H / 2

const DOMAIN_RADIUS = 280
const OBJECTIVE_RADIUS = 110
const OBJECTIVE_R = 18
const OBJECTIVE_C = 2 * Math.PI * OBJECTIVE_R
const ANGLES = [90, 18, -54, -126, 162]

const MIN_SCALE = 0.6
const MAX_SCALE = 2.2
const DRAG_THRESHOLD = 5

interface View {
  scale: number
  tx: number
  ty: number
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  tx: number
  ty: number
  moved: boolean
  nav: string | null
}

interface DomainNode {
  domain: Domain
  angle: number
  x: number
  y: number
  percent: number
}

interface ObjectiveNode {
  objective: Objective
  domain: Domain
  domainX: number
  domainY: number
  x: number
  y: number
  percent: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export default function ProgramMap() {
  const { progress } = useProgress()
  const svgRef = useRef<SVGSVGElement | null>(null)
  const drag = useRef<DragState | null>(null)
  const [view, setView] = useState<View>({ scale: 1, tx: 0, ty: 0 })
  const [dragging, setDragging] = useState(false)

  const { domainNodes, objectiveNodes } = useMemo(() => {
    const dNodes: DomainNode[] = domains.map((domain, i) => {
      const angle = (ANGLES[i % ANGLES.length] * Math.PI) / 180
      return {
        domain,
        angle,
        x: CX + DOMAIN_RADIUS * Math.cos(angle),
        y: CY - DOMAIN_RADIUS * Math.sin(angle),
        percent: domainPercent(domain.id, progress),
      }
    })

    const oNodes: ObjectiveNode[] = []
    for (const dn of dNodes) {
      const ids = dn.domain.objectives
      ids.forEach((id, i) => {
        const objective = objectiveById.get(id)
        if (!objective) return
        const angle = dn.angle + (i * 2 * Math.PI) / ids.length
        oNodes.push({
          objective,
          domain: dn.domain,
          domainX: dn.x,
          domainY: dn.y,
          x: dn.x + OBJECTIVE_RADIUS * Math.cos(angle),
          y: dn.y - OBJECTIVE_RADIUS * Math.sin(angle),
          percent: objectivePercent(objective, progress),
        })
      })
    }
    return { domainNodes: dNodes, objectiveNodes: oNodes }
  }, [progress])

  function zoomAt(factor: number, px = CX, py = CY) {
    setView((prev) => {
      const scale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE)
      const ratio = scale / prev.scale
      return {
        scale,
        tx: px - ratio * (px - prev.tx),
        ty: py - ratio * (py - prev.ty),
      }
    })
  }

  function recenter() {
    setView({ scale: 1, tx: 0, ty: 0 })
  }

  function onWheel(e: ReactWheelEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (!rect.width) return
    const k = VIEW_W / rect.width
    zoomAt(Math.exp(-e.deltaY * 0.0015), (e.clientX - rect.left) * k, (e.clientY - rect.top) * k)
  }

  // React attache `wheel` en mode passif : un écouteur natif empêche le défilement
  // de la page pendant le zoom, sans interférer avec le gestionnaire onWheel.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const preventScroll = (e: WheelEvent) => e.preventDefault()
    svg.addEventListener('wheel', preventScroll, { passive: false })
    return () => svg.removeEventListener('wheel', preventScroll)
  }, [])

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const svg = svgRef.current
    if (!svg) return
    const target = e.target as Element
    const navEl = target.closest('[data-nav]')
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      tx: view.tx,
      ty: view.ty,
      moved: false,
      nav: navEl ? navEl.getAttribute('data-nav') : null,
    }
    svg.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    const state = drag.current
    if (!state || state.pointerId !== e.pointerId) return
    const dx = e.clientX - state.startX
    const dy = e.clientY - state.startY
    if (!state.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (!rect.width) return
    const k = VIEW_W / rect.width
    state.moved = true
    setDragging(true)
    setView((prev) => ({ ...prev, tx: state.tx + dx * k, ty: state.ty + dy * k }))
  }

  function onPointerUp(e: ReactPointerEvent<SVGSVGElement>) {
    const state = drag.current
    if (!state || state.pointerId !== e.pointerId) return
    const svg = svgRef.current
    if (svg && svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId)
    drag.current = null
    setDragging(false)
    if (!state.moved && state.nav) navigate(state.nav)
  }

  function onPointerCancel(e: ReactPointerEvent<SVGSVGElement>) {
    const state = drag.current
    if (!state || state.pointerId !== e.pointerId) return
    const svg = svgRef.current
    if (svg && svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId)
    drag.current = null
    setDragging(false)
  }

  return (
    <div className="pmap">
      <div className="pmap-toolbar" role="group" aria-label="Contrôles de la carte">
        <button
          type="button"
          className="pmap-btn"
          onClick={() => zoomAt(1.2)}
          title="Zoomer"
          aria-label="Zoomer"
        >
          +
        </button>
        <button
          type="button"
          className="pmap-btn"
          onClick={() => zoomAt(1 / 1.2)}
          title="Dézoomer"
          aria-label="Dézoomer"
        >
          −
        </button>
        <button type="button" className="pmap-btn" onClick={recenter} title="Recentrer la carte">
          Recentrer
        </button>
      </div>

      <svg
        ref={svgRef}
        className="pmap-svg"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label="Carte mentale interactive du programme CompTIA Security+ SY0-801 : cinq domaines et vingt-sept objectifs. Faites glisser pour déplacer, cliquez sur un noeud pour l'ouvrir."
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          touchAction: 'none',
          cursor: dragging ? 'grabbing' : 'grab',
        }}
      >
        <g transform={`translate(${view.tx} ${view.ty}) scale(${view.scale})`}>
          {/* Liens centre → domaines → objectifs */}
          <g fill="none">
            {domainNodes.map((dn) => (
              <line
                key={`c-${dn.domain.id}`}
                className="pmap-link"
                x1={CX}
                y1={CY}
                x2={dn.x}
                y2={dn.y}
                stroke="var(--border)"
                strokeWidth={2.5}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {objectiveNodes.map((on) => (
              <line
                key={`d-${on.objective.id}`}
                className="pmap-link"
                x1={on.domainX}
                y1={on.domainY}
                x2={on.x}
                y2={on.y}
                stroke={on.domain.color}
                strokeOpacity={0.28}
                strokeWidth={1.5}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>

          {/* Noeud central */}
          <g className="pmap-center" transform={`translate(${CX} ${CY})`}>
            <title>Security+ SY0-801 — centre du programme</title>
            <rect
              x={-128}
              y={-48}
              width={256}
              height={96}
              rx={26}
              fill="var(--surface)"
              stroke="var(--accent)"
              strokeWidth={2}
            />
            <rect x={-128} y={-48} width={256} height={96} rx={26} fill="var(--accent)" fillOpacity={0.06} />
            <text
              className="pmap-label"
              textAnchor="middle"
              y={-4}
              fontSize={23}
              fontWeight={800}
              fill="var(--text-strong)"
              letterSpacing="0.5"
            >
              SECURITY+
            </text>
            <text
              className="pmap-label"
              textAnchor="middle"
              y={24}
              fontSize={14}
              fontWeight={700}
              fill="var(--accent)"
              letterSpacing="3"
            >
              SY0-801
            </text>
          </g>

          {/* Noeuds de domaines */}
          {domainNodes.map((dn) => (
            <g
              key={dn.domain.id}
              className="pmap-domain"
              data-nav={`domain/${dn.domain.id}`}
              transform={`translate(${dn.x} ${dn.y})`}
              style={{ cursor: 'pointer' }}
            >
              <title>{`${dn.domain.fr} — ${dn.domain.weight} % du programme — ${dn.percent} % complété`}</title>
              <rect
                x={-88}
                y={-30}
                width={176}
                height={60}
                rx={16}
                fill="var(--surface)"
                stroke={dn.domain.color}
                strokeWidth={2}
              />
              <rect x={-88} y={-30} width={176} height={60} rx={16} fill={dn.domain.color} fillOpacity={0.08} />
              <text
                className="pmap-label"
                textAnchor="middle"
                y={-5}
                fontSize={13}
                fontWeight={700}
                fill="var(--text)"
              >
                {dn.domain.short ?? dn.domain.fr}
              </text>
              <text className="pmap-label" textAnchor="middle" y={13} fontSize={10.5} fill="var(--muted)">
                {`${dn.domain.weight} % · ${dn.percent} % complété`}
              </text>
              <rect x={-52} y={20} width={104} height={3} rx={1.5} fill="var(--border)" />
              {dn.percent > 0 && (
                <rect
                  x={-52}
                  y={20}
                  width={(104 * dn.percent) / 100}
                  height={3}
                  rx={1.5}
                  fill={dn.domain.color}
                />
              )}
            </g>
          ))}

          {/* Noeuds d'objectifs */}
          {objectiveNodes.map((on) => (
            <g
              key={on.objective.id}
              className="pmap-obj"
              data-nav={`objective/${on.objective.id}`}
              transform={`translate(${on.x} ${on.y})`}
              style={{ cursor: 'pointer' }}
            >
              <title>{`${on.objective.id} — ${on.objective.titleFr} — ${on.percent} %`}</title>
              <circle r={OBJECTIVE_R} fill="var(--surface-2)" stroke="var(--border)" strokeWidth={1.5} />
              {on.percent > 0 && (
                <>
                  <circle r={OBJECTIVE_R} fill={on.domain.color} fillOpacity={0.08 + on.percent / 500} />
                  <circle
                    r={OBJECTIVE_R}
                    fill="none"
                    stroke={on.domain.color}
                    strokeWidth={3.5}
                    strokeDasharray={`${(OBJECTIVE_C * on.percent) / 100} ${OBJECTIVE_C}`}
                    transform="rotate(-90)"
                  />
                </>
              )}
              <circle r={12} fill="var(--surface)" fillOpacity={0.92} />
              <text
                className="pmap-label"
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={10.5}
                fontWeight={700}
                fill={on.percent > 0 ? 'var(--text-strong)' : 'var(--muted)'}
              >
                {on.objective.id}
              </text>
            </g>
          ))}
        </g>
      </svg>

      <div className="pmap-legend">
        <span>Gris = à commencer · Couleur = progression</span>
        <span>Pincez ou utilisez + / − pour zoomer</span>
      </div>
    </div>
  )
}
