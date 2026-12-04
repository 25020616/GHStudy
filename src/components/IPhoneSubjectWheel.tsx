import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Volume2, VolumeX } from 'lucide-react'
import type { Subject } from '../types'
import { playTapticTick } from '../utils/taptic'
import { Button, SUBJECT_TONES, SubjectIcon } from './ui'

interface IPhoneSubjectWheelProps {
  subjects: Subject[]
  activeSubjectId: string
  materialCountBySubject: Record<string, number>
  pendingTaskCountBySubject: Record<string, number>
  onSelect: (subjectId: string) => void
  onOpenSubject?: (subjectId: string) => void
  onAddSubject?: () => void
  compact?: boolean
  adaptiveTheme?: boolean
  iosPointerEnabled?: boolean
  tapticEnabled?: boolean
  onToggleTaptic?: () => void
}

const ITEM_DRAG_PX = 54

/**
 * Authentic iPhone UIPickerView 3D Cylindrical Drum + iPadOS Adaptive Magnetic Cursor
 * - Smooth spring physics via rAF
 * - External-sync guard prevents fighting with Bottom Dock / Ctrl+K / direct clicks!
 * - Rubber-band overscroll past top/bottom bounds
 * - Mouse wheel detent stepping (notched mouse + precision trackpad)
 * - Web Audio Taptic Engine mechanical tick on every subject detent
 * - iPadOS adaptive glass pointer orb that morphs & magnetically snaps to hovered rows
 */
