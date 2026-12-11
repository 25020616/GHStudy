import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  SEED_ASSIGNMENTS,
  SEED_FLASHCARDS,
  SEED_MATERIALS,
  SEED_SEMESTERS,
  SEED_SESSIONS,
  SEED_SUBJECTS,
} from '../data/seedData'
import type {
  AppSettings,
  AssignmentItem,
  FlashcardItem,
  MaterialItem,
  Semester,
  StudySession,
  StudyVaultBackup,
  Subject,
} from '../types'
import { deleteFileBlob, saveFileBlob } from '../utils/fileVault'
import { guessMaterialCategoryFromFile, safeHttpUrl } from '../utils/text'

const STORAGE_KEY = 'giahuy.studyvault.v1'
const SETTINGS_KEY = 'giahuy.studyvault.settings.v1'

interface PersistedState {
  semesters: Semester[]
  subjects: Subject[]
  materials: MaterialItem[]
  assignments: AssignmentItem[]
  flashcards: FlashcardItem[]
  sessions: StudySession[]
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      if (Array.isArray(parsed.subjects) && Array.isArray(parsed.semesters)) {
        return {
          semesters: parsed.semesters.length ? parsed.semesters : SEED_SEMESTERS,
          subjects: parsed.subjects,
          materials: Array.isArray(parsed.materials) ? parsed.materials : [],
          assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
          flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        }
      }
    }
  } catch {
    // fallback to seed
  }
  return {
    semesters: SEED_SEMESTERS,
    subjects: SEED_SUBJECTS,
    materials: SEED_MATERIALS,
    assignments: SEED_ASSIGNMENTS,
    flashcards: SEED_FLASHCARDS,
    sessions: SEED_SESSIONS,
  }
}

