import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileCode2,
  FileText,
  FolderOpen,
  LayoutGrid,
  Layers,
  Link2,
  List,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import type {
  AssignmentItem,
  FlashcardItem,
  MaterialCategory,
  MaterialItem,
  ReadingStatus,
  Subject,
} from '../types'
import { playTapticTick } from '../utils/taptic'
import { daysUntil, formatBytes, formatDateVi, normalizeVi, safeHttpUrl } from '../utils/text'
import { IPhoneSubjectWheel } from '../components/IPhoneSubjectWheel'
import { Button, Card, PageHeading, SUBJECT_TONES, SegmentedPills, SubjectIcon, ease } from '../components/ui'

interface SubjectsViewProps {
  subjects: Subject[]
  activeSubject: Subject | null
  materials: MaterialItem[]
  assignments: AssignmentItem[]
  flashcards: FlashcardItem[]
  tapticEnabled: boolean
  iosPointerEnabled: boolean
  pinnedPresetStamp: number
  onToggleTaptic: () => void
  onSelectSubject: (id: string) => void
  onOpenAddSubject: () => void
  onEditSubject: (sub: Subject) => void
  onOpenAddMaterial: (kind?: 'file' | 'note' | 'link') => void
  onOpenMaterial: (mat: MaterialItem) => void
  onTogglePin: (mat: MaterialItem) => void
  onCycleStatus: (mat: MaterialItem) => void
  onDeleteMaterial: (mat: MaterialItem) => void
  onOpenFlashcards: (subjectId: string) => void
  onDropFiles: (files: FileList, subjectId: string) => void
}

const CATEGORIES: { key: 'all' | MaterialCategory; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'slide', label: 'Slide' },
  { key: 'textbook', label: 'Giáo trình' },
  { key: 'exercise', label: 'Bài tập / Lab' },
  { key: 'exam', label: 'Đề thi cũ' },
  { key: 'note', label: 'Ghi chú' },
  { key: 'link', label: 'Link' },
]

const STATUS_META: Record<ReadingStatus, { label: string; tone: 'blue' | 'amber' | 'emerald' }> = {
  unread: { label: 'Chưa đọc', tone: 'blue' },
  studying: { label: 'Đang học', tone: 'amber' },
  mastered: { label: 'Đã nắm vững', tone: 'emerald' },
}

const CATEGORY_LABEL: Record<MaterialCategory, string> = {
  slide: 'Slide',
  textbook: 'Giáo trình',
  exercise: 'Bài tập',
  exam: 'Đề thi',
  note: 'Ghi chú',
  link: 'Liên kết',
}

