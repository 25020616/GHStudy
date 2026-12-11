import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Check,
  ChevronDown,
  Command,
  FolderKanban,
  GraduationCap,
  HardDrive,
  House,
  ListTodo,
  Menu,
  Moon,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Search,
  Sun,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useStudyStore } from './hooks/useStudyStore'
import type { AssignmentItem, MaterialItem, MaterialKind, ReadingStatus, Subject, ViewKey } from './types'
import { playFocusChime, playTapticTick, setFocusAmbience, setTapticSoundEnabled, type AmbienceMode } from './utils/taptic'
import { Button, LinkButton, Popover, Tabs, cascade, ease, spring } from './components/ui'
import { SubjectDockScrubber } from './components/SubjectDockScrubber'
import { CommandPalette } from './components/CommandPalette'
import { MaterialPreviewModal } from './components/MaterialPreviewModal'
import { FlashcardDeckModal } from './components/FlashcardDeckModal'
import { PomodoroDrawer, type PomodoroState } from './components/PomodoroDrawer'
import {
  AddMaterialModal,
  AssignmentFormModal,
  SubjectFormModal,
  VaultSettingsModal,
} from './components/FormsAndModals'
import { DropOverlay } from './components/DropOverlay'
import { OverviewView } from './views/OverviewView'
import { SubjectsView } from './views/SubjectsView'
import { AssignmentsView } from './views/AssignmentsView'
import { ExamGpaView } from './views/ExamGpaView'

type DialogState =
  | { type: 'search' }
  | { type: 'add-subject'; edit?: Subject }
  | { type: 'add-material'; kind?: MaterialKind }
  | { type: 'add-assignment'; edit?: AssignmentItem }
  | { type: 'preview-material'; id: string }
  | { type: 'flashcards'; subjectId: string }
  | { type: 'pomodoro' }
  | { type: 'settings' }

const NAV_ITEMS: { key: ViewKey; name: string; shortName: string; Icon: typeof House }[] = [
  { key: 'overview', name: 'Tổng quan', shortName: 'Tổng quan', Icon: House },
  { key: 'subjects', name: 'Môn học', shortName: 'Môn học', Icon: FolderKanban },
  { key: 'assignments', name: 'Bài tập & Deadline', shortName: 'Bài tập', Icon: ListTodo },
  { key: 'exams', name: 'Lịch thi & GPA', shortName: 'Thi & GPA', Icon: GraduationCap },
]

