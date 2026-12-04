import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  ListTodo,
  Pin,
  Plus,
  Search,
  Sparkles,
  Timer,
  Upload,
} from 'lucide-react'
import type { AssignmentItem, FlashcardItem, MaterialItem, Semester, StudySession, Subject, ViewKey } from '../types'
import { computeSemesterGPA } from '../utils/gpa'
import { daysUntil, formatDateVi, formatDueBadge } from '../utils/text'
import { IPhoneSubjectWheel } from '../components/IPhoneSubjectWheel'
import { Button, Card, PageHeading, RevealRow, SUBJECT_TONES, SubjectIcon, ease } from '../components/ui'

interface OverviewViewProps {
  semester: Semester
  subjects: Subject[]
  activeSubject: Subject | null
  materials: MaterialItem[]
  assignments: AssignmentItem[]
  flashcards: FlashcardItem[]
  sessions: StudySession[]
  tapticEnabled: boolean
  iosPointerEnabled: boolean
  onToggleTaptic: () => void
  onSelectSubject: (id: string) => void
  onNavigate: (view: ViewKey) => void
  onOpenSearch: () => void
  onOpenAddMaterial: (kind?: 'file' | 'note' | 'link') => void
  onOpenAddSubject: () => void
  onOpenAddAssignment: () => void
  onOpenMaterial: (mat: MaterialItem) => void
  onOpenPinnedMaterials: () => void
  onOpenFlashcards: (subjectId: string) => void
  onOpenPomodoro: () => void
  onDropFiles: (files: FileList, subjectId: string) => void
}

