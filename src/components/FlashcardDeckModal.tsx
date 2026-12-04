import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus, RotateCw, Trash2 } from 'lucide-react'
import type { FlashcardItem, Subject } from '../types'
import { playTapticTick } from '../utils/taptic'
import { Button, Modal } from './ui'

interface FlashcardDeckModalProps {
  subject: Subject
  cards: FlashcardItem[]
  onClose: () => void
  onReview: (id: string, confidence: 'again' | 'good' | 'easy') => void
  onAdd: (subjectId: string, front: string, back: string) => void
  onUpdate: (id: string, front: string, back: string) => void
  onDelete: (id: string) => void
}

export function FlashcardDeckModal({
  subject,
  cards,
  onClose,
  onReview,
  onAdd,
  onUpdate,
  onDelete,
}: FlashcardDeckModalProps) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [formMode, setFormMode] = useState<'none' | 'add' | 'edit'>('none')
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')

  const safeIdx = cards.length ? Math.min(index, cards.length - 1) : 0
  const current = cards[safeIdx]

  const go = useCallback(
    (delta: number) => {
      if (!cards.length) return
      playTapticTick(0.9)
      setFlipped(false)
      setIndex(prev => (prev + delta + cards.length) % cards.length)
    },
    [cards.length],
  )

  const rate = useCallback(
    (confidence: 'again' | 'good' | 'easy') => {
      if (!current) return
      onReview(current.id, confidence)
      go(1)
    },
    [current, onReview, go],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (formMode !== 'none') return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.code === 'Space') {
        e.preventDefault()
        playTapticTick(0.8)
        setFlipped(v => !v)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        go(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        go(-1)
      } else if (flipped && e.key === '1') {
        rate('again')
      } else if (flipped && e.key === '2') {
        rate('good')
      } else if (flipped && e.key === '3') {
        rate('easy')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [formMode, flipped, go, rate])

  const openAdd = () => {
    setFront('')
    setBack('')
    setFormMode('add')
  }

  const openEdit = () => {
    if (!current) return
    setFront(current.front)
    setBack(current.back)
    setFormMode('edit')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!front.trim() || !back.trim()) return
    if (formMode === 'edit' && current) {
      onUpdate(current.id, front.trim(), back.trim())
    } else {
      onAdd(subject.id, front.trim(), back.trim())
      setIndex(0)
    }
    setFront('')
    setBack('')
    setFormMode('none')
    setFlipped(false)
  }

  const mastered = cards.filter(c => c.confidence === 'easy').length

  return (
    <Modal title={`Flashcards · ${subject.shortName}`} onClose={onClose}>
      <div className="grid gap-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="pv-index">{cards.length ? `${safeIdx + 1} / ${cards.length}` : '0 thẻ'}</span>
            <span className="text-xs muted">Thuộc lòng: {mastered}/{cards.length}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {formMode === 'none' && current && (
              <Button variant="secondary" size="sm" onClick={openEdit}>
                <Pencil size={13} /> Sửa thẻ
              </Button>
            )}
            <Button
              variant={formMode !== 'none' ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => (formMode !== 'none' ? setFormMode('none') : openAdd())}
            >
              <Plus size={14} /> {formMode !== 'none' ? 'Quay lại ôn tập' : 'Thêm thẻ mới'}
            </Button>
          </div>
        </div>

        {formMode !== 'none' ? (
          <form onSubmit={handleSubmit} className="field-grid">
            <div className="field">
              <label>Mặt trước (Câu hỏi / Khái niệm / Công thức)</label>
              <textarea
                className="textarea"
                autoFocus
                placeholder="VD: Độ phức tạp thuật toán Merge Sort trong trường hợp xấu nhất?"
                value={front}
                onChange={e => setFront(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Mặt sau (Đáp án / Giải thích ngắn)</label>
              <textarea
                className="textarea"
                placeholder="VD: Luôn là O(n log n) và cần bộ nhớ phụ O(n)."
                value={back}
                onChange={e => setBack(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setFormMode('none')}>Hủy</Button>
              <Button type="submit" variant="primary" disabled={!front.trim() || !back.trim()}>
                {formMode === 'edit' ? 'Lưu chỉnh sửa' : 'Lưu Flashcard'}
              </Button>
            </div>
          </form>
        ) : !current ? (
          <div className="p-10 text-center rounded-2xl bg-[var(--subtle)]/60 border border-[var(--line)] grid gap-3 justify-items-center">
            <p className="muted text-sm">Môn {subject.name} chưa có thẻ Flashcard nào.</p>
            <Button variant="primary" onClick={openAdd}>
              <Plus size={15} /> Tạo thẻ ôn thi đầu tiên
            </Button>
          </div>
        ) : (
          <>
            <div className="fc-stage">
              <div
                className={`fc-card ${flipped ? 'is-flipped' : ''}`}
                onClick={() => {
                  playTapticTick(0.8)
                  setFlipped(v => !v)
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    playTapticTick(0.8)
                    setFlipped(v => !v)
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Lật thẻ flashcard"
              >
                <div className="fc-face">
                  <span className="eyebrow">CÂU HỎI · BẤM HOẶC PHÍM SPACE ĐỂ LẬT</span>
                  <p className="text-[16.5px] font-bold leading-relaxed text-[var(--ink)]">{current.front}</p>
                  <span className="inline-flex items-center gap-1.5 text-xs muted mt-2">
                    <RotateCw size={12} /> Đã ôn {current.reviewCount} lần
                  </span>
                </div>
                <div className="fc-face fc-back">
                  <span className="eyebrow" style={{ color: 'var(--tone-emerald)' }}>ĐÁP ÁN</span>
                  <p className="text-[16px] font-bold leading-relaxed text-[var(--ink)]">{current.back}</p>
                  <span className="text-xs muted">Chọn mức độ nhớ bên dưới (phím 1 / 2 / 3)</span>
                </div>
              </div>
            </div>

            {flipped ? (
              <div className="grid grid-cols-3 gap-2">
                <Button variant="danger" onClick={() => rate('again')}>
                  1 · Quên mất
                </Button>
                <Button variant="secondary" onClick={() => rate('good')}>
                  2 · Nhớ sơ sơ
                </Button>
                <Button variant="primary" onClick={() => rate('easy')}>
                  3 · Thuộc lòng!
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <Button variant="secondary" size="sm" onClick={() => go(-1)}>
                  <ChevronLeft size={15} /> Thẻ trước
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      playTapticTick(0.8)
                      setFlipped(true)
                    }}
                  >
                    <RotateCw size={14} /> Xem đáp án
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(current.id)}
                    title="Xóa thẻ này"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
                <Button variant="secondary" size="sm" onClick={() => go(1)}>
                  Thẻ sau <ChevronRight size={15} />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
