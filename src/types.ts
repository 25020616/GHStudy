export type ViewKey = 'overview' | 'subjects' | 'assignments' | 'exams'

export type MaterialCategory =
  | 'slide'
  | 'textbook'
  | 'exercise'
  | 'exam'
  | 'note'
  | 'link'

export type ReadingStatus = 'unread' | 'studying' | 'mastered'

export type MaterialKind = 'file' | 'note' | 'link'

export type SubjectColor =
  | 'blue'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'cyan'

export type SubjectIconKey =
  | 'cpu'
  | 'sigma'
  | 'code'
  | 'network'
  | 'database'
  | 'book'
  | 'flask'
  | 'compass'
  | 'terminal'
  | 'sparkles'

export interface GradeWeights {
  attendance: number // e.g. 10
  midterm: number    // e.g. 30
  final: number      // e.g. 60
}

export interface GradeScores {
  attendance: number | null
  midterm: number | null
  final: number | null
}

export interface Subject {
  id: string
  semesterId: string
  code: string
  name: string
  shortName: string
  credits: number
  lecturer: string
  room: string
  schedule: string
  color: SubjectColor
  icon: SubjectIconKey
  description: string
  midtermDate?: string // YYYY-MM-DD
  finalDate?: string   // YYYY-MM-DD
  weights: GradeWeights
  scores: GradeScores
  pinned?: boolean
  createdAt: number
}

export interface MaterialItem {
  id: string
  subjectId: string
  title: string
  category: MaterialCategory
  kind: MaterialKind
  status: ReadingStatus
  pinned: boolean
  tags: string[]
  summary: string
  // For 'note'
  content?: string
  // For 'link'
  url?: string
  // For 'file' (stored in IndexedDB via blobId)
  fileName?: string
  fileType?: string
  fileSize?: number
  blobId?: string
  // Demo inline content fallback for seed files without binary blob
  previewText?: string
  createdAt: number
  updatedAt: number
  lastOpenedAt?: number
}

export type AssignmentStatus = 'todo' | 'doing' | 'done'
export type AssignmentPriority = 'low' | 'medium' | 'high'

export interface SubtaskItem {
  id: string
  text: string
  done: boolean
}

export interface AssignmentItem {
  id: string
  subjectId: string
  title: string
  type: 'BTVN' | 'Lab' | 'Đồ án' | 'Báo cáo' | 'Quiz'
  dueDate: string // YYYY-MM-DD
  dueTime?: string // HH:mm
  status: AssignmentStatus
  priority: AssignmentPriority
  notes: string
  weightPct?: number
  subtasks: SubtaskItem[]
  createdAt: number
}

export interface FlashcardItem {
  id: string
  subjectId: string
  front: string
  back: string
  confidence: 'new' | 'again' | 'good' | 'easy'
  reviewCount: number
  lastReviewedAt?: number
  createdAt: number
}

export interface StudySession {
  id: string
  subjectId: string
  minutes: number
  completedAt: number
  label: string
}

export interface Semester {
  id: string
  name: string
  academicYear: string
  isCurrent?: boolean
}

export interface AppSettings {
  dark: boolean
  floatPaused: boolean
  tapticSound: boolean
  iosPointer: boolean
  activeSemesterId: string
}

export interface StudyVaultBackup {
  version: number
  exportedAt: number
  semesters: Semester[]
  subjects: Subject[]
  materials: MaterialItem[]
  assignments: AssignmentItem[]
  flashcards: FlashcardItem[]
  sessions: StudySession[]
}
