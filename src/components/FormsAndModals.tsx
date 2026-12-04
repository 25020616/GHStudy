import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Download, HardDrive, Plus, RotateCcw, Trash2, Upload } from 'lucide-react'
import type {
  AssignmentItem,
  AssignmentPriority,
  MaterialCategory,
  MaterialItem,
  MaterialKind,
  Semester,
  StudyVaultBackup,
  Subject,
  SubjectColor,
  SubjectIconKey,
  SubtaskItem,
} from '../types'
import { getVaultStorageUsage } from '../utils/fileVault'
import { playTapticTick } from '../utils/taptic'
import { formatBytes, guessMaterialCategoryFromFile } from '../utils/text'
import { Button, Modal, SUBJECT_ICONS, SUBJECT_TONES, SegmentedPills, SubjectIcon, spring } from './ui'

const COLOR_KEYS = Object.keys(SUBJECT_TONES) as SubjectColor[]
const ICON_KEYS = Object.keys(SUBJECT_ICONS) as SubjectIconKey[]

/* ── 1. Add / Edit Subject Modal ── */
export function SubjectFormModal({
  semesterId,
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  semesterId: string
  initial?: Subject
  onClose: () => void
  onSave: (data: Omit<Subject, 'id' | 'createdAt'>) => void
  onDelete?: (id: string) => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [shortName, setShortName] = useState(initial?.shortName ?? '')
  const [code, setCode] = useState(initial?.code ?? '')
  const [credits, setCredits] = useState(String(initial?.credits ?? 3))
  const [lecturer, setLecturer] = useState(initial?.lecturer ?? '')
  const [room, setRoom] = useState(initial?.room ?? '')
  const [schedule, setSchedule] = useState(initial?.schedule ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [midtermDate, setMidtermDate] = useState(initial?.midtermDate ?? '')
  const [finalDate, setFinalDate] = useState(initial?.finalDate ?? '')
  const [color, setColor] = useState<SubjectColor>(initial?.color ?? 'blue')
  const [icon, setIcon] = useState<SubjectIconKey>(initial?.icon ?? 'code')
  const [wAtt, setWAtt] = useState(String(initial?.weights.attendance ?? 10))
  const [wMid, setWMid] = useState(String(initial?.weights.midterm ?? 30))
  const [wFin, setWFin] = useState(String(initial?.weights.final ?? 60))
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({
      semesterId: initial?.semesterId ?? semesterId,
      name: name.trim(),
      shortName: shortName.trim() || name.trim().slice(0, 14),
      code: code.trim().toUpperCase() || 'SUB101',
      credits: Math.max(1, Math.min(12, Number(credits) || 3)),
      lecturer: lecturer.trim() || 'Chưa cập nhật',
      room: room.trim() || '—',
      schedule: schedule.trim() || 'Tự học',
      description: description.trim() || 'Kho lưu trữ slide, bài tập và ghi chú cho môn học này.',
      midtermDate: midtermDate || undefined,
      finalDate: finalDate || undefined,
      color,
      icon,
      weights: {
        attendance: Math.max(0, Number(wAtt) || 0),
        midterm: Math.max(0, Number(wMid) || 0),
        final: Math.max(0, Number(wFin) || 60),
      },
      scores: initial?.scores ?? { attendance: null, midterm: null, final: null },
      pinned: initial?.pinned,
    })
    onClose()
  }

  return (
    <Modal title={initial ? `Chỉnh sửa môn ${initial.shortName}` : 'Thêm môn học mới'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="field-grid">
        <div className="field-row-2">
          <div className="field">
            <label>Tên môn học đầy đủ *</label>
            <input className="input" required autoFocus placeholder="VD: Hệ điều hành" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="field">
            <label>Tên ngắn (hiện trên con lăn iPhone)</label>
            <input className="input" placeholder="VD: Hệ điều hành" value={shortName} onChange={e => setShortName(e.target.value)} />
          </div>
        </div>

        <div className="field-row-3">
          <div className="field">
            <label>Mã học phần</label>
            <input className="input" placeholder="VD: INT2214" value={code} onChange={e => setCode(e.target.value)} />
          </div>
          <div className="field">
            <label>Số tín chỉ</label>
            <input className="input" type="number" min="1" max="12" value={credits} onChange={e => setCredits(e.target.value)} />
          </div>
          <div className="field">
            <label>Phòng học</label>
            <input className="input" placeholder="VD: 302-G2" value={room} onChange={e => setRoom(e.target.value)} />
          </div>
        </div>

        <div className="field-row-2">
          <div className="field">
            <label>Giảng viên</label>
            <input className="input" placeholder="VD: TS. Nguyễn Văn A" value={lecturer} onChange={e => setLecturer(e.target.value)} />
          </div>
          <div className="field">
            <label>Lịch học</label>
            <input className="input" placeholder="VD: T3 (1–3) · T5 (4–5)" value={schedule} onChange={e => setSchedule(e.target.value)} />
          </div>
        </div>

        <div className="field-row-2">
          <div className="field">
            <label>Ngày thi Giữa kỳ (tuỳ chọn)</label>
            <input className="input" type="date" value={midtermDate} onChange={e => setMidtermDate(e.target.value)} />
          </div>
          <div className="field">
            <label>Ngày thi Cuối kỳ (tuỳ chọn)</label>
            <input className="input" type="date" value={finalDate} onChange={e => setFinalDate(e.target.value)} />
          </div>
        </div>

        <div className="field-row-3">
          <div className="field">
            <label>Trọng số CC (%)</label>
            <input className="input" type="number" min="0" max="100" value={wAtt} onChange={e => setWAtt(e.target.value)} />
          </div>
          <div className="field">
            <label>Trọng số Giữa kỳ (%)</label>
            <input className="input" type="number" min="0" max="100" value={wMid} onChange={e => setWMid(e.target.value)} />
          </div>
          <div className="field">
            <label>Trọng số Cuối kỳ (%)</label>
            <input className="input" type="number" min="0" max="100" value={wFin} onChange={e => setWFin(e.target.value)} />
          </div>
        </div>

        <div className="field-row-2">
          <div className="field">
            <label>Màu nhận diện</label>
            <div className="flex items-center gap-2 flex-wrap pt-1">
              {COLOR_KEYS.map(c => (
                <motion.button
                  key={c}
                  type="button"
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.9 }}
                  transition={spring}
                  onClick={() => {
                    playTapticTick(0.6)
                    setColor(c)
                  }}
                  aria-label={SUBJECT_TONES[c].label}
                  className="w-7 h-7 rounded-full border-2"
                  style={{
                    background: SUBJECT_TONES[c].solid,
                    borderColor: color === c ? '#fff' : 'transparent',
                    boxShadow: color === c ? `0 0 12px ${SUBJECT_TONES[c].glow}` : undefined,
                  }}
                />
              ))}
            </div>
          </div>
          <div className="field">
            <label>Biểu tượng môn</label>
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              {ICON_KEYS.map(ic => (
                <motion.button
                  key={ic}
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  transition={spring}
                  onClick={() => {
                    playTapticTick(0.6)
                    setIcon(ic)
                  }}
                  className={`w-8 h-8 rounded-lg grid place-items-center border transition-colors ${
                    icon === ic
                      ? 'bg-[#213454] border-[#a9c8ff] text-[#a9c8ff]'
                      : 'bg-[var(--subtle)] border-[var(--line)] text-[var(--muted)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <SubjectIcon icon={ic} size={15} />
                </motion.button>
              ))}
            </div>
          </div>
        </div>

        <div className="field">
          <label>Mô tả ngắn nội dung môn</label>
          <input className="input" placeholder="Ghi chú nội dung chính hoặc link nhóm lớp…" value={description} onChange={e => setDescription(e.target.value)} />
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          {initial && onDelete ? (
            confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    onDelete(initial.id)
                    onClose()
                  }}
                >
                  Xác nhận xóa vĩnh viễn
                </Button>
                <Button variant="quiet" size="sm" onClick={() => setConfirmDelete(false)}>
                  Hủy
                </Button>
              </div>
            ) : (
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={14} /> Xóa môn này
              </Button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" disabled={!name.trim()}>
              {initial ? 'Lưu thay đổi' : 'Tạo môn học'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

/* ── 2. Add Material Modal (Real File / Markdown Note / Link) ── */
export function AddMaterialModal({
  subjects,
  defaultSubjectId,
  defaultKind = 'file',
  onClose,
  onSave,
}: {
  subjects: Subject[]
  defaultSubjectId: string
  defaultKind?: MaterialKind
  onClose: () => void
  onSave: (input: Omit<MaterialItem, 'id' | 'createdAt' | 'updatedAt' | 'blobId'>, file?: File) => Promise<void>
}) {
  const [kind, setKind] = useState<MaterialKind>(defaultKind)
  const [subjectId, setSubjectId] = useState(defaultSubjectId || subjects[0]?.id || '')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<MaterialCategory>(
    defaultKind === 'note' ? 'note' : defaultKind === 'link' ? 'link' : 'slide',
  )
  const [summary, setSummary] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [content, setContent] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  const handleFilePick = (picked?: File) => {
    if (!picked) return
    setFile(picked)
    if (!title.trim()) {
      setTitle(picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '))
    }
    setCategory(guessMaterialCategoryFromFile(picked.name))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subjectId || !title.trim()) return
    if (kind === 'file' && !file) return
    if (kind === 'link' && !url.trim()) return

    setSaving(true)
    try {
      const tags = tagsText
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
      await onSave(
        {
          subjectId,
          title: title.trim(),
          category,
          kind,
          status: 'unread',
          pinned: false,
          tags: tags.length ? tags : [kind === 'note' ? 'Ghi chú' : kind === 'link' ? 'Link' : 'Tài liệu'],
          summary:
            summary.trim() ||
            (kind === 'file' && file
              ? `Tệp ${file.name} (${formatBytes(file.size)}) lưu trong trình duyệt.`
              : kind === 'link'
                ? `Tài nguyên liên kết ngoài cho môn học.`
                : content.slice(0, 110).replace(/[#*`>]/g, '').trim() || 'Ghi chú học tập.'),
          content: kind === 'note' ? content : undefined,
          url: kind === 'link' ? (url.startsWith('http') ? url.trim() : `https://${url.trim()}`) : undefined,
        },
        kind === 'file' ? file ?? undefined : undefined,
      )
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Thêm tài liệu / bài học mới" onClose={onClose}>
      <form onSubmit={handleSubmit} className="field-grid">
        <SegmentedPills<MaterialKind>
          value={kind}
          onChange={next => {
            setKind(next)
            if (next === 'note') setCategory('note')
            if (next === 'link') setCategory('link')
          }}
          options={[
            { value: 'file', label: 'Tải file thật (PDF/Ảnh/Slide)' },
            { value: 'note', label: 'Viết ghi chú Markdown' },
            { value: 'link', label: 'Lưu liên kết web' },
          ]}
        />

        <div className="field-row-2">
          <div className="field">
            <label>Môn học *</label>
            <select className="select" value={subjectId} onChange={e => setSubjectId(e.target.value)}>
              {subjects.map(s => (
                <option key={s.id} value={s.id}>
                  {s.shortName} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Phân loại thư mục</label>
            <select className="select" value={category} onChange={e => setCategory(e.target.value as MaterialCategory)}>
              <option value="slide">Slide bài giảng</option>
              <option value="textbook">Giáo trình / Sách</option>
              <option value="exercise">Bài tập / Lab</option>
              <option value="exam">Đề thi cũ</option>
              <option value="note">Ghi chú cá nhân</option>
              <option value="link">Liên kết / Video</option>
            </select>
          </div>
        </div>

        {kind === 'file' && (
          <div className="field">
            <label>Chọn tệp từ máy tính (lưu vĩnh viễn trong IndexedDB) *</label>
            <label className="pv-quick-drop">
              <span className="pv-mark"><Upload size={16} /></span>
              <div className="min-w-0">
                <strong className="block text-xs truncate">
                  {file ? `${file.name} (${formatBytes(file.size)})` : 'Bấm để chọn PDF, PPTX, DOCX, Ảnh, Code, ZIP…'}
                </strong>
                <small className="muted text-[11px]">Hỗ trợ xem trực tiếp PDF, Ảnh & file mã nguồn ngay trên web</small>
              </div>
              <input
                type="file"
                className="hidden"
                onChange={e => handleFilePick(e.target.files?.[0])}
              />
            </label>
          </div>
        )}

        <div className="field">
          <label>Tiêu đề tài liệu *</label>
          <input
            className="input"
            required
            placeholder="VD: Slide Chương 6 - Quy hoạch động"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </div>

        {kind === 'link' && (
          <div className="field">
            <label>Đường dẫn URL (Google Drive, YouTube, LMS, GitHub…) *</label>
            <input
              className="input"
              required
              placeholder="https://drive.google.com/..."
              value={url}
              onChange={e => setUrl(e.target.value)}
            />
          </div>
        )}

        {kind === 'note' && (
          <div className="field">
            <label>Nội dung ghi chú (hỗ trợ Markdown & khối code ```)</label>
            <textarea
              className="textarea textarea-code"
              placeholder={'# Tiêu đề bài học\n\n- Ý chính 1\n- Công thức quan trọng: `O(n log n)`\n\n> Mẹo ôn thi...'}
              value={content}
              onChange={e => setContent(e.target.value)}
            />
          </div>
        )}

        <div className="field-row-2">
          <div className="field">
            <label>Tóm tắt ngắn (tuỳ chọn)</label>
            <input className="input" placeholder="Ghi chú nhanh nội dung bên trong…" value={summary} onChange={e => setSummary(e.target.value)} />
          </div>
          <div className="field">
            <label>Thẻ tag (ngăn cách bằng dấu phẩy)</label>
            <input className="input" placeholder="VD: Giữa kỳ, Chương 5, Quan trọng" value={tagsText} onChange={e => setTagsText(e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button
            type="submit"
            variant="primary"
            disabled={saving || !title.trim() || (kind === 'file' && !file) || (kind === 'link' && !url.trim())}
          >
            {saving ? 'Đang lưu…' : 'Lưu vào Study Vault'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* ── 3. Add / Edit Assignment Modal ── */
export function AssignmentFormModal({
  subjects,
  defaultSubjectId,
  initial,
  onClose,
  onSave,
}: {
  subjects: Subject[]
  defaultSubjectId: string
  initial?: AssignmentItem
  onClose: () => void
  onSave: (data: Omit<AssignmentItem, 'id' | 'createdAt'>) => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [subjectId, setSubjectId] = useState(initial?.subjectId ?? (defaultSubjectId || subjects[0]?.id || ''))
  const [type, setType] = useState<AssignmentItem['type']>(initial?.type ?? 'BTVN')
  const [dueDate, setDueDate] = useState(
    initial?.dueDate ??
      (() => {
        const d = new Date()
        d.setDate(d.getDate() + 3)
        return d.toISOString().slice(0, 10)
      })(),
  )
  const [dueTime, setDueTime] = useState(initial?.dueTime ?? '23:59')
  const [priority, setPriority] = useState<AssignmentPriority>(initial?.priority ?? 'medium')
  const [weightPct, setWeightPct] = useState(initial?.weightPct ? String(initial.weightPct) : '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>(initial?.subtasks ?? [])
  const [newStep, setNewStep] = useState('')

  const addStep = () => {
    if (!newStep.trim()) return
    setSubtasks(prev => [...prev, { id: `st-${Date.now()}`, text: newStep.trim(), done: false }])
    setNewStep('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !subjectId) return
    onSave({
      title: title.trim(),
      subjectId,
      type,
      dueDate,
      dueTime: dueTime || undefined,
      status: initial?.status ?? 'todo',
      priority,
      weightPct: weightPct ? Number(weightPct) : undefined,
      notes: notes.trim(),
      subtasks,
    })
    onClose()
  }

  return (
    <Modal title={initial ? 'Chỉnh sửa bài tập' : 'Thêm bài tập / Deadline mới'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="field-grid">
        <div className="field">
          <label>Tên bài tập / Đồ án *</label>
          <input className="input" required autoFocus placeholder="VD: Lab 08 - Đồ thị & Cây khung" value={title} onChange={e => setTitle(e.target.value)} />
        </div>

        <div className="field-row-2">
          <div className="field">
            <label>Môn học</label>
            <select className="select" value={subjectId} onChange={e => setSubjectId(e.target.value)}>
              {subjects.map(s => (
                <option key={s.id} value={s.id}>{s.shortName} ({s.code})</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Loại bài</label>
            <select className="select" value={type} onChange={e => setType(e.target.value as AssignmentItem['type'])}>
              <option value="BTVN">BTVN</option>
              <option value="Lab">Lab / Thực hành</option>
              <option value="Đồ án">Đồ án</option>
              <option value="Báo cáo">Báo cáo</option>
              <option value="Quiz">Quiz</option>
            </select>
          </div>
        </div>

        <div className="field-row-3">
          <div className="field">
            <label>Ngày hạn nộp</label>
            <input className="input" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
          </div>
          <div className="field">
            <label>Giờ hạn nộp</label>
            <input className="input" type="time" value={dueTime} onChange={e => setDueTime(e.target.value)} />
          </div>
          <div className="field">
            <label>Trọng số điểm (%)</label>
            <input className="input" type="number" min="0" max="100" placeholder="VD: 10" value={weightPct} onChange={e => setWeightPct(e.target.value)} />
          </div>
        </div>

        <div className="field">
          <label>Mức ưu tiên</label>
          <SegmentedPills<AssignmentPriority>
            value={priority}
            onChange={setPriority}
            options={[
              { value: 'low', label: 'Thấp' },
              { value: 'medium', label: 'Trung bình' },
              { value: 'high', label: 'Cao' },
            ]}
          />
        </div>

        <div className="field">
          <label>Checklist các bước nhỏ</label>
          <div className="flex gap-2">
            <input
              className="input"
              placeholder="Thêm bước làm (VD: Chạy test case, viết báo cáo PDF)…"
              value={newStep}
              onChange={e => setNewStep(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addStep()
                }
              }}
            />
            <Button variant="secondary" onClick={addStep}><Plus size={15} /></Button>
          </div>
          {subtasks.length > 0 && (
            <div className="grid gap-1 mt-1">
              {subtasks.map(st => (
                <div key={st.id} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--subtle)] text-xs">
                  <span>{st.text}</span>
                  <button
                    type="button"
                    onClick={() => setSubtasks(prev => prev.filter(x => x.id !== st.id))}
                    className="icon-action-btn is-danger w-6 h-6"
                    aria-label="Xóa bước"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <label>Ghi chú nộp bài</label>
          <textarea className="textarea" placeholder="Yêu cầu định dạng file, link nộp CMS/Courses…" value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button type="submit" variant="primary" disabled={!title.trim()}>
            {initial ? 'Lưu thay đổi' : 'Tạo bài tập'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* ── 4. Semester & Data Backup / Storage Modal ── */
export function VaultSettingsModal({
  semesters,
  activeSemesterId,
  onClose,
  onSwitchSemester,
  onAddSemester,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onToast,
}: {
  semesters: Semester[]
  activeSemesterId: string
  onClose: () => void
  onSwitchSemester: (id: string) => void
  onAddSemester: (name: string, year: string) => void
  onExportBackup: () => StudyVaultBackup
  onImportBackup: (backup: StudyVaultBackup) => void
  onResetDemo: () => void
  onToast: (msg: string) => void
}) {
  const [semName, setSemName] = useState('')
  const [semYear, setSemYear] = useState('2026–2027')
  const [confirmReset, setConfirmReset] = useState(false)
  const [storage, setStorage] = useState<{ count: number; totalBytes: number; quotaBytes: number | null }>({
    count: 0,
    totalBytes: 0,
    quotaBytes: null,
  })
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void getVaultStorageUsage().then(setStorage)
  }, [])

  const handleDownloadJson = () => {
    const data = onExportBackup()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `study-vault-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    onToast('Đã tải xuống file sao lưu JSON')
  }

  return (
    <Modal title="Quản lý Học kỳ & Sao lưu dữ liệu" onClose={onClose}>
      <div className="grid gap-5">
        <div className="grid gap-2.5">
          <span className="eyebrow">CHỌN HỌC KỲ ĐANG HỌC</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {semesters.map(sem => (
              <motion.button
                key={sem.id}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={spring}
                onClick={() => {
                  playTapticTick(0.65)
                  onSwitchSemester(sem.id)
                }}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  sem.id === activeSemesterId
                    ? 'bg-[#213454] border-[#a9c8ff66] text-white shadow-md'
                    : 'bg-[var(--subtle)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--line-strong)]'
                }`}
              >
                <strong className="block text-sm">{sem.name}</strong>
                <small className="opacity-75 text-xs">Năm học {sem.academicYear}</small>
              </motion.button>
            ))}
          </div>

          <form
            className="grid grid-cols-[1fr_130px_auto] gap-2 pt-1"
            onSubmit={e => {
              e.preventDefault()
              if (!semName.trim()) return
              onAddSemester(semName, semYear)
              setSemName('')
            }}
          >
            <input className="input" placeholder="Thêm học kỳ mới (VD: Học kỳ 2)" value={semName} onChange={e => setSemName(e.target.value)} />
            <input className="input" placeholder="2026–2027" value={semYear} onChange={e => setSemYear(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={!semName.trim()}>
              <Plus size={15} /> Thêm
            </Button>
          </form>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--subtle)]/70 border border-[var(--line)] grid gap-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1.5">
              <HardDrive size={14} /> Bộ nhớ tệp offline (IndexedDB)
            </span>
            <span className="font-mono">
              {storage.count} tệp · {formatBytes(storage.totalBytes)}
              {storage.quotaBytes ? ` / ${formatBytes(storage.quotaBytes)}` : ''}
            </span>
          </div>
          <p className="text-xs muted">
            Các file PDF, slide và ảnh bạn tải lên được lưu cục bộ trong IndexedDB trình duyệt, không bị mất khi F5.
          </p>
        </div>

        <div className="grid gap-2">
          <span className="eyebrow">SAO LƯU & KHÔI PHỤC</span>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="primary" size="sm" onClick={handleDownloadJson}>
              <Download size={14} /> Xuất bản sao lưu (.json)
            </Button>
            <Button variant="secondary" size="sm" onClick={() => importRef.current?.click()}>
              <Upload size={14} /> Khôi phục từ file .json
            </Button>
            {confirmReset ? (
              <>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    onResetDemo()
                    onClose()
                  }}
                >
                  Chắc chắn đặt lại mẫu?
                </Button>
                <Button variant="quiet" size="sm" onClick={() => setConfirmReset(false)}>
                  Hủy
                </Button>
              </>
            ) : (
              <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
                <RotateCcw size={14} /> Khôi phục dữ liệu mẫu
              </Button>
            )}
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async e => {
                const f = e.target.files?.[0]
                if (!f) return
                try {
                  const text = await f.text()
                  onImportBackup(JSON.parse(text) as StudyVaultBackup)
                  onClose()
                } catch {
                  onToast('File JSON không đúng định dạng Study Vault')
                }
                e.target.value = ''
              }}
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}