export function SubjectsView({
  subjects,
  activeSubject,
  materials,
  assignments,
  flashcards,
  tapticEnabled,
  iosPointerEnabled,
  pinnedPresetStamp,
  onToggleTaptic,
  onSelectSubject,
  onOpenAddSubject,
  onEditSubject,
  onOpenAddMaterial,
  onOpenMaterial,
  onTogglePin,
  onCycleStatus,
  onDeleteMaterial,
  onOpenFlashcards,
  onDropFiles,
}: SubjectsViewProps) {
  const [category, setCategory] = useState<'all' | MaterialCategory>('all')
  const [filterQuery, setFilterQuery] = useState('')
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid')
  const [onlyPinned, setOnlyPinned] = useState(false)
  const [dropActive, setDropActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (pinnedPresetStamp > 0) {
      setCategory('all')
      setFilterQuery('')
      setOnlyPinned(true)
    }
  }, [pinnedPresetStamp])

  const matCountBySubject = useMemo(() => {
    const map: Record<string, number> = {}
    for (const m of materials) map[m.subjectId] = (map[m.subjectId] ?? 0) + 1
    return map
  }, [materials])

  const pendingTaskBySubject = useMemo(() => {
    const map: Record<string, number> = {}
    for (const a of assignments) {
      if (a.status !== 'done') map[a.subjectId] = (map[a.subjectId] ?? 0) + 1
    }
    return map
  }, [assignments])

  const subjectMaterials = useMemo(() => {
    if (!activeSubject) return []
    return materials
      .filter(m => m.subjectId === activeSubject.id)
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt)
  }, [materials, activeSubject])

  const filteredMaterials = useMemo(() => {
    const q = normalizeVi(filterQuery.trim())
    return subjectMaterials.filter(m => {
      if (category !== 'all' && m.category !== category) return false
      if (onlyPinned && !m.pinned) return false
      if (q) {
        const hay = normalizeVi(`${m.title} ${m.summary} ${m.tags.join(' ')} ${m.fileName ?? ''}`)
        return hay.includes(q)
      }
      return true
    })
  }, [subjectMaterials, category, onlyPinned, filterQuery])

  const subjectFlashcards = useMemo(
    () => (activeSubject ? flashcards.filter(f => f.subjectId === activeSubject.id) : []),
    [flashcards, activeSubject],
  )

  const masteredCount = subjectMaterials.filter(m => m.status === 'mastered').length
  const progressPct = subjectMaterials.length
    ? Math.round((masteredCount / subjectMaterials.length) * 100)
    : 0

  const tone = activeSubject ? SUBJECT_TONES[activeSubject.color] : SUBJECT_TONES.blue

  return (
    <div className="sv-view">
      <PageHeading
        title="Kho tài liệu"
        emphasis="các môn."
        eyebrow="MÔN HỌC & BÀI GIẢNG"
        description="Lăn con trỏ trên bánh xe iPhone bên trái để chuyển môn tức thì. Kéo thả PDF, ảnh chụp bảng, slide hoặc viết ghi chú Markdown trực tiếp."
        actions={
          <>
            <Button variant="secondary" onClick={onOpenAddSubject}>
              <Plus size={16} /> Thêm môn học
            </Button>
            <Button variant="primary" onClick={() => onOpenAddMaterial('file')} disabled={!activeSubject}>
              <Upload size={16} /> Thêm tài liệu
            </Button>
          </>
        }
      />

      <div className="pv-vault-grid">
        {/* STICKY LEFT RAIL: iPhone 3D Subject Wheel + Subject Quick Details */}
        <aside className="sv-sticky-rail">
          <IPhoneSubjectWheel
            subjects={subjects}
            activeSubjectId={activeSubject?.id ?? ''}
            materialCountBySubject={matCountBySubject}
            pendingTaskCountBySubject={pendingTaskBySubject}
            onSelect={onSelectSubject}
            onAddSubject={onOpenAddSubject}
            adaptiveTheme
            iosPointerEnabled={iosPointerEnabled}
            tapticEnabled={tapticEnabled}
            onToggleTaptic={onToggleTaptic}
          />

          {activeSubject && (
            <Card className="sv-card-pad">
              <div className="flex items-center justify-between gap-2">
                <div className="pv-panel-top">
                  <span className="pv-index">{activeSubject.code}</span>
                  <span className="pv-eyebrow">Thông tin học phần</span>
                </div>
                <Button variant="quiet" size="sm" onClick={() => onEditSubject(activeSubject)}>
                  <Pencil size={13} /> Sửa
                </Button>
              </div>

              <div className="sv-spec-list">
                <div className="sv-spec-row">
                  <span className="muted">Giảng viên</span>
                  <strong>{activeSubject.lecturer || 'Chưa cập nhật'}</strong>
                </div>
                <div className="sv-spec-row">
                  <span className="muted">Phòng & Lịch</span>
                  <strong>{activeSubject.room} · {activeSubject.schedule}</strong>
                </div>
                <div className="sv-spec-row">
                  <span className="muted">Số tín chỉ</span>
                  <strong>{activeSubject.credits} tín chỉ</strong>
                </div>
                <div className="sv-spec-row">
                  <span className="muted">Thi Giữa / Cuối kỳ</span>
                  <strong>
                    {formatDateVi(activeSubject.midtermDate)} · {formatDateVi(activeSubject.finalDate)}
                  </strong>
                </div>
              </div>

              <div className="grid gap-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="muted">Tiến độ ôn tập</span>
                  <span>{masteredCount}/{subjectMaterials.length} ({progressPct}%)</span>
                </div>
                <div className="sv-progress-track">
                  <div className="sv-progress-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              <Button
                variant="secondary"
                className="w-full"
                onClick={() => onOpenFlashcards(activeSubject.id)}
              >
                <Layers size={15} /> Ôn Flashcards ({subjectFlashcards.length} thẻ)
              </Button>
            </Card>
          )}
        </aside>

        {/* RIGHT MAIN VAULT STAGE */}
        <section className="grid gap-4 min-w-0">
          {!activeSubject ? (
            <Card className="sv-card-pad text-center py-14">
              <p className="muted">Chưa có môn học nào. Bấm "Thêm môn học" để bắt đầu nhé!</p>
              <div className="flex justify-center">
                <Button variant="primary" onClick={onOpenAddSubject}>
                  <Plus size={16} /> Tạo môn học đầu tiên
                </Button>
              </div>
            </Card>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSubject.id}
                initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(5px)' }}
                transition={{ duration: 0.22, ease }}
                className="grid gap-4"
              >
                {/* Subject Banner Header Card */}
                <div className="bento sv-card-pad">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className="pv-feature-mark"
                        style={{
                          background: tone.soft,
                          color: tone.solid,
                          borderColor: tone.glow,
                        }}
                      >
                        <SubjectIcon icon={activeSubject.icon} size={23} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="pv-index">{activeSubject.code}</span>
                          {activeSubject.midtermDate && (daysUntil(activeSubject.midtermDate) ?? -1) >= 0 && (
                            <span className="sv-badge sv-badge-amber">
                              <CalendarClock size={12} /> Thi GK còn {daysUntil(activeSubject.midtermDate)} ngày
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1">{activeSubject.name}</h2>
                        <p className="muted text-[13px] mt-1">{activeSubject.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Button variant="primary" size="sm" onClick={() => onOpenAddMaterial('file')}>
                        <Upload size={14} /> Tải file
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => onOpenAddMaterial('note')}>
                        <FileText size={14} /> Viết ghi chú
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => onOpenAddMaterial('link')}>
                        <Link2 size={14} /> Lưu link
                      </Button>
                    </div>
                  </div>

                  {/* Category Tabs + Search + View Switcher */}
                  <div className="sv-cat-bar pt-2 border-t border-[var(--line)]">
                    <SegmentedPills<'all' | MaterialCategory>
                      value={category}
                      onChange={setCategory}
                      options={CATEGORIES.map(c => ({
                        value: c.key,
                        label: c.label,
                        badge:
                          c.key === 'all'
                            ? subjectMaterials.length
                            : subjectMaterials.filter(m => m.category === c.key).length,
                      }))}
                    />

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="relative">
                        <Search
                          size={14}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none"
                        />
                        <input
                          type="search"
                          value={filterQuery}
                          onChange={e => setFilterQuery(e.target.value)}
                          placeholder="Lọc trong môn này…"
                          className="input pl-8! min-h-[34px]! text-[12.5px]! w-[185px]!"
                        />
                      </div>
                      <Button
                        variant={onlyPinned ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => setOnlyPinned(v => !v)}
                        title="Chỉ hiện tài liệu đã ghim"
                      >
                        <Pin size={13} /> Ghim
                      </Button>
                      <SegmentedPills<'grid' | 'list'>
                        size="sm"
                        value={layoutMode}
                        onChange={setLayoutMode}
                        options={[
                          { value: 'grid', label: <LayoutGrid size={14} aria-label="Dạng lưới" /> },
                          { value: 'list', label: <List size={14} aria-label="Dạng danh sách" /> },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                {/* Inline Drag & Drop Uploader */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={e => {
                    if (e.target.files?.length) {
                      onDropFiles(e.target.files, activeSubject.id)
                      e.target.value = ''
                    }
                  }}
                />
                <div
                  role="button"
                  tabIndex={0}
                  className={`pv-quick-drop ${dropActive ? 'is-over' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  onDragOver={e => {
                    e.preventDefault()
                    setDropActive(true)
                  }}
                  onDragLeave={() => setDropActive(false)}
                  onDrop={e => {
                    e.preventDefault()
                    setDropActive(false)
                    if (e.dataTransfer.files?.length) {
                      onDropFiles(e.dataTransfer.files, activeSubject.id)
                    }
                  }}
                >
                  <span className="pv-mark"><Upload size={16} /></span>
                  <div className="flex-1 min-w-0">
                    <strong className="text-[13px] block">
                      Thả file bài giảng (PDF, PPTX, DOCX, Ảnh, Code, ZIP) vào môn {activeSubject.shortName}
                    </strong>
                    <small className="text-[11.5px] text-[var(--muted)]">
                      Tự động phân loại Slide / Đề thi / Bài tập theo tên file và lưu trực tiếp trong IndexedDB máy bạn.
                    </small>
                  </div>
                  <span className="sv-badge sv-badge-blue hidden sm:inline-flex">
                    <Sparkles size={11} /> Lưu offline
                  </span>
                </div>

                {/* Materials Grid / List */}
                {filteredMaterials.length === 0 ? (
                  <div className="bento sv-card-pad text-center py-12 justify-items-center">
                    <FolderOpen size={30} className="mx-auto text-[var(--muted)] opacity-60" />
                    <p className="muted text-sm">
                      {filterQuery || category !== 'all' || onlyPinned
                        ? 'Không tìm thấy tài liệu khớp bộ lọc hiện tại.'
                        : `Môn ${activeSubject.shortName} chưa có tài liệu nào. Hãy tải file hoặc viết ghi chú đầu tiên!`}
                    </p>
                    {(filterQuery || category !== 'all' || onlyPinned) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setCategory('all')
                          setFilterQuery('')
                          setOnlyPinned(false)
                        }}
                      >
                        <RotateCcw size={13} /> Xóa bộ lọc
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className={layoutMode === 'grid' ? 'sv-material-grid' : 'sv-material-list'}>
                    {filteredMaterials.map(mat => {
                      const statusMeta = STATUS_META[mat.status]
                      const KindIcon =
                        mat.kind === 'link'
                          ? Link2
                          : mat.kind === 'note'
                            ? FileCode2
                            : FileText

                      return (
                        <article
                          key={mat.id}
                          className={`sv-material-card ${mat.pinned ? 'is-pinned' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="pv-mark" style={{ minWidth: 30, height: 30 }}>
                                <KindIcon size={15} />
                              </span>
                              <span className="sv-badge">{CATEGORY_LABEL[mat.category]}</span>
                              <button
                                type="button"
                                onClick={() => onCycleStatus(mat)}
                                title="Bấm để đổi trạng thái đọc: Chưa đọc → Đang học → Đã nắm vững"
                                className={`sv-badge sv-badge-${statusMeta.tone} cursor-pointer border-0`}
                              >
                                {mat.status === 'mastered' ? (
                                  <CheckCircle2 size={11} />
                                ) : mat.status === 'studying' ? (
                                  <Clock size={11} />
                                ) : (
                                  <Circle size={11} />
                                )}
                                {statusMeta.label}
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  playTapticTick(0.7)
                                  onTogglePin(mat)
                                }}
                                title={mat.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                                className={`icon-action-btn w-7 h-7 ${mat.pinned ? 'is-active' : ''}`}
                              >
                                <Pin size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  playTapticTick(0.6)
                                  onDeleteMaterial(mat)
                                }}
                                title="Xóa tài liệu"
                                className="icon-action-btn is-danger w-7 h-7"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenMaterial(mat)}
                            className="text-left grid gap-1.5 border-0 bg-transparent p-0 text-inherit"
                          >
                            <strong className="text-[14.5px] leading-snug hover:text-[var(--accent-ink)] transition-colors">
                              {mat.title}
                            </strong>
                            <p className="text-[12.5px] text-[var(--muted)] leading-relaxed line-clamp-2">
                              {mat.summary}
                            </p>
                          </button>

                          <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[var(--line)]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {mat.fileName && (
                                <span className="text-[11px] font-mono text-[var(--muted)]">
                                  {mat.fileName} {mat.fileSize ? `· ${formatBytes(mat.fileSize)}` : ''}
                                </span>
                              )}
                              {mat.url && (
                                <span className="text-[11px] font-mono text-[var(--muted)] truncate max-w-[180px]">
                                  {mat.url.replace(/^https?:\/\//, '')}
                                </span>
                              )}
                              {!mat.fileName && !mat.url && mat.tags.slice(0, 3).map(tag => (
                                <span key={tag} className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--subtle)] text-[var(--muted)] font-semibold">
                                  #{tag}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {mat.kind === 'link' && safeHttpUrl(mat.url) && (
                                <a
                                  href={safeHttpUrl(mat.url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="button button-quiet button-sm"
                                >
                                  Mở web <ExternalLink size={12} />
                                </a>
                              )}
                              <Button variant="secondary" size="sm" onClick={() => onOpenMaterial(mat)}>
                                <BookOpen size={13} /> {mat.kind === 'note' ? 'Đọc / Sửa' : 'Xem'}
                              </Button>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </section>
      </div>
    </div>
  )
}
