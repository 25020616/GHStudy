import { motion } from 'motion/react'
import { CloudRain, Pause, Play, RotateCcw, SkipForward, VolumeX, Waves } from 'lucide-react'
import type { Subject } from '../types'
import { playTapticTick, type AmbienceMode } from '../utils/taptic'
import { Button, Modal, SegmentedPills, spring } from './ui'

export interface PomodoroState {
  running: boolean
  mode: 'focus' | 'break'
  presetMinutes: number
  secondsLeft: number
  subjectId: string
  ambience: AmbienceMode
}

interface PomodoroDrawerProps {
  state: PomodoroState
  subjects: Subject[]
  onClose: () => void
  onToggleRun: () => void
  onReset: () => void
  onSkipPhase: () => void
  onChangePreset: (focusMin: number) => void
  onChangeSubject: (subjectId: string) => void
  onChangeAmbience: (mode: AmbienceMode) => void
}

const PRESETS = [
  { value: 25, label: '25 / 5 phút' },
  { value: 50, label: '50 / 10 phút' },
  { value: 15, label: '15 / 3 phút' },
]

export function PomodoroDrawer({
  state,
  subjects,
  onClose,
  onToggleRun,
  onReset,
  onSkipPhase,
  onChangePreset,
  onChangeSubject,
  onChangeAmbience,
}: PomodoroDrawerProps) {
  const mm = String(Math.floor(state.secondsLeft / 60)).padStart(2, '0')
  const ss = String(state.secondsLeft % 60).padStart(2, '0')
  const totalSec =
    state.mode === 'focus'
      ? state.presetMinutes * 60
      : Math.max(3, Math.round(state.presetMinutes / 5)) * 60
  const pct = Math.min(
    100,
    Math.max(0, Math.round(((totalSec - state.secondsLeft) / Math.max(1, totalSec)) * 100)),
  )

  return (
    <Modal title="Đồng hồ tập trung Pomodoro" onClose={onClose}>
      <div className="grid gap-4">
        {/* Preset Selector with tactile spring sliding pill */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <SegmentedPills
            value={state.presetMinutes}
            options={PRESETS}
            onChange={onChangePreset}
          />

          <motion.span
            key={state.mode}
            initial={{ scale: 0.9, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={spring}
            className={`sv-badge ${state.mode === 'focus' ? 'sv-badge-blue' : 'sv-badge-emerald'}`}
          >
            {state.running && (
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ background: state.mode === 'focus' ? 'var(--accent)' : 'var(--tone-emerald)' }}
              />
            )}
            {state.mode === 'focus' ? 'Phiên học sâu' : 'Nghỉ giải lao'}
          </motion.span>
        </div>

        {/* Big Clock Display */}
        <div
          className="rounded-2xl p-7 text-center grid gap-3 border transition-all duration-300"
          style={{
            borderColor: state.running ? 'rgba(169, 200, 255, 0.45)' : 'var(--line)',
            boxShadow: state.running ? '0 0 32px rgba(116, 152, 244, 0.16)' : undefined,
            background:
              state.mode === 'break'
                ? 'radial-gradient(ellipse at 50% 0%, rgba(74, 222, 128, 0.16), transparent 68%), var(--surface-raised)'
                : 'radial-gradient(ellipse at 50% 0%, #3a5fa838, transparent 68%), var(--surface-raised)',
          }}
        >
          <motion.div
            key={`${state.mode}-${state.presetMinutes}`}
            initial={{ scale: 0.93, opacity: 0.6, y: 4 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={spring}
            className="font-mono text-[clamp(3.2rem,9vw,4.6rem)] font-extrabold tracking-tight leading-none"
          >
            {mm}:{ss}
          </motion.div>
          <div className="sv-progress-track max-w-[320px] mx-auto">
            <div className="sv-progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex justify-center gap-2 flex-wrap pt-2">
            <Button variant="primary" onClick={onToggleRun}>
              {state.running ? <Pause size={16} /> : <Play size={16} />}
              {state.running ? 'Tạm dừng' : 'Bắt đầu học'}
            </Button>
            <Button variant="secondary" onClick={onReset}>
              <RotateCcw size={15} /> Đặt lại
            </Button>
            <Button variant="quiet" onClick={onSkipPhase} title="Chuyển nhanh giữa phiên học và giờ nghỉ">
              <SkipForward size={15} /> {state.mode === 'focus' ? 'Nghỉ ngay' : 'Vào học'}
            </Button>
          </div>
        </div>

        {/* Bind to Subject */}
        <div className="field">
          <label>Ghi nhận thời gian học vào môn</label>
          <select
            className="select"
            value={state.subjectId}
            onChange={e => onChangeSubject(e.target.value)}
          >
            {subjects.map(s => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Focus Ambience Sound with animated active indicator & sound wave */}
        <div className="field">
          <label>Âm nền tập trung (tạo trực tiếp bằng Web Audio, chạy offline 100%)</label>
          <SegmentedPills<AmbienceMode>
            fullWidth
            value={state.ambience}
            onChange={mode => {
              playTapticTick(0.75)
              onChangeAmbience(mode)
            }}
            options={[
              {
                value: 'off',
                label: (
                  <>
                    <VolumeX size={14} /> Tắt tiếng
                  </>
                ),
              },
              {
                value: 'brown',
                label: (
                  <>
                    {state.ambience === 'brown' ? (
                      <span className="eq-bars" aria-hidden><span /><span /><span /></span>
                    ) : (
                      <Waves size={14} />
                    )}
                    Tiếng ồn nâu
                  </>
                ),
              },
              {
                value: 'rain',
                label: (
                  <>
                    {state.ambience === 'rain' ? (
                      <span className="eq-bars" aria-hidden><span /><span /><span /></span>
                    ) : (
                      <CloudRain size={14} />
                    )}
                    Mưa nhẹ
                  </>
                ),
              },
            ]}
          />
        </div>
      </div>
    </Modal>
  )
}
