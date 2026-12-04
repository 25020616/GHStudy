import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Filter,
  ListTodo,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import type { AssignmentItem, AssignmentStatus, Subject } from '../types'
import { playTapticTick } from '../utils/taptic'
import { daysUntil, formatDateVi, formatDueBadge } from '../utils/text'
import { Button, Card, PageHeading, RevealRow, SUBJECT_TONES, SegmentedPills } from '../components/ui'

interface AssignmentsViewProps {
  subjects: Subject[]
  activeSubjectId: string
  assignments: AssignmentItem[]
  onSelectSubject: (id: string) => void
  onOpenAdd: () => void
  onQuickAdd: (title: string, subjectId: string, dueDate: string) => void
  onEdit: (item: AssignmentItem) => void
  onUpdate: (id: string, patch: Partial<AssignmentItem>) => void
  onDelete: (item: AssignmentItem) => void
}

const STATUS_TABS: { value: 'all' | AssignmentStatus | 'urgent'; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'urgent', label: 'Gấp (≤3 ngày)' },
  { value: 'todo', label: 'Chưa làm' },
  { value: 'doing', label: 'Đang làm' },
  { value: 'done', label: 'Đã nộp' },
]

export function AssignmentsView({
  subjects,
  activeSubjectId,
  assignments,
  onSelectSubject,
  onOpenAdd,
  onQuickAdd,
  onEdit,
  onUpdate,
  onDelete,
}: AssignmentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | AssignmentStatus | 'urgent'>('all')
  const [subjectFilter, setSubjectFilter] = useState<'all' | string>('all')
  const [quickTitle, setQuickTitle] = useState('')
  const [quickSubjectId, setQuickSubjectId] = useState(activeSubjectId || subjects[0]?.id || '')
  const [quickDueDate, setQuickDueDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 3)
    return d.toISOString().slice(0, 10)
  })

  // Keep quick-add subject synced with Bottom Dock / activeSubjectId & semester switches
  useEffect(() => {
    if (activeSubjectId && subjects.some(s => s.id === activeSubjectId)) {
      setQuickSubjectId(activeSubjectId)
    } else if (subjects[0]) {
      setQuickSubjectId(subjects[0].id)
    }
  }, [activeSubjectId, subjects])

  const subjectIds = useMemo(() => new Set(subjects.map(s => s.id)), [subjects])
  const subjectById = useMemo(() => Object.fromEntries(subjects.map(s => [s.id, s])), [subjects])
  const activeSubject = subjectById[activeSubjectId]

  const semAssignments = useMemo(
    () => assignments.filter(a => subjectIds.has(a.subjectId)),
    [assignments, subjectIds],
  )

  const stats = useMemo(() => {
    let todo = 0
    let doing = 0
    let done = 0
    let urgent = 0
    for (const a of semAssignments) {
      if (a.status === 'todo') todo++
      else if (a.status === 'doing') doing++
      else done++
      if (a.status !== 'done' && (daysUntil(a.dueDate) ?? 99) <= 3) urgent++
    }
    return { todo, doing, done, urgent }
  }, [semAssignments])

  const filtered = useMemo(() => {
    return semAssignments
      .filter(a => {
        if (subjectFilter !== 'all' && a.subjectId !== subjectFilter) return false
        if (statusFilter === 'urgent') return a.status !== 'done' && (daysUntil(a.dueDate) ?? 99) <= 3
        if (statusFilter !== 'all' && a.status !== statusFilter) return false
        return true
      })
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1
        if (a.status !== 'done' && b.status === 'done') return -1
        return a.dueDate.localeCompare(b.dueDate)
      })
  }, [semAssignments, subjectFilter, statusFilter])

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickTitle.trim() || !quickSubjectId) return
    onQuickAdd(quickTitle.trim(), quickSubjectId, quickDueDate)
    setQuickTitle('')
  }

  const toggleSubtask = (item: AssignmentItem, subtaskId: string) => {
    playTapticTick(0.65)
    const nextSubs = item.subtasks.map(st =>
      st.id === subtaskId ? { ...st, done: !st.done } : st,
    )
    const allDone = nextSubs.length > 0 && nextSubs.every(st => st.done)
    onUpdate(item.id, {
      subtasks: nextSubs,
      status: allDone ? 'done' : item.status === 'todo' ? 'doing' : item.status,
    })
  }

  const cycleStatus = (item: AssignmentItem) => {
    const next: AssignmentStatus =
      item.status === 'todo' ? 'doing' : item.status === 'doing' ? 'done' : 'todo'
    onUpdate(item.id, { status: next })
  }

  const pickFilterFromCard = (next: 'urgent' | AssignmentStatus) => {
    playTapticTick(0.7)
    setStatusFilter(prev => (prev === next ? 'all' : next))
  }

  return (
    <div className="sv-view">
      <PageHeading
        title="Bài tập &"
        emphasis="deadline."
        eyebrow="THEO DÕI TIẾN ĐỘ NỘP BÀI"
        description="Quản lý BTVN, bài Lab, báo cáo và đồ án nhóm theo từng học phần kèm checklist bước nhỏ và cảnh báo hạn chót."
        actions={
          <Button variant="primary" onClick={onOpenAdd}>
            <Plus size={16} /> Tạo bài tập mới
          </Button>
        }
      />

      {/* 4-Column Interactive Metric Facts (Click to filter!) */}
      <RevealRow className="pv-facts">
        <Card className="pv-fact pv-fact-primary" lift>
          <button type="button" className="pv-fact-link" onClick={() => pickFilterFromCard('urgent')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><AlertTriangle size={15} /></span>
              <span>Sắp hết hạn</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{String(stats.urgent).padStart(2, '0')}</span>
            <span className="pv-fact-note">Còn ≤ 3 ngày · Bấm để lọc</span>
          </button>
        </Card>
        <Card className="pv-fact" lift>
          <button type="button" className="pv-fact-link" onClick={() => pickFilterFromCard('todo')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><Circle size={15} /></span>
              <span>Chưa bắt đầu</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{String(stats.todo).padStart(2, '0')}</span>
            <span className="pv-fact-note">Bài tập đang chờ làm</span>
          </button>
        </Card>
        <Card className="pv-fact" lift>
          <button type="button" className="pv-fact-link" onClick={() => pickFilterFromCard('doing')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><Clock size={15} /></span>
              <span>Đang thực hiện</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{String(stats.doing).padStart(2, '0')}</span>
            <span className="pv-fact-note">Đang làm dở / chờ nộp</span>
          </button>
        </Card>
        <Card className="pv-fact" lift>
          <button type="button" className="pv-fact-link" onClick={() => pickFilterFromCard('done')}>
            <span className="pv-fact-heading">
              <span className="pv-mark"><CheckCircle2 size={15} /></span>
              <span>Đã hoàn thành</span>
              <span className="pv-corner" aria-hidden><ArrowUpRight size={15} /></span>
            </span>
            <span className="pv-fact-value">{String(stats.done).padStart(2, '0')}</span>
            <span className="pv-fact-note">Tổng cộng {semAssignments.length} đầu việc</span>
          </button>
        </Card>
      </RevealRow>

      {/* Quick Inline Add Bar + Filters */}
      <Card className="sv-card-pad">
        <form onSubmit={handleQuickSubmit} className="grid grid-cols-1 md:grid-cols-[1fr_200px_165px_auto] gap-2.5">
          <input
            type="text"
            className="input"
            placeholder="Thêm nhanh bài tập / deadline (VD: Nộp Lab 08 CTDL) rồi bấm Enter…"
            value={quickTitle}
            onChange={e => setQuickTitle(e.target.value)}
          />
          <select
            className="select"
            value={quickSubjectId}
            onChange={e => setQuickSubjectId(e.target.value)}
            aria-label="Chọn môn học"
          >
            {subjects.map(s => (
              <option key={s.id} value={s.id}>
                {s.shortName} ({s.code})
              </option>
            ))}
          </select>
          <input
            type="date"
            className="input"
            value={quickDueDate}
            onChange={e => setQuickDueDate(e.target.value)}
            aria-label="Hạn nộp"
          />
          <Button type="submit" variant="primary" disabled={!quickTitle.trim()}>
            <Plus size={15} /> Thêm nhanh
          </Button>
        </form>

        <div className="sv-cat-bar pt-3 border-t border-[var(--line)]">
          <SegmentedPills<'all' | AssignmentStatus | 'urgent'>
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_TABS.map(tab => ({
              value: tab.value,
              label: tab.label,
              badge:
                tab.value === 'all'
                  ? semAssignments.length
                  : tab.value === 'urgent'
                    ? stats.urgent
                    : stats[tab.value],
            }))}
          />

          <div className="flex items-center gap-2 flex-wrap">
            {activeSubject && (
              <Button
                variant={subjectFilter === activeSubject.id ? 'primary' : 'secondary'}
                size="sm"
                onClick={() =>
                  setSubjectFilter(prev => (prev === activeSubject.id ? 'all' : activeSubject.id))
                }
              >
                <Filter size={12} /> Chỉ môn {activeSubject.shortName}
              </Button>
            )}
            <select
              className="select w-auto! min-w-[180px] min-h-[34px]! text-[12.5px]!"
              value={subjectFilter}
              onChange={e => {
                setSubjectFilter(e.target.value)
                if (e.target.value !== 'all') onSelectSubject(e.target.value)
              }}
              aria-label="Lọc theo môn học"
            >
              <option value="all">Tất cả môn học ({subjects.length})</option>
              {subjects.map(s => (
                <option key={s.id} value={s.id}>
                  {s.shortName} — {s.code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Assignment Cards */}
      {filtered.length === 0 ? (
        <Card className="sv-card-pad text-center py-12 justify-items-center">
          <ListTodo size={30} className="mx-auto text-[var(--muted)] opacity-60" />
          <p className="muted text-sm">Không có bài tập nào khớp bộ lọc hiện tại.</p>
          {(statusFilter !== 'all' || subjectFilter !== 'all') && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setStatusFilter('all')
                setSubjectFilter('all')
              }}
            >
              <RotateCcw size={13} /> Hiện tất cả bài tập
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filtered.map(item => {
            const sub = subjectById[item.subjectId]
            const tone = sub ? SUBJECT_TONES[sub.color] : SUBJECT_TONES.blue
            const due = formatDueBadge(item.dueDate)
            const isDockActive = item.subjectId === activeSubjectId
            const doneSub = item.subtasks.filter(st => st.done).length
            const subPct = item.subtasks.length
              ? Math.round((doneSub / item.subtasks.length) * 100)
              : item.status === 'done'
                ? 100
                : 0

            return (
              <Card
                key={item.id}
                className="sv-card-pad"
                style={{
                  opacity: item.status === 'done' ? 0.78 : 1,
                  borderColor: isDockActive ? 'rgba(169, 200, 255, 0.42)' : undefined,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        if (sub) {
                          playTapticTick(0.6)
                          onSelectSubject(sub.id)
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border-0 transition-transform hover:scale-105 active:scale-95"
                      style={{ background: tone.soft, color: tone.solid }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: tone.solid }} />
                      {sub?.shortName ?? 'Môn học'}
                    </button>
                    <span className="sv-badge">{item.type}</span>
                    {item.weightPct ? <span className="sv-badge sv-badge-blue">Trọng số {item.weightPct}%</span> : null}
                  </div>
                  <div className="flex items-center gap-1">
                    {item.status !== 'done' ? (
                      <span className={`sv-badge sv-badge-${due.tone}`}>{due.label}</span>
                    ) : (
                      <span className="sv-badge sv-badge-emerald">
                        <Check size={11} /> Đã nộp
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playTapticTick(0.6)
                        onEdit(item)
                      }}
                      className="icon-action-btn w-7 h-7"
                      aria-label="Sửa bài tập"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playTapticTick(0.6)
                        onDelete(item)
                      }}
                      className="icon-action-btn is-danger w-7 h-7"
                      aria-label="Xóa bài tập"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className={`text-[15.5px] font-extrabold tracking-tight ${item.status === 'done' ? 'line-through opacity-75' : ''}`}>
                    {item.title}
                  </h3>
                  {item.notes && <p className="muted text-[12.5px] mt-1 leading-relaxed">{item.notes}</p>}
                </div>

                {item.subtasks.length > 0 && (
                  <div className="grid gap-1.5 pt-1">
                    <div className="flex justify-between text-[11px] font-bold muted">
                      <span>Checklist bước làm ({doneSub}/{item.subtasks.length})</span>
                      <span>{subPct}%</span>
                    </div>
                    <div className="sv-progress-track">
                      <div className="sv-progress-fill" style={{ width: `${subPct}%` }} />
                    </div>
                    <div className="grid gap-1 mt-1">
                      {item.subtasks.map(st => (
                        <label
                          key={st.id}
                          className="flex items-center gap-2 text-[12.5px] py-1 px-2 rounded-lg hover:bg-[var(--subtle)] cursor-pointer select-none transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={st.done}
                            onChange={() => toggleSubtask(item, st.id)}
                            className="accent-[#7498f4] w-3.5 h-3.5"
                          />
                          <span className={st.done ? 'line-through text-[var(--muted)]' : ''}>{st.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--line)]">
                  <span className="inline-flex items-center gap-1.5 text-[12px] muted">
                    <CalendarDays size={13} />
                    {formatDateVi(item.dueDate)} {item.dueTime ? `· ${item.dueTime}` : ''}
                  </span>
                  <Button
                    variant={item.status === 'done' ? 'secondary' : 'primary'}
                    size="sm"
                    onClick={() => cycleStatus(item)}
                  >
                    {item.status === 'todo'
                      ? 'Bắt đầu làm'
                      : item.status === 'doing'
                        ? 'Đánh dấu đã nộp'
                        : 'Mở lại'}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