function loadSettings(defaultSemId: string): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>
      return {
        dark: parsed.dark ?? true,
        floatPaused: parsed.floatPaused ?? false,
        tapticSound: parsed.tapticSound ?? true,
        iosPointer: parsed.iosPointer ?? true,
        activeSemesterId: parsed.activeSemesterId || defaultSemId,
      }
    }
  } catch {
    // ignore
  }
  return {
    dark: true,
    floatPaused: false,
    tapticSound: true,
    iosPointer: true,
    activeSemesterId: defaultSemId,
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function useStudyStore() {
  const [state, setState] = useState<PersistedState>(loadState)
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadSettings(state.semesters[0]?.id ?? 'sem-2627-1'),
  )
  const [activeSubjectId, setActiveSubjectId] = useState<string>(() => {
    const inSem = state.subjects.filter(s => s.semesterId === settings.activeSemesterId)
    return inSem[0]?.id ?? state.subjects[0]?.id ?? ''
  })

  // Persist data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota
    }
  }, [state])

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // ignore
    }
  }, [settings])

  const semesterSubjects = useMemo(() => {
    return state.subjects.filter(s => s.semesterId === settings.activeSemesterId)
  }, [state.subjects, settings.activeSemesterId])

  // Ensure activeSubjectId stays valid when semester changes
  useEffect(() => {
    if (!semesterSubjects.length) return
    if (!semesterSubjects.some(s => s.id === activeSubjectId)) {
      setActiveSubjectId(semesterSubjects[0].id)
    }
  }, [semesterSubjects, activeSubjectId])

  const activeSubject = useMemo(
    () => semesterSubjects.find(s => s.id === activeSubjectId) ?? semesterSubjects[0] ?? null,
    [semesterSubjects, activeSubjectId],
  )

  const activeSemester = useMemo(
    () => state.semesters.find(s => s.id === settings.activeSemesterId) ?? state.semesters[0],
    [state.semesters, settings.activeSemesterId],
  )

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...patch }))
  }, [])

  // ── Semesters ──
  const addSemester = useCallback((name: string, academicYear: string) => {
    const sem: Semester = { id: uid('sem'), name: name.trim(), academicYear: academicYear.trim() }
    setState(prev => ({ ...prev, semesters: [sem, ...prev.semesters] }))
    setSettings(prev => ({ ...prev, activeSemesterId: sem.id }))
    return sem
  }, [])

  // ── Subjects ──
  const addSubject = useCallback((input: Omit<Subject, 'id' | 'createdAt'>) => {
    const sub: Subject = { ...input, id: uid('sub'), createdAt: Date.now() }
    setState(prev => ({ ...prev, subjects: [...prev.subjects, sub] }))
    setActiveSubjectId(sub.id)
    return sub
  }, [])

  const updateSubject = useCallback((id: string, patch: Partial<Subject>) => {
    setState(prev => ({
      ...prev,
      subjects: prev.subjects.map(s => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }, [])

  const deleteSubject = useCallback((id: string) => {
    setState(prev => {
      const removedMats = prev.materials.filter(m => m.subjectId === id)
      removedMats.forEach(m => {
        if (m.blobId) void deleteFileBlob(m.blobId)
      })
      return {
        ...prev,
        subjects: prev.subjects.filter(s => s.id !== id),
        materials: prev.materials.filter(m => m.subjectId !== id),
        assignments: prev.assignments.filter(a => a.subjectId !== id),
        flashcards: prev.flashcards.filter(f => f.subjectId !== id),
      }
    })
  }, [])

  // ── Materials ──
  const addMaterial = useCallback(
    async (
      input: Omit<MaterialItem, 'id' | 'createdAt' | 'updatedAt' | 'blobId'>,
      file?: File,
    ) => {
      const id = uid('mat')
      let blobId: string | undefined
      if (file) {
        blobId = uid('blob')
        await saveFileBlob(blobId, file)
      }
      const now = Date.now()
      const item: MaterialItem = {
        ...input,
        id,
        blobId,
        fileName: file ? file.name : input.fileName,
        fileType: file ? file.type : input.fileType,
        fileSize: file ? file.size : input.fileSize,
        createdAt: now,
        updatedAt: now,
      }
      setState(prev => ({ ...prev, materials: [item, ...prev.materials] }))
      return item
    },
    [],
  )

  const addDroppedFiles = useCallback(
    async (files: FileList | File[], targetSubjectId: string) => {
      const arr = Array.from(files)
      const created: MaterialItem[] = []
      for (const file of arr) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
        const category = guessMaterialCategoryFromFile(file.name)
        const item = await addMaterial(
          {
            subjectId: targetSubjectId,
            title: cleanTitle || file.name,
            category,
            kind: 'file',
            status: 'unread',
            pinned: false,
            tags: ['Tải lên'],
            summary: `Tệp ${file.name} được tải lên và lưu trực tiếp trong trình duyệt.`,
          },
          file,
        )
        created.push(item)
      }
      return created
    },
    [addMaterial],
  )

  const updateMaterial = useCallback((id: string, patch: Partial<MaterialItem>) => {
    setState(prev => ({
      ...prev,
      materials: prev.materials.map(m =>
        m.id === id ? { ...m, ...patch, updatedAt: Date.now() } : m,
      ),
    }))
  }, [])

  const replaceMaterialFile = useCallback(async (id: string, file: File) => {
    const newBlobId = uid('blob')
    await saveFileBlob(newBlobId, file)
    setState(prev => {
      const old = prev.materials.find(m => m.id === id)
      if (old?.blobId) void deleteFileBlob(old.blobId)
      return {
        ...prev,
        materials: prev.materials.map(m =>
          m.id === id
            ? {
                ...m,
                blobId: newBlobId,
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                updatedAt: Date.now(),
              }
            : m,
        ),
      }
    })
  }, [])

  const touchMaterialOpened = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      materials: prev.materials.map(m =>
        m.id === id ? { ...m, lastOpenedAt: Date.now() } : m,
      ),
    }))
  }, [])

  const deleteMaterial = useCallback((id: string) => {
    setState(prev => {
      const found = prev.materials.find(m => m.id === id)
      if (found?.blobId) void deleteFileBlob(found.blobId)
      return { ...prev, materials: prev.materials.filter(m => m.id !== id) }
    })
  }, [])

  // ── Assignments ──
  const addAssignment = useCallback((input: Omit<AssignmentItem, 'id' | 'createdAt'>) => {
    const item: AssignmentItem = { ...input, id: uid('asg'), createdAt: Date.now() }
    setState(prev => ({ ...prev, assignments: [item, ...prev.assignments] }))
    return item
  }, [])

  const updateAssignment = useCallback((id: string, patch: Partial<AssignmentItem>) => {
    setState(prev => ({
      ...prev,
      assignments: prev.assignments.map(a => (a.id === id ? { ...a, ...patch } : a)),
    }))
  }, [])

  const deleteAssignment = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      assignments: prev.assignments.filter(a => a.id !== id),
    }))
  }, [])

  // ── Flashcards ──
  const addFlashcard = useCallback((subjectId: string, front: string, back: string) => {
    const card: FlashcardItem = {
      id: uid('fc'),
      subjectId,
      front: front.trim(),
      back: back.trim(),
      confidence: 'new',
      reviewCount: 0,
      createdAt: Date.now(),
    }
    setState(prev => ({ ...prev, flashcards: [card, ...prev.flashcards] }))
    return card
  }, [])

  const reviewFlashcard = useCallback((id: string, confidence: 'again' | 'good' | 'easy') => {
    setState(prev => ({
      ...prev,
      flashcards: prev.flashcards.map(f =>
        f.id === id
          ? { ...f, confidence, reviewCount: f.reviewCount + 1, lastReviewedAt: Date.now() }
          : f,
      ),
    }))
  }, [])

  const updateFlashcard = useCallback((id: string, front: string, back: string) => {
    setState(prev => ({
      ...prev,
      flashcards: prev.flashcards.map(f =>
        f.id === id ? { ...f, front: front.trim(), back: back.trim() } : f,
      ),
    }))
  }, [])

  const deleteFlashcard = useCallback((id: string) => {
    setState(prev => ({ ...prev, flashcards: prev.flashcards.filter(f => f.id !== id) }))
  }, [])

  // ── Study Sessions ──
  const logStudySession = useCallback((subjectId: string, minutes: number, label: string) => {
    const ses: StudySession = {
      id: uid('ses'),
      subjectId,
      minutes,
      completedAt: Date.now(),
      label,
    }
    setState(prev => ({ ...prev, sessions: [ses, ...prev.sessions] }))
    return ses
  }, [])

  // ── Backup / Restore / Reset ──
  const exportBackup = useCallback((): StudyVaultBackup => {
    return {
      version: 1,
      exportedAt: Date.now(),
      ...state,
    }
  }, [state])

  const importBackup = useCallback((backup: StudyVaultBackup) => {
    if (!backup || !Array.isArray(backup.subjects) || !Array.isArray(backup.semesters)) {
      throw new Error('File sao lưu không hợp lệ.')
    }
    setState({
      semesters: backup.semesters,
      subjects: backup.subjects,
      materials: (backup.materials ?? []).map(item => (
        item.url ? { ...item, url: safeHttpUrl(item.url) } : item
      )),
      assignments: backup.assignments ?? [],
      flashcards: backup.flashcards ?? [],
      sessions: backup.sessions ?? [],
    })
    if (backup.semesters[0]) {
      setSettings(prev => ({ ...prev, activeSemesterId: backup.semesters[0].id }))
    }
  }, [])

  const resetDemoData = useCallback(() => {
    setState({
      semesters: SEED_SEMESTERS,
      subjects: SEED_SUBJECTS,
      materials: SEED_MATERIALS,
      assignments: SEED_ASSIGNMENTS,
      flashcards: SEED_FLASHCARDS,
      sessions: SEED_SESSIONS,
    })
    setSettings(prev => ({ ...prev, activeSemesterId: SEED_SEMESTERS[0].id }))
    setActiveSubjectId(SEED_SUBJECTS[0].id)
  }, [])

  return {
    ...state,
    settings,
    activeSemester,
    semesterSubjects,
    activeSubject,
    activeSubjectId,
    setActiveSubjectId,
    updateSettings,
    addSemester,
    addSubject,
    updateSubject,
    deleteSubject,
    addMaterial,
    addDroppedFiles,
    updateMaterial,
    replaceMaterialFile,
    touchMaterialOpened,
    deleteMaterial,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    addFlashcard,
    updateFlashcard,
    reviewFlashcard,
    deleteFlashcard,
    logStudySession,
    exportBackup,
    importBackup,
    resetDemoData,
  }
}
