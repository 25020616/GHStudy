import type { Subject } from '../types'

export interface GradeConversion {
  score10: number
  letter: string
  gpa4: number
  classification: string
  tone: 'emerald' | 'blue' | 'amber' | 'rose'
}

/**
 * Standard Vietnamese University / VNU-UET 10 -> Letter -> 4.0 conversion scale
 */
export function convertScore10(rawScore: number): GradeConversion {
  const score10 = Math.round(Math.min(10, Math.max(0, rawScore)) * 10) / 10
  if (score10 >= 9.0) return { score10, letter: 'A+', gpa4: 4.0, classification: 'Xuất sắc', tone: 'emerald' }
  if (score10 >= 8.5) return { score10, letter: 'A', gpa4: 4.0, classification: 'Giỏi', tone: 'emerald' }
  if (score10 >= 8.0) return { score10, letter: 'B+', gpa4: 3.5, classification: 'Khá giỏi', tone: 'blue' }
  if (score10 >= 7.0) return { score10, letter: 'B', gpa4: 3.0, classification: 'Khá', tone: 'blue' }
  if (score10 >= 6.5) return { score10, letter: 'C+', gpa4: 2.5, classification: 'TB Khá', tone: 'amber' }
  if (score10 >= 5.5) return { score10, letter: 'C', gpa4: 2.0, classification: 'Trung bình', tone: 'amber' }
  if (score10 >= 5.0) return { score10, letter: 'D+', gpa4: 1.5, classification: 'TB Yếu', tone: 'amber' }
  if (score10 >= 4.0) return { score10, letter: 'D', gpa4: 1.0, classification: 'Đạt tối thiểu', tone: 'rose' }
  return { score10, letter: 'F', gpa4: 0.0, classification: 'Học lại', tone: 'rose' }
}

export function computeSubjectScore(subject: Subject): {
  total10: number | null
  partial10: number
  completedWeight: number
  conversion: GradeConversion | null
} {
  const { weights, scores } = subject
  const weightSum = weights.attendance + weights.midterm + weights.final
  if (weightSum <= 0) return { total10: null, partial10: 0, completedWeight: 0, conversion: null }

  let partial = 0
  let completedWeight = 0

  if (scores.attendance !== null) {
    partial += scores.attendance * (weights.attendance / weightSum)
    completedWeight += weights.attendance
  }
  if (scores.midterm !== null) {
    partial += scores.midterm * (weights.midterm / weightSum)
    completedWeight += weights.midterm
  }
  if (scores.final !== null) {
    partial += scores.final * (weights.final / weightSum)
    completedWeight += weights.final
  }

  const allFilled = scores.attendance !== null && scores.midterm !== null && scores.final !== null
  const total10 = allFilled ? Math.round(partial * 100) / 100 : null

  return {
    total10,
    partial10: Math.round(partial * 100) / 100,
    completedWeight: Math.round((completedWeight / weightSum) * 100),
    conversion: total10 !== null ? convertScore10(total10) : null,
  }
}

/**
 * Computes what Final Exam score (out of 10) the student needs to achieve a target 10-point threshold (e.g. 8.5 for A, 8.0 for B+, 7.0 for B)
 */
export function neededFinalScore(subject: Subject, targetScore10: number): number | null {
  const { weights, scores } = subject
  const weightSum = weights.attendance + weights.midterm + weights.final
  if (weightSum <= 0 || weights.final <= 0) return null

  const att = scores.attendance ?? 9.5 // optimistic default if not entered yet
  const mid = scores.midterm ?? 8.0
  const current = att * (weights.attendance / weightSum) + mid * (weights.midterm / weightSum)
  const finalRatio = weights.final / weightSum
  const needed = (targetScore10 - current) / finalRatio
  return Math.round(needed * 100) / 100
}

export function computeSemesterGPA(subjects: Subject[]): {
  gpa4: number | null
  gpa10: number | null
  gradedCredits: number
  totalCredits: number
} {
  let totalCredits = 0
  let gradedCredits = 0
  let weighted4 = 0
  let weighted10 = 0

  for (const s of subjects) {
    totalCredits += s.credits
    const res = computeSubjectScore(s)
    if (res.total10 !== null && res.conversion) {
      gradedCredits += s.credits
      weighted4 += res.conversion.gpa4 * s.credits
      weighted10 += res.total10 * s.credits
    }
  }

  return {
    gpa4: gradedCredits > 0 ? Math.round((weighted4 / gradedCredits) * 100) / 100 : null,
    gpa10: gradedCredits > 0 ? Math.round((weighted10 / gradedCredits) * 100) / 100 : null,
    gradedCredits,
    totalCredits,
  }
}
