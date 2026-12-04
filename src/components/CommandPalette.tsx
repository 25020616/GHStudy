import { useEffect, useId, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  FileText,
  Layers,
  ListTodo,
  Plus,
  Search,
  Sparkles,
  Timer,
  Upload,
} from 'lucide-react'
import type { AssignmentItem, MaterialItem, Subject, ViewKey } from '../types'
import { normalizeVi } from '../utils/text'
import { Modal } from './ui'

interface CommandEntry {
  id: string
  title: string
  description: string
  type: string
  keywords: string
  icon: 'subject' | 'material' | 'assignment' | 'action' | 'timer' | 'flashcard'
  run: () => void
}

interface CommandPaletteProps {
  subjects: Subject[]
  materials: MaterialItem[]
  assignments: AssignmentItem[]
  onClose: () => void
  onSelectSubject: (id: string) => void
  onNavigate: (view: ViewKey) => void
  onOpenMaterial: (mat: MaterialItem) => void
  onOpenAddMaterial: (kind?: 'file' | 'note' | 'link') => void
  onOpenAddSubject: () => void
  onOpenAddAssignment: () => void
  onOpenFlashcards: (subjectId: string) => void
  onOpenPomodoro: () => void
}

export function CommandPalette({
  subjects,
  materials,
  assignments,
  onClose,
  onSelectSubject,
  onNavigate,
  onOpenMaterial,
  onOpenAddMaterial,
  onOpenAddSubject,
  onOpenAddAssignment,
  onOpenFlashcards,
  onOpenPomodoro,
}: CommandPaletteProps) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const subjectById = useMemo(
    () => Object.fromEntries(subjects.map(s => [s.id, s])),
    [subjects],
  )

  const entries = useMemo<CommandEntry[]>(() => {
    const quickActions: CommandEntry[] = [
      {
        id: 'act-upload',
        title: 'Tải lên tài liệu / PDF mới',
        description: 'Lưu file thật trực tiếp vào IndexedDB của môn đang chọn',
        type: 'Lệnh nhanh',
        keywords: 'upload tai len pdf slide them tai lieu',
        icon: 'action',
        run: () => onOpenAddMaterial('file'),
      },
      {
        id: 'act-note',
        title: 'Viết ghi chú bài giảng Markdown',
        description: 'Tạo note nhanh có code block, công thức & danh sách',
        type: 'Lệnh nhanh',
        keywords: 'note ghi chu markdown viet bai',
        icon: 'action',
        run: () => onOpenAddMaterial('note'),
      },
      {
        id: 'act-asg',
        title: 'Thêm bài tập / Deadline mới',
        description: 'Tạo BTVN, Lab, đồ án kèm checklist bước làm',
        type: 'Lệnh nhanh',
        keywords: 'deadline bai tap btvn lab them',
        icon: 'action',
        run: () => onOpenAddAssignment(),
      },
      {
        id: 'act-sub',
        title: 'Thêm môn học mới vào học kỳ',
        description: 'Thiết lập mã học phần, tín chỉ, lịch thi và trọng số điểm',
        type: 'Lệnh nhanh',
        keywords: 'mon hoc hoc phan moi tao mon',
        icon: 'action',
        run: () => onOpenAddSubject(),
      },
      {
        id: 'act-pomo',
        title: 'Mở đồng hồ Pomodoro & Âm nền tập trung',
        description: 'Học tập 25/5 hoặc 50/10 kèm tiếng ồn nâu / mưa nhẹ',
        type: 'Tập trung',
        keywords: 'pomodoro timer dong ho tap trung mua',
        icon: 'timer',
        run: () => onOpenPomodoro(),
      },
    ]

    const subjectEntries: CommandEntry[] = subjects.map(sub => ({
      id: `sub-${sub.id}`,
      title: `${sub.name} (${sub.code})`,
      description: `${sub.credits} tín chỉ · ${sub.lecturer} · ${sub.room}`,
      type: 'Môn học',
      keywords: `${sub.shortName} ${sub.code} ${sub.lecturer} ${sub.description}`,
      icon: 'subject',
      run: () => {
        onSelectSubject(sub.id)
        onNavigate('subjects')
      },
    }))

    const flashcardEntries: CommandEntry[] = subjects.map(sub => ({
      id: `fc-${sub.id}`,
      title: `Ôn Flashcard: ${sub.shortName}`,
      description: `Luyện ghi nhớ nhanh các câu hỏi trọng tâm môn ${sub.name}`,
      type: 'Flashcard',
      keywords: `flashcard on thi the ghi nho ${sub.shortName} ${sub.code}`,
      icon: 'flashcard',
      run: () => onOpenFlashcards(sub.id),
    }))

    const materialEntries: CommandEntry[] = materials.map(mat => {
      const sub = subjectById[mat.subjectId]
      return {
        id: `mat-${mat.id}`,
        title: mat.title,
        description: `${sub?.shortName ?? 'Môn học'} · ${mat.summary}`,
        type: mat.kind === 'note' ? 'Ghi chú' : mat.kind === 'link' ? 'Link' : 'Tài liệu',
        keywords: `${mat.tags.join(' ')} ${mat.fileName ?? ''} ${sub?.name ?? ''} ${sub?.code ?? ''}`,
        icon: 'material',
        run: () => {
          if (sub) onSelectSubject(sub.id)
          onOpenMaterial(mat)
        },
      }
    })

    const assignmentEntries: CommandEntry[] = assignments.map(asg => {
      const sub = subjectById[asg.subjectId]
      return {
        id: `asg-${asg.id}`,
        title: asg.title,
        description: `${sub?.shortName ?? 'Môn học'} · ${asg.type} · Hạn ${asg.dueDate}`,
        type: 'Bài tập',
        keywords: `${asg.type} ${asg.notes} ${sub?.name ?? ''} ${sub?.code ?? ''}`,
        icon: 'assignment',
        run: () => {
          if (sub) onSelectSubject(sub.id)
          onNavigate('assignments')
        },
      }
    })

    return [...quickActions, ...subjectEntries, ...materialEntries, ...assignmentEntries, ...flashcardEntries]
  }, [
    subjects,
    materials,
    assignments,
    subjectById,
    onSelectSubject,
    onNavigate,
    onOpenMaterial,
    onOpenAddMaterial,
    onOpenAddSubject,
    onOpenAddAssignment,
    onOpenFlashcards,
    onOpenPomodoro,
  ])

  const matches = useMemo(() => {
    const terms = normalizeVi(query).trim().split(/\s+/).filter(Boolean)
    if (!terms.length) return entries.slice(0, 14)
    return entries
      .filter(item => {
        const hay = normalizeVi(`${item.title} ${item.description} ${item.keywords} ${item.type}`)
        return terms.every(t => hay.includes(t))
      })
      .slice(0, 20)
  }, [entries, query])

  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, id])

  const renderIcon = (kind: CommandEntry['icon']) => {
    switch (kind) {
      case 'subject':
        return <BookOpen size={15} />
      case 'material':
        return <FileText size={15} />
      case 'assignment':
        return <ListTodo size={15} />
      case 'timer':
        return <Timer size={15} />
      case 'flashcard':
        return <Layers size={15} />
      default:
        return query.toLowerCase().includes('pdf') ? <Upload size={15} /> : <Sparkles size={15} />
    }
  }

  return (
    <Modal title="Tìm kiếm toàn bộ Study Vault" onClose={onClose}>
      <div className="palette-search">
        <Search size={18} />
        <input
          autoFocus
          role="combobox"
          aria-label="Tìm môn học, tài liệu, ghi chú hoặc bài tập"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={matches[active] ? `${id}-${active}` : undefined}
          placeholder="Gõ không dấu thoải mái: “giai tich”, “dijkstra”, “de thi”, “pomodoro”…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing || !matches.length) return
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setActive(prev => (prev + (e.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length)
            } else if (e.key === 'Enter') {
              e.preventDefault()
              const chosen = matches[active]
              onClose()
              chosen?.run()
            }
          }}
        />
      </div>

      <div role="listbox" aria-label="Kết quả tìm kiếm" className="palette-results" id={id}>
        {matches.map((item, idx) => (
          <button
            type="button"
            key={item.id}
            id={`${id}-${idx}`}
            role="option"
            aria-selected={idx === active}
            className={`palette-result ${idx === active ? 'is-selected' : ''}`}
            onPointerEnter={() => setActive(idx)}
            onClick={() => {
              onClose()
              item.run()
            }}
          >
            <span className="palette-icon">{renderIcon(item.icon)}</span>
            <span className="min-w-0">
              <strong>{item.title}</strong>
              <small>{item.description}</small>
            </span>
            <span className="palette-type">{item.type}</span>
            <ArrowRight size={14} className="muted" />
          </button>
        ))}
      </div>

      {!matches.length && (
        <p className="no-results" role="status">
          Không thấy kết quả cho “{query}”. Thử “CTDL”, “AVL”, “Lab”, hoặc “Pomodoro”.
        </p>
      )}

      <div className="palette-footer">
        <span><ArrowUp size={12} /><ArrowDown size={12} /> Di chuyển</span>
        <span><kbd>Enter</kbd> Mở ngay</span>
        <span><kbd>Esc</kbd> Đóng</span>
        <span className="ml-auto"><Plus size={12} /> Hỗ trợ tìm tiếng Việt không dấu</span>
      </div>
    </Modal>
  )
}