export function OverviewView({
  semester,
  subjects,
  activeSubject,
  materials,
  assignments,
  flashcards,
  sessions,
  tapticEnabled,
  iosPointerEnabled,
  onToggleTaptic,
  onSelectSubject,
  onNavigate,
  onOpenSearch,
  onOpenAddMaterial,
  onOpenAddSubject,
  onOpenAddAssignment,
  onOpenMaterial,
  onOpenPinnedMaterials,
  onOpenFlashcards,
  onOpenPomodoro,
  onDropFiles,
}: OverviewViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dropHover, setDropHover] = useState(false)

  const subjectIds = useMemo(() => new Set(subjects.map(s => s.id)), [subjects])

  const semMaterials = useMemo(
    () => materials.filter(m => subjectIds.has(m.subjectId)),
    [materials, subjectIds],
  )
  const semAssignments = useMemo(
    () => assignments.filter(a => subjectIds.has(a.subjectId)),
    [assignments, subjectIds],
  )

  const matCountBySubject = useMemo(() => {
    const map: Record<string, number> = {}
    for (const m of semMaterials) map[m.subjectId] = (map[m.subjectId] ?? 0) + 1
    return map
  }, [semMaterials])

  const pendingTaskCountBySubject = useMemo(() => {
    const map: Record<string, number> = {}
    for (const a of semAssignments) {
      if (a.status !== 'done') map[a.subjectId] = (map[a.subjectId] ?? 0) + 1
    }
    return map
  }, [semAssignments])

  const pendingAssignments = useMemo(
    () =>
      semAssignments
        .filter(a => a.status !== 'done')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [semAssignments],
  )

  const urgentCount = useMemo(
    () => pendingAssignments.filter(a => (daysUntil(a.dueDate) ?? 99) <= 3).length,
    [pendingAssignments],
  )

  const gpaStats = useMemo(() => computeSemesterGPA(subjects), [subjects])
  const totalFocusMinutes = useMemo(
    () => sessions.filter(s => subjectIds.has(s.subjectId)).reduce((sum, s) => sum + s.minutes, 0),
    [sessions, subjectIds],
  )

  // Active subject computed stats
  const activeMaterials = useMemo(
    () => (activeSubject ? semMaterials.filter(m => m.subjectId === activeSubject.id) : []),
    [semMaterials, activeSubject],
  )
  const activeMastered = activeMaterials.filter(m => m.status === 'mastered').length
  const activeProgress = activeMaterials.length
    ? Math.round((activeMastered / activeMaterials.length) * 100)
    : 0
  const activeFlashcardsCount = activeSubject
    ? flashcards.filter(f => f.subjectId === activeSubject.id).length
    : 0
  const activeTone = activeSubject ? SUBJECT_TONES[activeSubject.color] : SUBJECT_TONES.blue

  // Recent / Pinned / Next Exam shortcuts
  const recentMaterial = useMemo(
    () =>
      [...semMaterials].sort(
        (a, b) => (b.lastOpenedAt ?? b.updatedAt) - (a.lastOpenedAt ?? a.updatedAt),
      )[0],
    [semMaterials],
  )
  const pinnedCount = useMemo(() => semMaterials.filter(m => m.pinned).length, [semMaterials])
  const nearestExam = useMemo(() => {
    const items: { subject: Subject; label: string; date: string; diff: number }[] = []
    for (const sub of subjects) {
      if (sub.midtermDate) {
        const diff = daysUntil(sub.midtermDate)
        if (diff !== null && diff >= 0) items.push({ subject: sub, label: 'Giữa kỳ', date: sub.midtermDate, diff })
      }
      if (sub.finalDate) {
        const diff = daysUntil(sub.finalDate)
        if (diff !== null && diff >= 0) items.push({ subject: sub, label: 'Cuối kỳ', date: sub.finalDate, diff })
      }
    }
    items.sort((a, b) => a.diff - b.diff)
    return items[0] ?? null
  }, [subjects])

  const subjectById = useMemo(
    () => Object.fromEntries(subjects.map(s => [s.id, s])),
    [subjects],
  )

  return (
    <div className="sv-view">
      <PageHeading
        title="Hôm nay bạn học"
        emphasis="môn gì?"
        eyebrow={`GIA HUY / STUDY VAULT · ${semester.name.toUpperCase()} (${semester.academicYear})`}
        description="Lưu trữ tài liệu học tập, slide, ghi chú Markdown, bài tập deadline và ôn flashcard — lăn con trỏ mượt như iPhone qua từng học phần."
        actions={
          <>
            <Button variant="secondary" onClick={onOpenAddSubject}>
              <Plus size={16} /> Môn học mới
            </Button>
            <Button variant="primary" onClick={() => onOpenAddMaterial('file')}>
              <Upload size={16} /> Thêm tài liệu
            </Button>
          </>
        }
      />

      {/* 4-Column Metric Fact Row — Exact giahuydevtrai.online pv-facts */}
      <RevealRow className="pv-facts" aria-label="Tổng quan học kỳ">
        <Card className="pv-fact pv-fact-primary" lift>
          <button type="button" className="pv-fact-link" onClick={() => onNavigate('subjects')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><BookMarked size={15} /></span>
              <span>Học phần</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{String(subjects.length).padStart(2, '0')}</span>
            <span className="pv-fact-note">{gpaStats.totalCredits} tín chỉ · {semester.name}</span>
          </button>
        </Card>

        <Card className="pv-fact" lift>
          <button type="button" className="pv-fact-link" onClick={() => onNavigate('subjects')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><FolderOpen size={15} /></span>
              <span>Tài liệu & Ghi chú</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{String(semMaterials.length).padStart(2, '0')}</span>
            <span className="pv-fact-note">{pinnedCount} ghim quan trọng · IndexedDB lưu thực</span>
          </button>
        </Card>

        <Card className="pv-fact" lift>
          <button type="button" className="pv-fact-link" onClick={() => onNavigate('assignments')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><ListTodo size={15} /></span>
              <span>Deadline chờ nộp</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{String(pendingAssignments.length).padStart(2, '0')}</span>
            <span className="pv-fact-note">
              {urgentCount > 0 ? `${urgentCount} bài gấp trong 3 ngày tới` : 'Đang kiểm soát tốt tiến độ'}
            </span>
          </button>
        </Card>

        <Card className="pv-fact" lift>
          <button type="button" className="pv-fact-link" onClick={() => onNavigate('exams')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><GraduationCap size={15} /></span>
              <span>GPA & Tập trung</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{gpaStats.gpa4 !== null ? gpaStats.gpa4.toFixed(2) : '—'}</span>
            <span className="pv-fact-note">
              Hệ 4.0 · {(totalFocusMinutes / 60).toFixed(1)}h Pomodoro tuần này
            </span>
          </button>
        </Card>
      </RevealRow>

      {/* 1.8fr / 1fr Asymmetric Hero Row — #01 Featured iPhone Subject Wheel + #02 Quick Capture */}
      <RevealRow className="pv-home-row">
        <Card className="pv-featured">
          <div className="pv-feature-body">
            <div className="pv-panel-top">
              <span className="pv-index">#01</span>
              <span className="pv-eyebrow">Môn học đang chọn · Cuộn để chuyển</span>
            </div>

            {activeSubject ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSubject.id}
                  initial={{ opacity: 0, y: 8, filter: 'blur(5px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -6, filter: 'blur(5px)' }}
                  transition={{ duration: 0.22, ease }}
                  className="grid gap-3 w-full"
                >
                  <div className="pv-feature-title">
                    <span
                      className="pv-feature-mark"
                      style={{
                        color: activeTone.solid,
                        borderColor: activeTone.glow,
                        boxShadow: `0 0 24px ${activeTone.soft}`,
                      }}
                    >
                      <SubjectIcon icon={activeSubject.icon} size={23} />
                    </span>
                    <div className="min-w-0">
                      <h2>
                        {activeSubject.shortName}{' '}
                        <em className="float-text float-secondary">{activeSubject.code}</em>
                      </h2>
                    </div>
                  </div>

                  <p>{activeSubject.description}</p>

                  <div className="pv-feature-meta">
                    <span className="pv-pill-dark">{activeSubject.credits} tín chỉ</span>
                    <span className="pv-pill-dark">{activeSubject.lecturer}</span>
                    <span className="pv-pill-dark">{activeSubject.room} · {activeSubject.schedule}</span>
                    {activeSubject.midtermDate && (daysUntil(activeSubject.midtermDate) ?? -1) >= 0 && (
                      <span className="pv-pill-dark" style={{ borderColor: '#fbbf2455', color: '#fde68a' }}>
                        <CalendarClock size={12} /> Thi GK: còn {daysUntil(activeSubject.midtermDate)} ngày
                      </span>
                    )}
                  </div>

                  {/* Reading Progress */}
                  <div className="grid gap-1.5 max-w-[340px]">
                    <div className="flex justify-between text-[11px] font-bold" style={{ color: '#b4c6e4' }}>
                      <span>Đã nắm vững {activeMastered}/{activeMaterials.length} tài liệu</span>
                      <span>{activeProgress}%</span>
                    </div>
                    <div className="sv-progress-track" style={{ background: '#1c2b46' }}>
                      <div className="sv-progress-fill" style={{ width: `${activeProgress}%` }} />
                    </div>
                  </div>

                  <div className="pv-feature-actions">
                    <Button variant="primary" size="sm" onClick={() => onNavigate('subjects')}>
                      Mở kho môn này <ArrowRight size={15} />
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      className="pv-feature-link"
                      onClick={() => onOpenFlashcards(activeSubject.id)}
                    >
                      <Layers size={14} /> Ôn Flashcard ({activeFlashcardsCount})
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      className="pv-feature-link"
                      onClick={() => onOpenAddMaterial('note')}
                    >
                      <FileText size={14} /> + Ghi chú
                    </Button>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <p>Hãy thêm môn học đầu tiên để bắt đầu xây dựng kho tài liệu của bạn.</p>
            )}
          </div>

          {/* RIGHT SIDE OF #01 CARD: THE STAR iPhone 3D CYLINDRICAL SUBJECT WHEEL */}
          <IPhoneSubjectWheel
            subjects={subjects}
            activeSubjectId={activeSubject?.id ?? ''}
            materialCountBySubject={matCountBySubject}
            pendingTaskCountBySubject={pendingTaskCountBySubject}
            onSelect={onSelectSubject}
            onOpenSubject={() => onNavigate('subjects')}
            onAddSubject={onOpenAddSubject}
            compact
            iosPointerEnabled={iosPointerEnabled}
            tapticEnabled={tapticEnabled}
            onToggleTaptic={onToggleTaptic}
          />
        </Card>

        {/* #02 Quick Capture & Smart Command Card */}
        <Card className="pv-command">
          <div className="grid gap-3">
            <div className="pv-panel-top">
              <span className="pv-index">#02</span>
              <span className="pv-eyebrow">Thao tác nhanh</span>
            </div>
            <div className="pv-command-title">
              <Sparkles size={19} />
              <h2>
                study-vault <em>/ quick drop</em>
              </h2>
            </div>

            <Button variant="quiet" className="pv-search-field" onClick={onOpenSearch}>
              <Search size={16} />
              <span>Tìm môn, slide PDF, ghi chú, bài tập…</span>
              <kbd>Ctrl K</kbd>
            </Button>

            {/* Instant Dropzone right inside card #02 */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={e => {
                if (e.target.files?.length && activeSubject) {
                  onDropFiles(e.target.files, activeSubject.id)
                  e.target.value = ''
                }
              }}
            />
            <div
              role="button"
              tabIndex={0}
              className={`pv-quick-drop ${dropHover ? 'is-over' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              onDragOver={e => {
                e.preventDefault()
                setDropHover(true)
              }}
              onDragLeave={() => setDropHover(false)}
              onDrop={e => {
                e.preventDefault()
                setDropHover(false)
                if (e.dataTransfer.files?.length && activeSubject) {
                  onDropFiles(e.dataTransfer.files, activeSubject.id)
                }
              }}
            >
              <span className="pv-mark" style={{ minWidth: 38, height: 38 }}>
                <Upload size={17} />
              </span>
              <div className="min-w-0">
                <strong className="block text-[13px] truncate">
                  Kéo thả PDF / Slide / Ảnh vào đây
                </strong>
                <small className="block text-[11px] text-[var(--muted)] truncate">
                  Lưu thẳng vào: {activeSubject ? activeSubject.shortName : 'Chưa chọn môn'}
                </small>
              </div>
            </div>
          </div>

          <div className="pv-command-bottom">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button variant="secondary" size="sm" onClick={() => onOpenAddMaterial('note')}>
                <FileText size={13} /> Ghi chú
              </Button>
              <Button variant="secondary" size="sm" onClick={onOpenAddAssignment}>
                <ListTodo size={13} /> Bài tập
              </Button>
            </div>
            <Button variant="quiet" size="sm" onClick={onOpenPomodoro}>
              <Timer size={14} /> Pomodoro <ArrowUpRight size={13} />
            </Button>
          </div>
        </Card>
      </RevealRow>

      {/* 3-Column Resource Shortcuts — Exact giahuydevtrai.online pv-resource-row */}
      <RevealRow className="pv-resource-row" aria-label="Truy cập nhanh tài liệu">
        <Card lift>
          <button
            type="button"
            className="pv-resource-link"
            onClick={() => {
              if (recentMaterial) {
                onSelectSubject(recentMaterial.subjectId)
                onOpenMaterial(recentMaterial)
              } else {
                onNavigate('subjects')
              }
            }}
          >
            <span className="pv-mark"><Clock size={17} /></span>
            <span className="pv-resource-copy">
              <strong>Mở gần đây</strong>
              <small className="truncate">
                {recentMaterial ? recentMaterial.title : 'Chưa có tài liệu nào được mở'}
              </small>
            </span>
            <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
          </button>
        </Card>

        <Card lift>
          <button type="button" className="pv-resource-link" onClick={onOpenPinnedMaterials}>
            <span className="pv-mark"><Pin size={17} /></span>
            <span className="pv-resource-copy">
              <strong>Tài liệu đã ghim ({pinnedCount})</strong>
              <small>Cheat sheet, đề thi cũ & công thức trọng tâm</small>
            </span>
            <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
          </button>
        </Card>

        <Card lift>
          <button type="button" className="pv-resource-link" onClick={() => onNavigate('exams')}>
            <span className="pv-mark"><CalendarClock size={17} /></span>
            <span className="pv-resource-copy">
              <strong>
                {nearestExam
                  ? `Thi ${nearestExam.label}: ${nearestExam.subject.shortName}`
                  : 'Lịch thi & Dự đoán GPA'}
              </strong>
              <small>
                {nearestExam
                  ? `Còn ${nearestExam.diff} ngày (${formatDateVi(nearestExam.date)})`
                  : 'Thiết lập ngày thi và tính điểm cần đạt'}
              </small>
            </span>
            <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
          </button>
        </Card>
      </RevealRow>

      {/* Urgent Deadlines Preview Card */}
      <RevealRow>
        <Card className="sv-card-pad">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="pv-index">#03</span>
              <h2 className="text-[1.22rem]!">
                Deadline <em>kỳ này</em>
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onOpenAddAssignment}>
                <Plus size={14} /> Thêm bài tập
              </Button>
              <Button variant="quiet" size="sm" onClick={() => onNavigate('assignments')}>
                Xem tất cả <ArrowRight size={14} />
              </Button>
            </div>
          </div>

          {pendingAssignments.length === 0 ? (
            <div className="flex items-center gap-2.5 py-4 text-[var(--muted)] text-sm">
              <CheckCircle2 size={18} style={{ color: 'var(--tone-emerald)' }} />
              <span>Tuyệt vời! Bạn đã hoàn thành hết tất cả bài tập trong học kỳ này.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {pendingAssignments.slice(0, 3).map(task => {
                const sub = subjectById[task.subjectId]
                const tone = sub ? SUBJECT_TONES[sub.color] : SUBJECT_TONES.blue
                const due = formatDueBadge(task.dueDate)
                const doneSub = task.subtasks.filter(s => s.done).length
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      if (sub) onSelectSubject(sub.id)
                      onNavigate('assignments')
                    }}
                    className="sv-material-card text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--muted)]">
                        <span className="w-2 h-2 rounded-full" style={{ background: tone.solid }} />
                        {sub?.shortName ?? 'Môn học'} · {task.type}
                      </span>
                      <span className={`sv-badge sv-badge-${due.tone}`}>{due.label}</span>
                    </div>
                    <strong className="text-[13.5px] leading-snug">{task.title}</strong>
                    <div className="flex items-center justify-between text-[11.5px] text-[var(--muted)]">
                      <span>
                        {task.subtasks.length
                          ? `Tiến độ: ${doneSub}/${task.subtasks.length} bước`
                          : task.dueTime
                            ? `Hạn ${task.dueTime}`
                            : 'Chưa chia bước nhỏ'}
                      </span>
                      {task.weightPct ? <span className="font-mono font-bold">{task.weightPct}%</span> : null}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </Card>
      </RevealRow>
    </div>
  )
}
