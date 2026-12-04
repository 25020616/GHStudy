import { useMemo, useState } from 'react'
import {
  Award,
  BookOpen,
  CalendarClock,
  Clock,
  GraduationCap,
  Layers,
  Pencil,
  Target,
  Timer,
} from 'lucide-react'
import type { FlashcardItem, StudySession, Subject, ViewKey } from '../types'
import { computeSemesterGPA, computeSubjectScore, neededFinalScore } from '../utils/gpa'
import { playTapticTick } from '../utils/taptic'
import { daysUntil, formatDateVi } from '../utils/text'
import { Button, Card, PageHeading, RevealRow, SUBJECT_TONES, SegmentedPills, SubjectIcon } from '../components/ui'

interface ExamGpaViewProps {
  subjects: Subject[]
  activeSubjectId: string
  flashcards: FlashcardItem[]
  sessions: StudySession[]
  onUpdateSubject: (id: string, patch: Partial<Subject>) => void
  onEditSubject: (sub: Subject) => void
  onSelectSubject: (id: string) => void
  onNavigate: (view: ViewKey) => void
  onOpenFlashcards: (subjectId: string) => void
  onOpenPomodoro: () => void
}

export function ExamGpaView({
  subjects,
  activeSubjectId,
  flashcards,
  sessions,
  onUpdateSubject,
  onEditSubject,
  onSelectSubject,
  onNavigate,
  onOpenFlashcards,
  onOpenPomodoro,
}: ExamGpaViewProps) {
  const [targetThreshold, setTargetThreshold] = useState<number>(8.5)

  const gpa = useMemo(() => computeSemesterGPA(subjects), [subjects])

  const upcomingExams = useMemo(() => {
    const list: { subject: Subject; kind: 'Giữa kỳ' | 'Cuối kỳ'; date: string; diff: number }[] = []
    for (const s of subjects) {
      if (s.midtermDate) {
        const diff = daysUntil(s.midtermDate)
        if (diff !== null) list.push({ subject: s, kind: 'Giữa kỳ', date: s.midtermDate, diff })
      }
      if (s.finalDate) {
        const diff = daysUntil(s.finalDate)
        if (diff !== null) list.push({ subject: s, kind: 'Cuối kỳ', date: s.finalDate, diff })
      }
    }
    return list.filter(item => item.diff >= -1).sort((a, b) => a.diff - b.diff)
  }, [subjects])

  const minutesBySubject = useMemo(() => {
    const map: Record<string, number> = {}
    for (const ses of sessions) {
      map[ses.subjectId] = (map[ses.subjectId] ?? 0) + ses.minutes
    }
    return map
  }, [sessions])

  const maxSubjectMinutes = useMemo(
    () => Math.max(30, ...subjects.map(s => minutesBySubject[s.id] ?? 0)),
    [subjects, minutesBySubject],
  )

  const totalMinutes = useMemo(
    () => subjects.reduce((sum, s) => sum + (minutesBySubject[s.id] ?? 0), 0),
    [subjects, minutesBySubject],
  )

  const parseScoreInput = (raw: string): number | null => {
    if (raw.trim() === '') return null
    const n = Number(raw)
    if (Number.isNaN(n)) return null
    return Math.min(10, Math.max(0, Math.round(n * 10) / 10))
  }

  return (
    <div className="sv-view">
      <PageHeading
        title="Lịch thi &"
        emphasis="tính GPA."
        eyebrow="ĐẾM NGƯỢC KỲ THI · QUY ĐỔI HỆ 4.0 · MỤC TIÊU CUỐI KỲ"
        description="Nhập điểm thành phần để tự động tính GPA hệ 4.0 & 10.0 chuẩn đại học, đồng thời xem chính xác bạn cần bao nhiêu điểm cuối kỳ để đạt A / B+."
        actions={
          <Button variant="primary" onClick={onOpenPomodoro}>
            <Timer size={16} /> Bật phiên tập trung Pomodoro
          </Button>
        }
      />

      {/* 4-Column GPA & Focus Summary */}
      <RevealRow className="pv-facts">
        <Card className="pv-fact pv-fact-primary">
          <div className="pv-fact-link">
            <span className="pv-fact-heading">
              <span className="pv-mark"><GraduationCap size={15} /></span>
              <span>GPA Hệ 4.0</span>
            </span>
            <span className="pv-fact-value">{gpa.gpa4 !== null ? gpa.gpa4.toFixed(2) : '—'}</span>
            <span className="pv-fact-note">
              Tính trên {gpa.gradedCredits}/{gpa.totalCredits} tín chỉ đã đủ điểm
            </span>
          </div>
        </Card>
        <Card className="pv-fact">
          <div className="pv-fact-link">
            <span className="pv-fact-heading">
              <span className="pv-mark"><Award size={15} /></span>
              <span>Trung bình hệ 10</span>
            </span>
            <span className="pv-fact-value">{gpa.gpa10 !== null ? gpa.gpa10.toFixed(2) : '—'}</span>
            <span className="pv-fact-note">Tự động cập nhật khi bạn sửa điểm bên dưới</span>
          </div>
        </Card>
        <Card className="pv-fact">
          <div className="pv-fact-link">
            <span className="pv-fact-heading">
              <span className="pv-mark"><CalendarClock size={15} /></span>
              <span>Kỳ thi sắp tới</span>
            </span>
            <span className="pv-fact-value">
              {upcomingExams[0] ? `${upcomingExams[0].diff} ngày` : '—'}
            </span>
            <span className="pv-fact-note">
              {upcomingExams[0]
                ? `${upcomingExams[0].kind} · ${upcomingExams[0].subject.shortName}`
                : 'Chưa thiết lập ngày thi'}
            </span>
          </div>
        </Card>
        <Card className="pv-fact">
          <button type="button" className="pv-fact-link" onClick={onOpenPomodoro}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><Clock size={15} /></span>
              <span>Tổng giờ ôn tập</span>
            </span>
            <span className="pv-fact-value">{(totalMinutes / 60).toFixed(1)}h</span>
            <span className="pv-fact-note">{totalMinutes} phút · Bấm mở Pomodoro</span>
          </button>
        </Card>
      </RevealRow>

      {/* Main 1.8fr / 1fr Split */}
      <RevealRow className="pv-split-grid" style={{ alignItems: 'start' }}>
        {/* LEFT (1.8fr): Interactive GPA & Target Final Score Table */}
        <Card className="sv-card-pad">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="pv-panel-top mb-1">
                <span className="pv-index">#01</span>
                <span className="pv-eyebrow">Bảng điểm & Giả lập điểm cuối kỳ</span>
              </div>
              <h2>
                Tính điểm <em>GPA 4.0</em>
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold muted flex items-center gap-1">
                <Target size={12} /> Mục tiêu:
              </span>
              <SegmentedPills<number>
                size="sm"
                value={targetThreshold}
                onChange={setTargetThreshold}
                options={[
                  { value: 8.5, label: 'A (8.5)' },
                  { value: 8.0, label: 'B+ (8.0)' },
                  { value: 7.0, label: 'B (7.0)' },
                ]}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                  <th className="py-2.5 pr-3">Môn học</th>
                  <th className="py-2.5 px-2 text-center">TC</th>
                  <th className="py-2.5 px-2 text-center">CC</th>
                  <th className="py-2.5 px-2 text-center">Giữa kỳ</th>
                  <th className="py-2.5 px-2 text-center">Cuối kỳ</th>
                  <th className="py-2.5 pl-3 text-right">Tổng / Cần thi CK</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map(sub => {
                  const tone = SUBJECT_TONES[sub.color]
                  const calc = computeSubjectScore(sub)
                  const needed = neededFinalScore(sub, targetThreshold)
                  const isActiveRow = sub.id === activeSubjectId

                  return (
                    <tr
                      key={sub.id}
                      className={`border-b border-[var(--line)] last:border-0 transition-colors ${
                        isActiveRow ? 'sv-gpa-row-active' : ''
                      }`}
                    >
                      <td className="py-3 pr-3 pl-2 rounded-l-xl">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              playTapticTick(0.6)
                              onSelectSubject(sub.id)
                              onNavigate('subjects')
                            }}
                            title="Mở kho tài liệu môn này"
                            className="w-8 h-8 rounded-lg grid place-items-center shrink-0 border-0 transition-transform hover:scale-108 active:scale-92"
                            style={{ background: tone.soft, color: tone.solid }}
                          >
                            <SubjectIcon icon={sub.icon} size={15} />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                playTapticTick(0.6)
                                onSelectSubject(sub.id)
                              }}
                              className="block text-[13px] font-bold truncate border-0 bg-transparent p-0 text-left text-inherit hover:text-[var(--accent-ink)]"
                            >
                              {sub.shortName}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playTapticTick(0.6)
                                onEditSubject(sub)
                              }}
                              title="Bấm để sửa trọng số điểm & ngày thi"
                              className="inline-flex items-center gap-1 text-[11px] muted border-0 bg-transparent p-0 hover:text-[var(--ink)]"
                            >
                              {sub.code} · {sub.weights.attendance}/{sub.weights.midterm}/{sub.weights.final}%
                              <Pencil size={10} />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center font-mono font-bold text-xs">{sub.credits}</td>
                      <td className="py-3 px-1.5 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          placeholder="—"
                          value={sub.scores.attendance ?? ''}
                          onChange={e =>
                            onUpdateSubject(sub.id, {
                              scores: { ...sub.scores, attendance: parseScoreInput(e.target.value) },
                            })
                          }
                          className="input w-[64px]! min-h-[34px]! text-center font-mono text-xs! px-1.5!"
                        />
                      </td>
                      <td className="py-3 px-1.5 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          placeholder="—"
                          value={sub.scores.midterm ?? ''}
                          onChange={e =>
                            onUpdateSubject(sub.id, {
                              scores: { ...sub.scores, midterm: parseScoreInput(e.target.value) },
                            })
                          }
                          className="input w-[64px]! min-h-[34px]! text-center font-mono text-xs! px-1.5!"
                        />
                      </td>
                      <td className="py-3 px-1.5 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          placeholder="—"
                          value={sub.scores.final ?? ''}
                          onChange={e =>
                            onUpdateSubject(sub.id, {
                              scores: { ...sub.scores, final: parseScoreInput(e.target.value) },
                            })
                          }
                          className="input w-[64px]! min-h-[34px]! text-center font-mono text-xs! px-1.5!"
                        />
                      </td>
                      <td className="py-3 pl-3 pr-2 text-right rounded-r-xl">
                        {calc.conversion ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="font-mono font-extrabold text-sm">{calc.total10?.toFixed(2)}</span>
                            <span className={`sv-badge sv-badge-${calc.conversion.tone}`}>
                              {calc.conversion.letter} · {calc.conversion.gpa4.toFixed(1)}
                            </span>
                          </div>
                        ) : needed !== null ? (
                          <span
                            className={`sv-badge ${
                              needed > 10
                                ? 'sv-badge-rose'
                                : needed <= 7.5
                                  ? 'sv-badge-emerald'
                                  : 'sv-badge-amber'
                            }`}
                          >
                            {needed > 10
                              ? `Vượt 10 (${needed.toFixed(1)})`
                              : needed <= 0
                                ? 'Chắc chắn đạt!'
                                : `Cần CK ≥ ${needed.toFixed(1)}`}
                          </span>
                        ) : (
                          <span className="muted text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* RIGHT (1fr): Exam Countdown + Weekly Focus Breakdown */}
        <div className="grid gap-4">
          <Card className="sv-card-pad">
            <div className="pv-panel-top">
              <span className="pv-index">#02</span>
              <span className="pv-eyebrow">Đếm ngược ngày thi</span>
            </div>
            <h2>
              Lịch thi <em>kỳ này</em>
            </h2>

            {upcomingExams.length === 0 ? (
              <p className="muted text-sm">Chưa có ngày thi nào. Bấm vào mã môn bên trái để thêm ngày thi giữa kỳ / cuối kỳ.</p>
            ) : (
              <div className="grid gap-2.5">
                {upcomingExams.slice(0, 5).map(exam => {
                  const tone = SUBJECT_TONES[exam.subject.color]
                  const fcCount = flashcards.filter(f => f.subjectId === exam.subject.id).length
                  return (
                    <div
                      key={`${exam.subject.id}-${exam.kind}`}
                      className="p-3 rounded-xl border border-[var(--line)] bg-[var(--subtle)]/55 flex items-center justify-between gap-2.5 transition-colors hover:border-[var(--line-strong)]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ background: tone.solid }} />
                          <strong className="text-[13px] truncate">{exam.subject.shortName}</strong>
                          <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface)] muted">
                            {exam.kind}
                          </span>
                        </div>
                        <small className="text-[11.5px] muted block mt-0.5">
                          {formatDateVi(exam.date)} · Phòng {exam.subject.room}
                        </small>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`sv-badge ${
                            exam.diff <= 7 ? 'sv-badge-rose' : exam.diff <= 14 ? 'sv-badge-amber' : 'sv-badge-blue'
                          }`}
                        >
                          {exam.diff <= 0 ? 'Hôm nay' : `Còn ${exam.diff} ngày`}
                        </span>
                        <button
                          type="button"
                          title={`Ôn Flashcards (${fcCount})`}
                          onClick={() => {
                            playTapticTick(0.65)
                            onOpenFlashcards(exam.subject.id)
                          }}
                          className="icon-action-btn w-7 h-7 bg-[var(--surface)]! border-[var(--line)]!"
                        >
                          <Layers size={13} />
                        </button>
                        <button
                          type="button"
                          title="Mở kho tài liệu môn này"
                          onClick={() => {
                            playTapticTick(0.65)
                            onSelectSubject(exam.subject.id)
                            onNavigate('subjects')
                          }}
                          className="icon-action-btn w-7 h-7 bg-[var(--surface)]! border-[var(--line)]!"
                        >
                          <BookOpen size={13} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          <Card className="sv-card-pad">
            <div className="pv-panel-top">
              <span className="pv-index">#03</span>
              <span className="pv-eyebrow">Phân bổ thời gian học</span>
            </div>
            <div className="grid gap-3">
              {subjects.map(sub => {
                const mins = minutesBySubject[sub.id] ?? 0
                const pct = Math.round((mins / maxSubjectMinutes) * 100)
                const tone = SUBJECT_TONES[sub.color]
                return (
                  <div key={sub.id} className="grid gap-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold">{sub.shortName}</span>
                      <span className="font-mono muted">{mins} phút</span>
                    </div>
                    <div className="sv-progress-track">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(4, pct)}%`, background: tone.solid }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      </RevealRow>
    </div>
  )
}