export function IPhoneSubjectWheel({
  subjects,
  activeSubjectId,
  materialCountBySubject,
  pendingTaskCountBySubject,
  onSelect,
  onOpenSubject,
  onAddSubject,
  compact = false,
  adaptiveTheme = false,
  iosPointerEnabled = true,
  tapticEnabled = true,
  onToggleTaptic,
}: IPhoneSubjectWheelProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const pointerElRef = useRef<HTMLDivElement>(null)

  const activeIdx = useMemo(() => {
    const idx = subjects.findIndex(s => s.id === activeSubjectId)
    return idx >= 0 ? idx : 0
  }, [subjects, activeSubjectId])

  // Continuous physics state stored in refs for 60/120fps silky smooth animation
  const posRef = useRef(activeIdx)
  const velRef = useRef(0)
  const targetRef = useRef(activeIdx)
  // True while animating programmatically (dock click, direct item click, external prop change)
  // so intermediate frames NEVER emit spurious onSelect callbacks that overwrite the target!
  const programmaticScrollRef = useRef(false)

  const draggingRef = useRef(false)
  const dragPointerIdRef = useRef<number | null>(null)
  const capturedPointerRef = useRef(false)
  const dragStartYRef = useRef(0)
  const dragStartPosRef = useRef(0)
  const lastDragYRef = useRef(0)
  const lastDragTRef = useRef(0)
  const didDragMoveRef = useRef(false)
  const wheelAccumRef = useRef(0)
  const wheelSnapTimerRef = useRef<number | null>(null)
  const lastDetentIdxRef = useRef(activeIdx)

  // iPadOS pointer smooth spring state
  const pointerStateRef = useRef({
    visible: false,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    snapped: false,
    snapW: 24,
    snapH: 24,
  })
  const [pointerVisible, setPointerVisible] = useState(false)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  // Rendered float position updated from rAF loop
  const [displayPos, setDisplayPos] = useState(activeIdx)

  const subjectsRef = useRef(subjects)
  subjectsRef.current = subjects
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  const clampIdx = useCallback((idx: number) => {
    const len = subjectsRef.current.length
    if (len <= 0) return 0
    return Math.max(0, Math.min(len - 1, idx))
  }, [])

  // Sync external activeSubjectId changes (e.g. from Bottom Dock, Ctrl+K, Alt+Arrows) smoothly without fighting!
  useEffect(() => {
    if (!draggingRef.current && Math.round(targetRef.current) !== activeIdx) {
      programmaticScrollRef.current = true
      targetRef.current = activeIdx
      lastDetentIdxRef.current = activeIdx
    }
  }, [activeIdx])

  const notifyDetentIfChanged = useCallback((candidateFloat: number) => {
    if (programmaticScrollRef.current) return
    const list = subjectsRef.current
    if (!list.length) return
    const nearest = Math.max(0, Math.min(list.length - 1, Math.round(candidateFloat)))
    if (nearest !== lastDetentIdxRef.current) {
      lastDetentIdxRef.current = nearest
      playTapticTick(1)
      onSelectRef.current(list[nearest].id)
    }
  }, [])

  // Main 60/120fps spring + iPadOS pointer interpolation loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000)
      lastTime = now

      if (!draggingRef.current) {
        const diff = targetRef.current - posRef.current
        const stiffness = 240
        const damping = 26
        const accel = diff * stiffness - velRef.current * damping
        velRef.current += accel * dt
        posRef.current += velRef.current * dt

        if (Math.abs(diff) < 0.002 && Math.abs(velRef.current) < 0.005) {
          posRef.current = targetRef.current
          velRef.current = 0
          programmaticScrollRef.current = false
        } else if (programmaticScrollRef.current && Math.abs(diff) < 0.05) {
          programmaticScrollRef.current = false
        }
      }

      notifyDetentIfChanged(posRef.current)
      setDisplayPos(prev => (Math.abs(prev - posRef.current) > 0.0008 ? posRef.current : prev))

      // Smooth iPadOS magnetic pointer transform
      const ps = pointerStateRef.current
      const el = pointerElRef.current
      if (el && ps.visible) {
        const lerp = 1 - Math.pow(0.0004, dt)
        ps.x += (ps.tx - ps.x) * lerp
        ps.y += (ps.ty - ps.y) * lerp
        el.style.transform = `translate3d(${ps.x - ps.snapW / 2}px, ${ps.y - ps.snapH / 2}px, 0)`
        el.style.width = `${ps.snapW}px`
        el.style.height = `${ps.snapH}px`
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [notifyDetentIfChanged])

  // Native non-passive wheel listener so rolling mouse wheel spins subjects without scrolling page
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const onWheel = (e: WheelEvent) => {
      if (!subjectsRef.current.length) return
      e.preventDefault()
      e.stopPropagation()
      programmaticScrollRef.current = false

      let delta = e.deltaY
      if (e.deltaMode === 1) delta *= 32
      else if (e.deltaMode === 2) delta *= 120

      const isNotchedMouse = Math.abs(delta) >= 65
      if (isNotchedMouse) {
        const step = delta > 0 ? 1 : -1
        const next = clampIdx(Math.round(targetRef.current) + step)
        if (next !== Math.round(targetRef.current)) {
          targetRef.current = next
        } else {
          velRef.current += step * 2.1
          playTapticTick(0.45)
        }
        wheelAccumRef.current = 0
      } else {
        wheelAccumRef.current += delta
        const threshold = 42
        if (Math.abs(wheelAccumRef.current) >= threshold) {
          const steps = Math.trunc(wheelAccumRef.current / threshold)
          wheelAccumRef.current -= steps * threshold
          const next = clampIdx(Math.round(targetRef.current) + steps)
          targetRef.current = next
        }
      }

      if (wheelSnapTimerRef.current) window.clearTimeout(wheelSnapTimerRef.current)
      wheelSnapTimerRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0
        targetRef.current = clampIdx(Math.round(posRef.current))
      }, 140)
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stage.removeEventListener('wheel', onWheel)
      if (wheelSnapTimerRef.current) window.clearTimeout(wheelSnapTimerRef.current)
    }
  }, [clampIdx])

  const jumpToIndex = (idx: number) => {
    const clamped = clampIdx(idx)
    const list = subjectsRef.current
    if (!list[clamped]) return
    programmaticScrollRef.current = true
    targetRef.current = clamped
    lastDetentIdxRef.current = clamped
    playTapticTick(1)
    onSelectRef.current(list[clamped].id)
  }

  const stepBy = (delta: number) => {
    const cur = Math.round(targetRef.current)
    const next = clampIdx(cur + delta)
    if (next === cur) {
      velRef.current += delta * 2.0
      playTapticTick(0.45)
      return
    }
    jumpToIndex(next)
  }

  // Pointer drag + iPadOS adaptive pointer tracking
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    draggingRef.current = true
    didDragMoveRef.current = false
    dragPointerIdRef.current = e.pointerId
    capturedPointerRef.current = false
    dragStartYRef.current = e.clientY
    dragStartPosRef.current = posRef.current
    lastDragYRef.current = e.clientY
    lastDragTRef.current = performance.now()
    velRef.current = 0
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (iosPointerEnabled && e.pointerType !== 'touch' && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect()
      const rx = e.clientX - rect.left
      const ry = e.clientY - rect.top
      const ps = pointerStateRef.current
      if (!ps.visible) {
        ps.x = rx
        ps.y = ry
        ps.visible = true
        setPointerVisible(true)
      }

      if (hoveredIdx !== null && !didDragMoveRef.current) {
        const offset = hoveredIdx - posRef.current
        const angleRad = (Math.max(-76, Math.min(76, offset * 24)) * Math.PI) / 180
        const radius = compact ? 128 : 146
        const rowCenterY = rect.height / 2 + Math.sin(angleRad) * radius
        ps.snapped = true
        ps.tx = rect.width / 2 + (rx - rect.width / 2) * 0.08
        ps.ty = rowCenterY + (ry - rowCenterY) * 0.14
        ps.snapW = rect.width - 24
        ps.snapH = 52
      } else {
        ps.snapped = false
        ps.tx = rx
        ps.ty = ry
        ps.snapW = didDragMoveRef.current ? 18 : 26
        ps.snapH = didDragMoveRef.current ? 18 : 26
      }
    }

    if (!draggingRef.current) return
    const dy = e.clientY - dragStartYRef.current
    if (Math.abs(dy) > 6 && !didDragMoveRef.current) {
      didDragMoveRef.current = true
      programmaticScrollRef.current = false
      if (!capturedPointerRef.current && dragPointerIdRef.current !== null) {
        try {
          e.currentTarget.setPointerCapture(dragPointerIdRef.current)
          capturedPointerRef.current = true
        } catch {
          // ignore
        }
      }
    }
    if (!didDragMoveRef.current) return

    const rawPos = dragStartPosRef.current - dy / ITEM_DRAG_PX
    const maxIdx = Math.max(0, subjects.length - 1)

    let dampedPos = rawPos
    if (rawPos < 0) {
      dampedPos = rawPos / (1 + Math.abs(rawPos) * 0.65)
    } else if (rawPos > maxIdx) {
      const over = rawPos - maxIdx
      dampedPos = maxIdx + over / (1 + over * 0.65)
    }

    const now = performance.now()
    const dt = Math.max(8, now - lastDragTRef.current) / 1000
    const instVel = -(e.clientY - lastDragYRef.current) / ITEM_DRAG_PX / dt
    velRef.current = velRef.current * 0.45 + instVel * 0.55

    posRef.current = dampedPos
    targetRef.current = dampedPos
    lastDragYRef.current = e.clientY
    lastDragTRef.current = now
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    const wasDrag = didDragMoveRef.current
    if (capturedPointerRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // ignore
      }
      capturedPointerRef.current = false
    }
    dragPointerIdRef.current = null
    if (wasDrag) {
      const projected = posRef.current + velRef.current * 0.19
      targetRef.current = clampIdx(Math.round(projected))
    }
  }

  const handlePointerLeave = () => {
    pointerStateRef.current.visible = false
    setPointerVisible(false)
    setHoveredIdx(null)
  }

  const currentSubject = subjects[clampIdx(Math.round(displayPos))] ?? subjects[0]
  const activeTone = currentSubject ? SUBJECT_TONES[currentSubject.color] : SUBJECT_TONES.blue
  const radius = compact ? 128 : 146

  return (
    <div
      className={`ios-wheel-shell ${adaptiveTheme ? 'ios-wheel-adaptive' : ''}`}
      onKeyDown={e => {
        if (e.key === 'ArrowDown' || e.key === 'j') {
          e.preventDefault()
          stepBy(1)
        } else if (e.key === 'ArrowUp' || e.key === 'k') {
          e.preventDefault()
          stepBy(-1)
        } else if (e.key === 'Enter' && currentSubject && onOpenSubject) {
          onOpenSubject(currentSubject.id)
        }
      }}
      tabIndex={0}
      role="listbox"
      aria-label="Con lăn chọn môn học kiểu iPhone"
      aria-activedescendant={currentSubject ? `wheel-${currentSubject.id}` : undefined}
    >
      <div className="ios-wheel-header">
        <span>Con lăn môn học · iOS Wheel</span>
        <div className="flex items-center gap-1.5">
          <span className="ios-wheel-badge">
            {subjects.length ? `${Math.min(subjects.length, Math.round(displayPos) + 1)} / ${subjects.length}` : '0'}
          </span>
          {onToggleTaptic && (
            <button
              type="button"
              onClick={onToggleTaptic}
              title={tapticEnabled ? 'Tắt tiếng click Taptic' : 'Bật tiếng click Taptic'}
              aria-label={tapticEnabled ? 'Tắt âm Taptic' : 'Bật âm Taptic'}
              className="icon-action-btn w-7 h-7"
              style={{ color: tapticEnabled ? '#a9c8ff' : '#6f82a6' }}
            >
              {tapticEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            </button>
          )}
        </div>
      </div>

      <div
        ref={stageRef}
        className={`ios-wheel-stage ${compact ? 'is-compact' : ''} ${iosPointerEnabled ? 'has-ios-cursor' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      >
        <div className="ios-wheel-lens" aria-hidden>
          <span
            className="ios-wheel-lens-bar"
            style={{
              backgroundColor: activeTone.solid,
              boxShadow: `0 0 12px ${activeTone.glow}`,
            }}
          />
        </div>

        <div className="ios-wheel-ticks" aria-hidden>
          {Array.from({ length: 17 }, (_, i) => {
            const distFromCenter = Math.abs(i - 8)
            const wave = Math.cos((i - 8 + (displayPos % 1)) * 0.55)
            const width = distFromCenter === 0 ? 10 : Math.max(3, Math.round(4 + Math.max(0, wave) * 4))
            return (
              <span
                key={i}
                className="ios-wheel-tick"
                style={{
                  width,
                  opacity: distFromCenter === 0 ? 1 : Math.max(0.22, 0.8 - distFromCenter * 0.08),
                  backgroundColor: distFromCenter === 0 ? activeTone.solid : undefined,
                }}
              />
            )
          })}
        </div>

        {iosPointerEnabled && (
          <div
            ref={pointerElRef}
            aria-hidden
            className={`ios-adaptive-pointer ${hoveredIdx !== null ? 'is-snapped' : ''}`}
            style={{ opacity: pointerVisible ? 1 : 0 }}
          />
        )}

        {subjects.length === 0 ? (
          <div className="h-full grid place-items-center text-center px-4 text-xs text-[var(--muted)]">
            Chưa có môn học nào trong học kỳ này.
          </div>
        ) : (
          subjects.map((sub, idx) => {
            const offset = idx - displayPos
            if (Math.abs(offset) > 3.6) return null

            const angleDeg = Math.max(-76, Math.min(76, offset * 24))
            const angleRad = (angleDeg * Math.PI) / 180
            const translateY = Math.sin(angleRad) * radius
            const translateZ = (Math.cos(angleRad) - 1) * 46
            const scale = 1 - Math.min(0.22, Math.abs(offset) * 0.064)
            const opacity = Math.max(0.22, 1 - Math.abs(offset) * 0.27)
            const isCenter = Math.abs(offset) < 0.46
            const tone = SUBJECT_TONES[sub.color]
            const matCount = materialCountBySubject[sub.id] ?? 0
            const taskCount = pendingTaskCountBySubject[sub.id] ?? 0

            return (
              <button
                key={sub.id}
                id={`wheel-${sub.id}`}
                type="button"
                role="option"
                aria-selected={isCenter}
                className={`ios-wheel-item ${isCenter ? 'is-active' : ''}`}
                style={{
                  transform: `translate3d(0, ${translateY.toFixed(2)}px, ${translateZ.toFixed(2)}px) rotateX(${(-angleDeg).toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                  opacity: Number(opacity.toFixed(3)),
                  zIndex: isCenter ? 6 : Math.max(1, 5 - Math.round(Math.abs(offset))),
                }}
                onPointerEnter={e => {
                  if (e.pointerType !== 'touch') setHoveredIdx(idx)
                }}
                onPointerLeave={() => setHoveredIdx(prev => (prev === idx ? null : prev))}
                onClick={() => {
                  if (didDragMoveRef.current) return
                  if (Math.round(targetRef.current) === idx) {
                    onOpenSubject?.(sub.id)
                  } else {
                    jumpToIndex(idx)
                  }
                }}
              >
                <span
                  className="ios-wheel-item-icon"
                  style={{
                    background: tone.soft,
                    color: tone.solid,
                    borderColor: isCenter ? tone.glow : 'rgba(255,255,255,0.1)',
                    boxShadow: isCenter ? `0 0 14px ${tone.soft}` : undefined,
                  }}
                >
                  <SubjectIcon icon={sub.icon} size={16} />
                </span>
                <span className="ios-wheel-item-copy">
                  <span className="ios-wheel-item-name">{sub.shortName || sub.name}</span>
                  <span className="ios-wheel-item-sub">
                    {sub.code} · {sub.credits} TC{taskCount > 0 ? ` · ${taskCount} deadline` : ''}
                  </span>
                </span>
                <span className="ios-wheel-item-count">{matCount} bài</span>
              </button>
            )
          })
        )}
      </div>

      <div className="ios-wheel-footer">
        <span>Lăn chuột / Kéo lên xuống · ↑↓</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label="Môn phía trên"
            className="icon-action-btn w-7 h-7"
          >
            <ChevronUp size={15} />
          </button>
          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label="Môn phía dưới"
            className="icon-action-btn w-7 h-7"
          >
            <ChevronDown size={15} />
          </button>
          {onAddSubject && (
            <Button variant="quiet" size="sm" onClick={onAddSubject} style={{ color: '#a9c8ff', minHeight: 28, paddingInline: 8 }}>
              <Plus size={13} /> Môn
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