export function App() {
  const store = useStudyStore()
  const [view, setView] = useState<ViewKey>('overview')
  const [menu, setMenu] = useState<'workspace' | 'mobile'>()
  const [dialog, setDialog] = useState<DialogState>()
  const [feedback, setFeedback] = useState<{ message: string; stamp: number }>()
  const [globalDropOver, setGlobalDropOver] = useState(false)
  const [pinnedPresetStamp, setPinnedPresetStamp] = useState(0)

  const reduced = useReducedMotion()
  const headerRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const dragDepthRef = useRef(0)

  // Pomodoro state lives at root so timer keeps running across views!
  const [pomo, setPomo] = useState<PomodoroState>(() => ({
    running: false,
    mode: 'focus',
    presetMinutes: 25,
    secondsLeft: 25 * 60,
    subjectId: store.activeSubject?.id ?? store.subjects[0]?.id ?? '',
    ambience: 'off',
  }))

  const notify = useCallback((message: string) => {
    setFeedback({ message, stamp: Date.now() })
  }, [])

  // Sync theme, floating text, and Taptic sound preference
  useEffect(() => {
    document.documentElement.dataset.theme = store.settings.dark ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', store.settings.dark ? '#0a0e18' : '#f2f5fb')
    document.documentElement.dataset.floatPaused = String(store.settings.floatPaused)
    setTapticSoundEnabled(store.settings.tapticSound)
  }, [store.settings.dark, store.settings.floatPaused, store.settings.tapticSound])

  // Keep Pomodoro subject synced when none selected
  useEffect(() => {
    if (!pomo.subjectId && store.activeSubject) {
      setPomo(prev => ({ ...prev, subjectId: store.activeSubject!.id }))
    }
  }, [pomo.subjectId, store.activeSubject])

  // Pomodoro 1-second ticker
  useEffect(() => {
    if (!pomo.running) return
    const timer = window.setInterval(() => {
      setPomo(prev => {
        if (prev.secondsLeft > 1) {
          return { ...prev, secondsLeft: prev.secondsLeft - 1 }
        }
        // Finished a block!
        playFocusChime()
        if (prev.mode === 'focus') {
          const targetId = prev.subjectId || store.activeSubject?.id
          if (targetId) {
            store.logStudySession(targetId, prev.presetMinutes, `Pomodoro ${prev.presetMinutes} phút`)
          }
          notify(`Hoàn thành ${prev.presetMinutes} phút tập trung! Nghỉ giải lao nhé.`)
          const breakSec = Math.max(3, Math.round(prev.presetMinutes / 5)) * 60
          return { ...prev, running: false, mode: 'break', secondsLeft: breakSec }
        }
        notify('Hết giờ nghỉ — sẵn sàng cho phiên học tiếp theo!')
        return { ...prev, running: false, mode: 'focus', secondsLeft: prev.presetMinutes * 60 }
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [pomo.running, store, notify])

  // Clean up ambient noise on unmount
  useEffect(() => () => setFocusAmbience('off'), [])

  // Toast auto-dismiss
  useEffect(() => {
    if (!feedback) return
    const id = window.setTimeout(() => setFeedback(undefined), 3200)
    return () => window.clearTimeout(id)
  }, [feedback])

  // Global keyboard shortcuts (Ctrl+K search, Alt+Up/Down roll subjects) & outside popover close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (document.querySelector('dialog[open]')) return
        e.preventDefault()
        setMenu(undefined)
        setDialog({ type: 'search' })
      } else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        if (!store.semesterSubjects.length) return
        e.preventDefault()
        const idx = store.semesterSubjects.findIndex(s => s.id === store.activeSubjectId)
        const dir = e.key === 'ArrowDown' ? 1 : -1
        const nextIdx = Math.max(0, Math.min(store.semesterSubjects.length - 1, (idx < 0 ? 0 : idx) + dir))
        const next = store.semesterSubjects[nextIdx]
        if (next && next.id !== store.activeSubjectId) {
          playTapticTick(1)
          store.setActiveSubjectId(next.id)
        }
      } else if (e.key === 'Escape' && menu) {
        setMenu(undefined)
      }
    }
    const onOutside = (e: PointerEvent) => {
      if (e.target instanceof Node && !headerRef.current?.contains(e.target)) {
        setMenu(undefined)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onOutside)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onOutside)
    }
  }, [menu, store])

  const handleDropFiles = useCallback(
    async (files: FileList | File[], targetSubjectId: string) => {
      try {
        const added = await store.addDroppedFiles(files, targetSubjectId)
        if (added.length) {
          const sub = store.subjects.find(s => s.id === targetSubjectId)
          notify(`Đã lưu ${added.length} tệp vào môn ${sub?.shortName ?? 'đang chọn'}`)
        }
      } catch {
        notify('Không thể lưu tệp vào trình duyệt. Hãy thử tệp nhỏ hơn.')
      }
    },
    [store, notify],
  )

  // Global OS file Drag-and-Drop capture overlay
  useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      dragDepthRef.current += 1
      setGlobalDropOver(true)
    }
    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
    }
    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
      if (dragDepthRef.current === 0) setGlobalDropOver(false)
    }
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      dragDepthRef.current = 0
      setGlobalDropOver(false)
      if (e.dataTransfer?.files?.length && store.activeSubject) {
        void handleDropFiles(e.dataTransfer.files, store.activeSubject.id)
      }
    }

    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [store.activeSubject, handleDropFiles])

  const matCountBySubject = useMemo(() => {
    const map: Record<string, number> = {}
    for (const m of store.materials) map[m.subjectId] = (map[m.subjectId] ?? 0) + 1
    return map
  }, [store.materials])

  const openMaterial = (mat: MaterialItem) => {
    store.touchMaterialOpened(mat.id)
    setDialog({ type: 'preview-material', id: mat.id })
  }

  const cycleMaterialStatus = (mat: MaterialItem) => {
    const next: ReadingStatus =
      mat.status === 'unread' ? 'studying' : mat.status === 'studying' ? 'mastered' : 'unread'
    store.updateMaterial(mat.id, { status: next })
    playTapticTick(0.8)
  }

  const handleOpenAddMaterial = (kind: MaterialKind = 'file') => {
    if (!store.semesterSubjects.length) {
      notify('Hãy tạo môn học đầu tiên trước khi thêm tài liệu')
      setDialog({ type: 'add-subject' })
      return
    }
    setDialog({ type: 'add-material', kind })
  }

  const handleOpenPinnedMaterials = () => {
    const pinnedInActive = store.activeSubject
      ? store.materials.some(m => m.subjectId === store.activeSubject!.id && m.pinned)
      : false
    if (!pinnedInActive) {
      const firstSubWithPin = store.semesterSubjects.find(s =>
        store.materials.some(m => m.subjectId === s.id && m.pinned),
      )
      if (firstSubWithPin) store.setActiveSubjectId(firstSubWithPin.id)
    }
    setPinnedPresetStamp(Date.now())
    handleNavigate('subjects')
  }

  const handleNavigate = (nextView: ViewKey) => {
    setView(nextView)
    setMenu(undefined)
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
  }

  const boot = (delay: number) => ({
    initial: reduced ? (false as const) : { opacity: 0, y: 5, filter: 'blur(7px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: reduced ? 0 : 0.36, delay: reduced ? 0 : delay, ease },
  })

  const tabItems = NAV_ITEMS.map(({ key, name, shortName, Icon }) => ({
    key,
    label: (
      <>
        <Icon size={15} />
        <span className="nav-label-full">{name}</span>
        <span className="nav-label-short">{shortName}</span>
      </>
    ),
  }))

  const pomoTimeLabel = `${String(Math.floor(pomo.secondsLeft / 60)).padStart(2, '0')}:${String(pomo.secondsLeft % 60).padStart(2, '0')}`
  const previewMat =
    dialog?.type === 'preview-material'
      ? store.materials.find(m => m.id === dialog.id)
      : undefined
  const flashcardSubject =
    dialog?.type === 'flashcards'
      ? store.subjects.find(s => s.id === dialog.subjectId)
      : undefined

  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={e => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Chuyển tới nội dung chính
      </a>

      {/* Exact giahuydevtrai.online Dual-Row Sticky Glass Chrome */}
      <motion.header className="chrome" ref={headerRef} {...boot(0)}>
        <div className="chrome-top">
          <div className="chrome-identity">
            <motion.button
              type="button"
              className="brand border-0 bg-transparent p-0 text-inherit"
              aria-label="Gia Huy Study Vault, trang chủ"
              onClick={() => handleNavigate('overview')}
              {...boot(0.04)}
            >
              <motion.span
                className="brand-mark"
                initial={reduced ? false : { rotate: -18, scale: 0.7 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={spring}
              >
                <BookMarked size={19} aria-hidden />
              </motion.span>
              <span>
                Gia Huy <i>Study</i>
              </span>
            </motion.button>

            <motion.div className="menu-anchor workspace" {...boot(0.08)}>
              <Button
                variant="quiet"
                className="workspace-toggle"
                aria-expanded={menu === 'workspace'}
                onClick={() => setMenu(prev => (prev === 'workspace' ? undefined : 'workspace'))}
              >
                <span className="workspace-icon">
                  <BookOpen size={14} />
                </span>
                <span>{store.activeSemester.name}</span>
                <ChevronDown size={13} />
              </Button>

              <Popover label="Tùy chọn không gian học" open={menu === 'workspace'}>
                <span className="popover-label">Học kỳ & Dữ liệu</span>
                <Button
                  variant="quiet"
                  onClick={() => {
                    setMenu(undefined)
                    setDialog({ type: 'settings' })
                  }}
                >
                  <HardDrive size={15} /> Học kỳ & Sao lưu JSON
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => {
                    setMenu(undefined)
                    setDialog({ type: 'add-subject' })
                  }}
                >
                  <Plus size={15} /> Thêm môn học mới
                </Button>

                <div className="popover-sep" />
                <span className="popover-label">Trải nghiệm iOS & Giao diện</span>
                <Button
                  variant="quiet"
                  onClick={() => store.updateSettings({ dark: !store.settings.dark })}
                >
                  {store.settings.dark ? <Sun size={15} /> : <Moon size={15} />}
                  {store.settings.dark ? 'Chuyển giao diện Sáng' : 'Chuyển giao diện Tối Navy'}
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => {
                    const next = !store.settings.tapticSound
                    store.updateSettings({ tapticSound: next })
                    if (next) {
                      setTapticSoundEnabled(true)
                      playTapticTick(1)
                    }
                  }}
                >
                  {store.settings.tapticSound ? <Volume2 size={15} /> : <VolumeX size={15} />}
                  {store.settings.tapticSound ? 'Âm Taptic iPhone: Bật' : 'Âm Taptic iPhone: Tắt'}
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => store.updateSettings({ iosPointer: !store.settings.iosPointer })}
                >
                  <MousePointerClick size={15} />
                  {store.settings.iosPointer ? 'Con trỏ từ tính iPadOS: Bật' : 'Con trỏ từ tính iPadOS: Tắt'}
                </Button>
                {!reduced && (
                  <Button
                    variant="quiet"
                    onClick={() => store.updateSettings({ floatPaused: !store.settings.floatPaused })}
                  >
                    {store.settings.floatPaused ? <Play size={15} /> : <Pause size={15} />}
                    {store.settings.floatPaused ? 'Bật chữ bay bổng' : 'Tạm dừng chữ bay'}
                  </Button>
                )}

                <div className="popover-sep" />
                <LinkButton variant="quiet" href="https://giahuydevtrai.online/" target="_blank" rel="noopener noreferrer">
                  giahuydevtrai.online <ArrowUpRight size={13} />
                </LinkButton>
              </Popover>
            </motion.div>
          </div>

          <motion.div className="chrome-search-wrap" {...boot(0.12)}>
            <Button
              variant="quiet"
              className="chrome-search"
              onClick={() => {
                setMenu(undefined)
                setDialog({ type: 'search' })
              }}
              aria-label="Tìm kiếm toàn bộ kho học tập"
            >
              <Search size={16} />
              <span>Tìm môn học, slide PDF, ghi chú, bài tập…</span>
              <kbd>
                <Command size={11} /> K
              </kbd>
            </Button>
          </motion.div>

          <motion.div className="chrome-tools" {...boot(0.16)}>
            <Button
              variant="quiet"
              onClick={() => setDialog({ type: 'pomodoro' })}
              aria-label="Mở đồng hồ Pomodoro"
              title="Đồng hồ Pomodoro"
            >
              <Timer size={16} />
              <span className="hidden sm:inline font-mono text-xs">
                {pomo.running ? pomoTimeLabel : 'Focus'}
              </span>
            </Button>

            <Button
              variant="primary"
              className="chrome-quick-add"
              onClick={() => handleOpenAddMaterial('file')}
            >
              <Plus size={16} />
              <span>Lưu bài</span>
            </Button>

            <div className="menu-anchor mobile-menu">
              <Button
                variant="icon"
                aria-label="Mở menu"
                aria-expanded={menu === 'mobile'}
                onClick={() => setMenu(prev => (prev === 'mobile' ? undefined : 'mobile'))}
              >
                <Menu size={18} />
              </Button>
              <Popover label="Menu di động" open={menu === 'mobile'} alignRight>
                {NAV_ITEMS.map(({ key, name, Icon }) => (
                  <Button key={key} variant="quiet" onClick={() => handleNavigate(key)}>
                    <Icon size={15} /> {name}
                  </Button>
                ))}
                <div className="popover-sep" />
                <Button
                  variant="quiet"
                  onClick={() => {
                    setMenu(undefined)
                    setDialog({ type: 'settings' })
                  }}
                >
                  <HardDrive size={15} /> Học kỳ & Sao lưu
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => store.updateSettings({ dark: !store.settings.dark })}
                >
                  {store.settings.dark ? <Sun size={15} /> : <Moon size={15} />}
                  {store.settings.dark ? 'Giao diện Sáng' : 'Giao diện Tối'}
                </Button>
              </Popover>
            </div>
          </motion.div>
        </div>

        <motion.div className="chrome-bottom" {...boot(0.2)}>
          <Tabs<ViewKey> value={view} items={tabItems} onChange={handleNavigate} />

          <motion.button
            type="button"
            className={`workspace-status ${pomo.running ? 'is-running' : ''}`}
            onClick={() => setDialog({ type: pomo.running ? 'pomodoro' : 'settings' })}
            {...boot(0.24)}
          >
            <span className="status-dot" aria-hidden />
            <span className="workspace-status-label">
              {pomo.running
                ? `Đang tập trung ${pomoTimeLabel}`
                : `${store.activeSemester.name} · ${store.semesterSubjects.length} môn`}
            </span>
            <ArrowUpRight size={12} />
          </motion.button>
        </motion.div>
      </motion.header>

      {/* Main Content Stage */}
      <main id="main" ref={mainRef} tabIndex={-1} className="app-main">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            className="page-view"
            variants={cascade}
            initial={reduced ? false : 'hidden'}
            animate="visible"
            exit={
              reduced
                ? { opacity: 1, transition: { duration: 0 } }
                : { opacity: 0, y: -8, scale: 0.99, filter: 'blur(8px)', transition: { duration: 0.14, ease: 'easeOut' } }
            }
          >
            {view === 'overview' && (
              <OverviewView
                semester={store.activeSemester}
                subjects={store.semesterSubjects}
                activeSubject={store.activeSubject}
                materials={store.materials}
                assignments={store.assignments}
                flashcards={store.flashcards}
                sessions={store.sessions}
                tapticEnabled={store.settings.tapticSound}
                iosPointerEnabled={store.settings.iosPointer}
                onToggleTaptic={() => store.updateSettings({ tapticSound: !store.settings.tapticSound })}
                onSelectSubject={store.setActiveSubjectId}
                onNavigate={handleNavigate}
                onOpenSearch={() => setDialog({ type: 'search' })}
                onOpenAddMaterial={kind => handleOpenAddMaterial(kind)}
                onOpenAddSubject={() => setDialog({ type: 'add-subject' })}
                onOpenAddAssignment={() => setDialog({ type: 'add-assignment' })}
                onOpenMaterial={openMaterial}
                onOpenPinnedMaterials={handleOpenPinnedMaterials}
                onOpenFlashcards={subjectId => setDialog({ type: 'flashcards', subjectId })}
                onOpenPomodoro={() => setDialog({ type: 'pomodoro' })}
                onDropFiles={(files, subId) => void handleDropFiles(files, subId)}
              />
            )}

            {view === 'subjects' && (
              <SubjectsView
                subjects={store.semesterSubjects}
                activeSubject={store.activeSubject}
                materials={store.materials}
                assignments={store.assignments}
                flashcards={store.flashcards}
                tapticEnabled={store.settings.tapticSound}
                iosPointerEnabled={store.settings.iosPointer}
                pinnedPresetStamp={pinnedPresetStamp}
                onToggleTaptic={() => store.updateSettings({ tapticSound: !store.settings.tapticSound })}
                onSelectSubject={store.setActiveSubjectId}
                onOpenAddSubject={() => setDialog({ type: 'add-subject' })}
                onEditSubject={sub => setDialog({ type: 'add-subject', edit: sub })}
                onOpenAddMaterial={kind => setDialog({ type: 'add-material', kind })}
                onOpenMaterial={openMaterial}
                onTogglePin={mat => {
                  store.updateMaterial(mat.id, { pinned: !mat.pinned })
                  notify(mat.pinned ? 'Đã bỏ ghim tài liệu' : 'Đã ghim tài liệu lên đầu')
                }}
                onCycleStatus={cycleMaterialStatus}
                onDeleteMaterial={mat => {
                  store.deleteMaterial(mat.id)
                  notify(`Đã xóa “${mat.title}”`)
                }}
                onOpenFlashcards={subjectId => setDialog({ type: 'flashcards', subjectId })}
                onDropFiles={(files, subId) => void handleDropFiles(files, subId)}
              />
            )}

            {view === 'assignments' && (
              <AssignmentsView
                subjects={store.semesterSubjects}
                activeSubjectId={store.activeSubjectId}
                assignments={store.assignments}
                onSelectSubject={store.setActiveSubjectId}
                onOpenAdd={() => setDialog({ type: 'add-assignment' })}
                onQuickAdd={(title, subjectId, dueDate) => {
                  store.addAssignment({
                    title,
                    subjectId,
                    type: 'BTVN',
                    dueDate,
                    dueTime: '23:59',
                    status: 'todo',
                    priority: 'medium',
                    notes: '',
                    subtasks: [],
                  })
                  notify(`Đã thêm bài tập “${title}”`)
                }}
                onEdit={item => setDialog({ type: 'add-assignment', edit: item })}
                onUpdate={store.updateAssignment}
                onDelete={item => {
                  store.deleteAssignment(item.id)
                  notify(`Đã xóa bài tập “${item.title}”`)
                }}
              />
            )}

            {view === 'exams' && (
              <ExamGpaView
                subjects={store.semesterSubjects}
                activeSubjectId={store.activeSubjectId}
                flashcards={store.flashcards}
                sessions={store.sessions}
                onUpdateSubject={store.updateSubject}
                onEditSubject={sub => setDialog({ type: 'add-subject', edit: sub })}
                onSelectSubject={store.setActiveSubjectId}
                onNavigate={handleNavigate}
                onOpenFlashcards={subjectId => setDialog({ type: 'flashcards', subjectId })}
                onOpenPomodoro={() => setDialog({ type: 'pomodoro' })}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer matching giahuydevtrai.online */}
      <footer className="app-footer">
        <span>
          © {new Date().getFullYear()} <strong>Gia Huy · Study Vault</strong> — Không gian học tập sinh viên
        </span>
        <div>
          <button type="button" onClick={() => setDialog({ type: 'search' })}>
            Tìm nhanh (Ctrl K)
          </button>
          <button type="button" onClick={() => setDialog({ type: 'pomodoro' })}>
            Pomodoro
          </button>
          <button type="button" onClick={() => setDialog({ type: 'settings' })}>
            Sao lưu dữ liệu
          </button>
          <a href="https://giahuydevtrai.online/" target="_blank" rel="noopener noreferrer">
            giahuydevtrai.online <ArrowUpRight size={12} />
          </a>
        </div>
      </footer>

      {/* Always-Ready Floating iOS Bottom Subject Scrubber Dock */}
      <SubjectDockScrubber
        subjects={store.semesterSubjects}
        activeSubjectId={store.activeSubjectId}
        materialCountBySubject={matCountBySubject}
        onSelect={store.setActiveSubjectId}
        onOpenVault={id => {
          store.setActiveSubjectId(id)
          handleNavigate('subjects')
        }}
        onQuickAddMaterial={() => handleOpenAddMaterial('file')}
      />

      {/* Global OS Drag-and-Drop Overlay */}
      <DropOverlay visible={globalDropOver} activeSubject={store.activeSubject} />

      {/* Modals & Drawers */}
      {dialog?.type === 'search' && (
        <CommandPalette
          subjects={store.semesterSubjects}
          materials={store.materials}
          assignments={store.assignments}
          onClose={() => setDialog(undefined)}
          onSelectSubject={store.setActiveSubjectId}
          onNavigate={handleNavigate}
          onOpenMaterial={openMaterial}
          onOpenAddMaterial={kind => setDialog({ type: 'add-material', kind })}
          onOpenAddSubject={() => setDialog({ type: 'add-subject' })}
          onOpenAddAssignment={() => setDialog({ type: 'add-assignment' })}
          onOpenFlashcards={subjectId => setDialog({ type: 'flashcards', subjectId })}
          onOpenPomodoro={() => setDialog({ type: 'pomodoro' })}
        />
      )}

      {previewMat && (
        <MaterialPreviewModal
          material={previewMat}
          subject={store.subjects.find(s => s.id === previewMat.subjectId)}
          onClose={() => setDialog(undefined)}
          onUpdate={store.updateMaterial}
          onReplaceFile={store.replaceMaterialFile}
          onToast={notify}
        />
      )}

      {flashcardSubject && (
        <FlashcardDeckModal
          subject={flashcardSubject}
          cards={store.flashcards.filter(f => f.subjectId === flashcardSubject.id)}
          onClose={() => setDialog(undefined)}
          onReview={store.reviewFlashcard}
          onAdd={(subId, front, back) => {
            store.addFlashcard(subId, front, back)
            notify('Đã tạo thẻ Flashcard mới')
          }}
          onUpdate={(id, front, back) => {
            store.updateFlashcard(id, front, back)
            notify('Đã cập nhật thẻ Flashcard')
          }}
          onDelete={id => {
            store.deleteFlashcard(id)
            notify('Đã xóa thẻ Flashcard')
          }}
        />
      )}

      {dialog?.type === 'pomodoro' && (
        <PomodoroDrawer
          state={pomo}
          subjects={store.semesterSubjects}
          onClose={() => setDialog(undefined)}
          onToggleRun={() => setPomo(prev => ({ ...prev, running: !prev.running }))}
          onReset={() =>
            setPomo(prev => ({
              ...prev,
              running: false,
              mode: 'focus',
              secondsLeft: prev.presetMinutes * 60,
            }))
          }
          onSkipPhase={() =>
            setPomo(prev => {
              const nextMode = prev.mode === 'focus' ? 'break' : 'focus'
              const nextSec =
                nextMode === 'focus'
                  ? prev.presetMinutes * 60
                  : Math.max(3, Math.round(prev.presetMinutes / 5)) * 60
              return { ...prev, running: false, mode: nextMode, secondsLeft: nextSec }
            })
          }
          onChangePreset={min =>
            setPomo(prev => ({
              ...prev,
              running: false,
              mode: 'focus',
              presetMinutes: min,
              secondsLeft: min * 60,
            }))
          }
          onChangeSubject={subjectId => setPomo(prev => ({ ...prev, subjectId }))}
          onChangeAmbience={(mode: AmbienceMode) => {
            setFocusAmbience(mode)
            setPomo(prev => ({ ...prev, ambience: mode }))
          }}
        />
      )}

      {dialog?.type === 'add-subject' && (
        <SubjectFormModal
          semesterId={store.activeSemester.id}
          initial={dialog.edit}
          onClose={() => setDialog(undefined)}
          onSave={data => {
            if (dialog.edit) {
              store.updateSubject(dialog.edit.id, data)
              notify(`Đã cập nhật môn ${data.shortName}`)
            } else {
              store.addSubject(data)
              notify(`Đã thêm môn ${data.shortName}`)
            }
          }}
          onDelete={
            dialog.edit
              ? id => {
                  store.deleteSubject(id)
                  notify('Đã xóa môn học và các tài liệu liên quan')
                }
              : undefined
          }
        />
      )}

      {dialog?.type === 'add-material' && (
        <AddMaterialModal
          subjects={store.semesterSubjects}
          defaultSubjectId={store.activeSubjectId}
          defaultKind={dialog.kind}
          onClose={() => setDialog(undefined)}
          onSave={async (input, file) => {
            await store.addMaterial(input, file)
            notify(`Đã lưu “${input.title}” vào kho`)
          }}
        />
      )}

      {dialog?.type === 'add-assignment' && (
        <AssignmentFormModal
          subjects={store.semesterSubjects}
          defaultSubjectId={store.activeSubjectId}
          initial={dialog.edit}
          onClose={() => setDialog(undefined)}
          onSave={data => {
            if (dialog.edit) {
              store.updateAssignment(dialog.edit.id, data)
              notify(`Đã cập nhật “${data.title}”`)
            } else {
              store.addAssignment(data)
              notify(`Đã tạo deadline “${data.title}”`)
            }
          }}
        />
      )}

      {dialog?.type === 'settings' && (
        <VaultSettingsModal
          semesters={store.semesters}
          activeSemesterId={store.activeSemester.id}
          onClose={() => setDialog(undefined)}
          onSwitchSemester={id => {
            store.updateSettings({ activeSemesterId: id })
            notify('Đã chuyển học kỳ')
          }}
          onAddSemester={(name, year) => {
            store.addSemester(name, year)
            notify(`Đã tạo ${name} (${year})`)
          }}
          onExportBackup={store.exportBackup}
          onImportBackup={backup => {
            store.importBackup(backup)
            notify('Đã khôi phục dữ liệu từ bản sao lưu JSON')
          }}
          onResetDemo={() => {
            store.resetDemoData()
            notify('Đã khôi phục dữ liệu môn học mẫu')
          }}
          onToast={notify}
        />
      )}

      {/* Toast Notification Slot */}
      <div className="toast-slot" role="status">
        <AnimatePresence>
          {feedback && (
            <motion.div
              className="toast"
              key={feedback.stamp}
              initial={reduced ? false : { y: 12, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: 6 }}
            >
              <Check size={16} />
              {feedback.message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
