import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { BookOpen, Plus } from 'lucide-react'
import type { Subject } from '../types'
import { playTapticTick } from '../utils/taptic'
import { SUBJECT_TONES, spring } from './ui'

interface SubjectDockScrubberProps {
  subjects: Subject[]
  activeSubjectId: string
  materialCountBySubject: Record<string, number>
  onSelect: (subjectId: string) => void
  onOpenVault: (subjectId: string) => void
  onQuickAddMaterial: () => void
}

/**
 * Floating iOS Glass Bottom Subject Scrubber Dock
 * - Direct click on ANY subject selects immediately (no pointer-capture click swallowing)
 * - Smooth iOS spring hover ghost-pill glides under cursor as you move across subjects
 * - Drag-scrub horizontally with floating preview tooltip & Taptic Engine tick
 * - Native non-passive wheel listener rolls subjects smoothly without scrolling page!
 */
export function SubjectDockScrubber({
  subjects,
  activeSubjectId,
  materialCountBySubject,
  onSelect,
  onOpenVault,
  onQuickAddMaterial,
}: SubjectDockScrubberProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const pointerDownRef = useRef(false)
  const startXRef = useRef(0)
  const movedRef = useRef(false)
  const capturedRef = useRef(false)
  const wheelAccumRef = useRef(0)

  const activeIdx = useMemo(() => {
    const idx = subjects.findIndex(s => s.id === activeSubjectId)
    return idx >= 0 ? idx : 0
  }, [subjects, activeSubjectId])

  const subjectsRef = useRef(subjects)
  subjectsRef.current = subjects
  const activeIdxRef = useRef(activeIdx)
  activeIdxRef.current = activeIdx
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  // Native non-passive wheel handler so rolling over dock switches subjects cleanly without page scroll
  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const onWheel = (e: WheelEvent) => {
      const list = subjectsRef.current
      if (!list.length) return
      e.preventDefault()
      e.stopPropagation()

      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(raw) >= 50) {
        const dir = raw > 0 ? 1 : -1
        const nextIdx = Math.max(0, Math.min(list.length - 1, activeIdxRef.current + dir))
        if (nextIdx !== activeIdxRef.current) {
          playTapticTick(0.95)
          onSelectRef.current(list[nextIdx].id)
        }
        wheelAccumRef.current = 0
      } else {
        wheelAccumRef.current += raw
        if (Math.abs(wheelAccumRef.current) >= 36) {
          const dir = wheelAccumRef.current > 0 ? 1 : -1
          wheelAccumRef.current = 0
          const nextIdx = Math.max(0, Math.min(list.length - 1, activeIdxRef.current + dir))
          if (nextIdx !== activeIdxRef.current) {
            playTapticTick(0.95)
            onSelectRef.current(list[nextIdx].id)
          }
        }
      }
    }

    track.addEventListener('wheel', onWheel, { passive: false })
    return () => track.removeEventListener('wheel', onWheel)
  }, [])

  if (!subjects.length) return null

  const slotPct = 100 / subjects.length
  const activeSubject = subjects[activeIdx] ?? subjects[0]
  const previewSubject = hoveredIdx !== null ? subjects[hoveredIdx] : activeSubject
  const previewIdx = hoveredIdx !== null ? hoveredIdx : activeIdx

  const selectByClientX = (clientX: number) => {
    const track = trackRef.current
    if (!track || !subjects.length) return
    const rect = track.getBoundingClientRect()
    const ratio = Math.min(0.9999, Math.max(0, (clientX - rect.left) / rect.width))
    const idx = Math.floor(ratio * subjects.length)
    const next = subjects[Math.max(0, Math.min(subjects.length - 1, idx))]
    if (next && next.id !== activeSubjectId) {
      playTapticTick(0.95)
      onSelect(next.id)
    }
  }

  return (
    <div className="ios-dock-wrap" aria-label="Thanh cuộn nhanh môn học">
      <div className="ios-dock">
        <motion.button
          type="button"
          whileHover={{ scale: 1.08, y: -1 }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          onClick={() => {
            playTapticTick(0.7)
            onOpenVault(activeSubject.id)
          }}
          title={`Mở kho tài liệu: ${activeSubject.name}`}
          aria-label={`Mở kho tài liệu ${activeSubject.name}`}
          className="w-10 h-10 rounded-full grid place-items-center shrink-0 border transition-shadow hover:shadow-[0_0_18px_rgba(169,200,255,0.32)]"
          style={{
            background: '#213454',
            borderColor: 'rgba(169, 200, 255, 0.38)',
            color: '#a9c8ff',
          }}
        >
          <BookOpen size={16} />
        </motion.button>

        <LayoutGroup id="ios-bottom-dock">
          <div
            ref={trackRef}
            className={`ios-dock-track ${dragging ? 'is-dragging' : ''}`}
            style={{ gridTemplateColumns: `repeat(${subjects.length}, minmax(0, 1fr))` }}
            onPointerLeave={() => {
              if (!dragging) setHoveredIdx(null)
            }}
            onPointerDown={e => {
              if (e.button !== 0 && e.pointerType === 'mouse') return
              pointerDownRef.current = true
              startXRef.current = e.clientX
              movedRef.current = false
              capturedRef.current = false
            }}
            onPointerMove={e => {
              if (!pointerDownRef.current) return
              if (!movedRef.current && Math.abs(e.clientX - startXRef.current) > 6) {
                movedRef.current = true
                setDragging(true)
                if (!capturedRef.current) {
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    capturedRef.current = true
                  } catch {
                    // ignore
                  }
                }
              }
              if (movedRef.current) {
                selectByClientX(e.clientX)
              }
            }}
            onPointerUp={e => {
              if (!pointerDownRef.current) return
              pointerDownRef.current = false
              if (capturedRef.current) {
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId)
                } catch {
                  // ignore
                }
                capturedRef.current = false
              }
              setDragging(false)
            }}
            onPointerCancel={() => {
              pointerDownRef.current = false
              capturedRef.current = false
              setDragging(false)
            }}
            role="slider"
            aria-label="Bấm, kéo hoặc lăn chuột để chuyển môn nhanh"
            aria-valuemin={1}
            aria-valuemax={subjects.length}
            aria-valuenow={activeIdx + 1}
            aria-valuetext={activeSubject.name}
          >
            {/* Floating Preview Tooltip (shows on BOTH hover & drag!) */}
            <AnimatePresence>
              {(dragging || hoveredIdx !== null) && previewSubject && (
                <motion.div
                  key={previewSubject.id}
                  initial={{ opacity: 0, y: 7, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 5, scale: 0.94 }}
                  transition={{ duration: 0.14 }}
                  className="ios-dock-tooltip"
                  style={{
                    left: `clamp(88px, ${previewIdx * slotPct + slotPct / 2}%, calc(100% - 88px))`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                    style={{ background: SUBJECT_TONES[previewSubject.color].solid }}
                  />
                  {previewSubject.name} · {materialCountBySubject[previewSubject.id] ?? 0} bài
                </motion.div>
              )}
            </AnimatePresence>

            {/* Animated Active Frosted Glass Thumb */}
            <motion.div
              className="ios-dock-thumb"
              animate={{
                left: `calc(${activeIdx * slotPct}% + 3px)`,
                width: `calc(${slotPct}% - 6px)`,
                scale: dragging ? 1.04 : 1,
              }}
              transition={
                dragging
                  ? { type: 'spring', stiffness: 760, damping: 42, mass: 0.45 }
                  : spring
              }
            />

            {subjects.map((sub, idx) => {
              const isActive = sub.id === activeSubjectId
              const isHovered = hoveredIdx === idx && !isActive && !dragging
              const tone = SUBJECT_TONES[sub.color]
              return (
                <motion.button
                  key={sub.id}
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  transition={spring}
                  className={`ios-dock-cell ${isActive ? 'is-active' : ''}`}
                  onPointerEnter={e => {
                    if (e.pointerType !== 'touch') setHoveredIdx(idx)
                  }}
                  onClick={() => {
                    if (movedRef.current) return
                    playTapticTick(0.95)
                    if (sub.id !== activeSubjectId) {
                      onSelect(sub.id)
                    } else {
                      onOpenVault(sub.id)
                    }
                  }}
                  title={`${sub.code} — ${sub.name}`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="dock-hover-pill"
                      className="ios-dock-hover-pill"
                      transition={spring}
                      aria-hidden
                    />
                  )}
                  <span
                    className="ios-dock-dot"
                    style={{
                      backgroundColor: tone.solid,
                      boxShadow: isActive ? `0 0 8px ${tone.glow}` : undefined,
                      transform: isActive || isHovered ? 'scale(1.18)' : 'scale(1)',
                    }}
                  />
                  <span className="ios-dock-cell-label truncate">{sub.shortName}</span>
                </motion.button>
              )
            })}
          </div>
        </LayoutGroup>

        <motion.button
          type="button"
          whileHover={{ scale: 1.08, y: -1 }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          onClick={() => {
            playTapticTick(0.75)
            onQuickAddMaterial()
          }}
          title="Thêm nhanh tài liệu / ghi chú"
          aria-label="Thêm nhanh tài liệu"
          className="w-10 h-10 rounded-full grid place-items-center shrink-0 transition-shadow hover:shadow-[0_6px_20px_rgba(116,152,244,0.55)]"
          style={{
            background: 'linear-gradient(135deg, #a9c8ff, #7498f4)',
            color: '#0b1730',
            boxShadow: '0 4px 14px rgba(116, 152, 244, 0.35)',
          }}
        >
          <Plus size={18} strokeWidth={2.5} />
        </motion.button>
      </div>
    </div>
  )
}
