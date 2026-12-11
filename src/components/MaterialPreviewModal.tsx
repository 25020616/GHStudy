import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  Pin,
  Save,
  Upload,
} from 'lucide-react'
import type { MaterialCategory, MaterialItem, ReadingStatus, Subject } from '../types'
import { getFileBlob } from '../utils/fileVault'
import { formatBytes, safeHttpUrl } from '../utils/text'
import { Button, Modal, SegmentedPills } from './ui'

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={i}>{part.slice(1, -1)}</code>
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

function MarkdownView({ content }: { content: string }) {
  if (!content.trim()) return <p>Chưa có nội dung ghi chú.</p>
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let inCode = false
  let codeLines: string[] = []
  let listItems: string[] = []

  const flushList = (keyBase: number) => {
    if (!listItems.length) return
    blocks.push(
      <ul key={`ul-${keyBase}`}>
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineMarkdown(item)}</li>
        ))}
      </ul>,
    )
    listItems = []
  }

  lines.forEach((line, idx) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('```')) {
      flushList(idx)
      if (!inCode) {
        inCode = true
        codeLines = []
      } else {
        inCode = false
        blocks.push(
          <pre key={`code-${idx}`}>
            <code>{codeLines.join('\n')}</code>
          </pre>,
        )
      }
      return
    }
    if (inCode) {
      codeLines.push(line)
      return
    }
    if (!trimmed) {
      flushList(idx)
      return
    }
    if (trimmed.startsWith('### ')) {
      flushList(idx)
      blocks.push(<h3 key={idx}>{renderInlineMarkdown(trimmed.slice(4))}</h3>)
    } else if (trimmed.startsWith('## ')) {
      flushList(idx)
      blocks.push(<h2 key={idx}>{renderInlineMarkdown(trimmed.slice(3))}</h2>)
    } else if (trimmed.startsWith('# ')) {
      flushList(idx)
      blocks.push(<h1 key={idx}>{renderInlineMarkdown(trimmed.slice(2))}</h1>)
    } else if (trimmed.startsWith('> ')) {
      flushList(idx)
      blocks.push(<blockquote key={idx}>{renderInlineMarkdown(trimmed.slice(2))}</blockquote>)
    } else if (/^[-*•]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*•]\s+/, ''))
    } else {
      flushList(idx)
      blocks.push(<p key={idx}>{renderInlineMarkdown(trimmed)}</p>)
    }
  })

  if (inCode) {
    blocks.push(
      <pre key="code-end">
        <code>{codeLines.join('\n')}</code>
      </pre>,
    )
  }
  flushList(lines.length)
  return <>{blocks}</>
}

interface MaterialPreviewModalProps {
  material: MaterialItem
  subject?: Subject
  onClose: () => void
  onUpdate: (id: string, patch: Partial<MaterialItem>) => void
  onReplaceFile: (id: string, file: File) => Promise<void>
  onToast: (msg: string) => void
}

const STATUS_OPTIONS: { value: ReadingStatus; label: ReactNode }[] = [
  { value: 'unread', label: <><Circle size={11} /> Chưa đọc</> },
  { value: 'studying', label: <><Clock size={11} /> Đang học</> },
  { value: 'mastered', label: <><CheckCircle2 size={11} /> Đã nắm vững</> },
]

export function MaterialPreviewModal({
  material,
  subject,
  onClose,
  onUpdate,
  onReplaceFile,
  onToast,
}: MaterialPreviewModalProps) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(material.title)
  const [category, setCategory] = useState<MaterialCategory>(material.category)
  const [summary, setSummary] = useState(material.summary)
  const [tagsText, setTagsText] = useState(material.tags.join(', '))
  const [content, setContent] = useState(material.content ?? '')
  const [url, setUrl] = useState(material.url ?? '')
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [textPreview, setTextPreview] = useState<string | null>(null)
  const [loadingBlob, setLoadingBlob] = useState(false)
  const replaceFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setTitle(material.title)
    setCategory(material.category)
    setSummary(material.summary)
    setTagsText(material.tags.join(', '))
    setContent(material.content ?? '')
    setUrl(material.url ?? '')
  }, [material.id, material.title, material.category, material.summary, material.tags, material.content, material.url])

  // Load real binary blob from IndexedDB if available
  useEffect(() => {
    let active = true
    let createdUrl: string | null = null
    setBlobUrl(null)
    setTextPreview(null)

    if (material.blobId) {
      setLoadingBlob(true)
      getFileBlob(material.blobId)
        .then(async record => {
          if (!active || !record) return
          const mime = record.type || material.fileType || ''
          const name = (record.name || material.fileName || '').toLowerCase()
          const isText =
            mime.startsWith('text/') ||
            /\.(md|txt|json|js|ts|tsx|py|cpp|c|h|java|sql|css|html)$/.test(name)

          if (isText) {
            const txt = await record.blob.text()
            if (active) setTextPreview(txt)
          }
          createdUrl = URL.createObjectURL(record.blob)
          if (active) setBlobUrl(createdUrl)
        })
        .finally(() => {
          if (active) setLoadingBlob(false)
        })
    }

    return () => {
      active = false
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [material.blobId, material.fileName, material.fileType])

  const handleSave = () => {
    const tags = tagsText
      .split(',')
      .map(t => t.trim())
      .filter(Boolean)
    onUpdate(material.id, {
      title: title.trim() || material.title,
      category,
      summary: summary.trim(),
      tags: tags.length ? tags : material.tags,
      ...(material.kind === 'note' ? { content } : {}),
      ...(material.kind === 'link'
        ? { url: url.trim() ? (url.startsWith('http') ? url.trim() : `https://${url.trim()}`) : material.url }
        : {}),
    })
    setEditing(false)
    onToast('Đã lưu thay đổi tài liệu')
  }

  const handleDownload = () => {
    if (blobUrl && material.fileName) {
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = material.fileName
      a.click()
      return
    }
    if (material.kind === 'note') {
      const blob = new Blob([`# ${material.title}\n\n${material.content ?? ''}`], {
        type: 'text/markdown;charset=utf-8',
      })
      const dlUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = dlUrl
      a.download = `${material.title.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim() || 'ghi-chu'}.md`
      a.click()
      URL.revokeObjectURL(dlUrl)
      onToast('Đã xuất file Markdown (.md)')
    }
  }

  const handleCopyContent = async () => {
    const textToCopy =
      material.kind === 'link'
        ? material.url ?? ''
        : content || textPreview || material.previewText || material.summary
    try {
      await navigator.clipboard.writeText(textToCopy)
      onToast('Đã sao chép vào clipboard')
    } catch {
      onToast('Không thể sao chép tự động')
    }
  }

  const mime = material.fileType || ''
  const lowerName = (material.fileName || '').toLowerCase()
  const isPdf = mime.includes('pdf') || lowerName.endsWith('.pdf')
  const isImage = mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(lowerName)

  return (
    <Modal title={material.title} onClose={onClose} wide>
      {/* Top Meta & Controls Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap pb-3 mb-4 border-b border-[var(--line)]">
        <div className="flex items-center gap-2 flex-wrap">
          {subject && <span className="pv-index">{subject.code} · {subject.shortName}</span>}
          {material.fileName && (
            <span className="text-xs font-mono muted">
              {material.fileName} {material.fileSize ? `(${formatBytes(material.fileSize)})` : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <SegmentedPills<ReadingStatus>
            size="sm"
            value={material.status}
            options={STATUS_OPTIONS}
            onChange={status => onUpdate(material.id, { status })}
          />

          <Button
            variant={material.pinned ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onUpdate(material.id, { pinned: !material.pinned })}
          >
            <Pin size={13} /> {material.pinned ? 'Đã ghim' : 'Ghim'}
          </Button>

          {!editing && (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              <Pencil size={13} /> Sửa
            </Button>
          )}

          <Button variant="secondary" size="sm" onClick={handleCopyContent}>
            <Copy size={13} /> Copy
          </Button>

          {(blobUrl || material.kind === 'note') && (
            <Button variant="primary" size="sm" onClick={handleDownload}>
              <Download size={13} /> {material.kind === 'note' ? 'Xuất .md' : 'Tải xuống'}
            </Button>
          )}
        </div>
      </div>

      {/* Universal Edit Panel (works for Notes, Files, AND Links!) */}
      {editing ? (
        <div className="field-grid">
          <div className="field-row-2">
            <div className="field">
              <label>Tiêu đề tài liệu</label>
              <input className="input" value={title} onChange={e => setTitle(e.target.value)} />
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

          <div className="field-row-2">
            <div className="field">
              <label>Tóm tắt ngắn</label>
              <input className="input" value={summary} onChange={e => setSummary(e.target.value)} />
            </div>
            <div className="field">
              <label>Thẻ tag (phân cách bằng dấu phẩy)</label>
              <input className="input" value={tagsText} onChange={e => setTagsText(e.target.value)} />
            </div>
          </div>

          {material.kind === 'link' && (
            <div className="field">
              <label>Đường dẫn URL</label>
              <input className="input" value={url} onChange={e => setUrl(e.target.value)} />
            </div>
          )}

          {material.kind === 'note' && (
            <div className="field">
              <label>Nội dung Markdown (hỗ trợ # tiêu đề, **đậm**, `code`, ```khối mã```, &gt; trích dẫn)</label>
              <textarea
                className="textarea textarea-code"
                value={content}
                onChange={e => setContent(e.target.value)}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setEditing(false)}>Hủy</Button>
            <Button variant="primary" onClick={handleSave}>
              <Save size={15} /> Lưu thay đổi
            </Button>
          </div>
        </div>
      ) : (
        <>
          {material.kind === 'note' && (
            <div className="md-prose p-4 rounded-2xl bg-[var(--subtle)]/55 border border-[var(--line)] max-h-[60dvh] overflow-auto">
              <MarkdownView content={material.content ?? ''} />
            </div>
          )}

          {material.kind === 'link' && (() => {
            const safeLink = safeHttpUrl(material.url)
            return (
              <div className="p-5 rounded-2xl bg-[var(--subtle)]/60 border border-[var(--line)] grid gap-3">
                <p className="text-sm leading-relaxed">{material.summary}</p>
                <code className="text-xs px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] break-all">
                  {material.url}
                </code>
                <div className="flex gap-2">
                  {safeLink ? (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="button button-primary"
                    >
                      Mở liên kết trong tab mới <ExternalLink size={15} />
                    </a>
                  ) : (
                    <span className="text-xs text-[var(--muted)]">
                      Liên kết bị chặn vì không dùng giao thức http/https an toàn.
                    </span>
                  )}
                </div>
              </div>
            )
          })()}

          {material.kind === 'file' && (
            <div className="grid gap-3">
              <input
                ref={replaceFileRef}
                type="file"
                className="hidden"
                onChange={async e => {
                  const picked = e.target.files?.[0]
                  if (!picked) return
                  await onReplaceFile(material.id, picked)
                  onToast(`Đã gắn tệp thực “${picked.name}” vào tài liệu`)
                  e.target.value = ''
                }}
              />

              {loadingBlob ? (
                <div className="p-10 text-center muted text-sm">Đang đọc file từ IndexedDB…</div>
              ) : blobUrl && isPdf ? (
                <iframe
                  src={blobUrl}
                  title={material.title}
                  className="w-full h-[64dvh] rounded-xl border border-[var(--line)] bg-white"
                />
              ) : blobUrl && isImage ? (
                <div className="p-3 rounded-xl bg-[#090e18] border border-[var(--line)] grid place-items-center">
                  <img
                    src={blobUrl}
                    alt={material.title}
                    className="max-h-[62dvh] max-w-full object-contain rounded-lg"
                  />
                </div>
              ) : textPreview !== null ? (
                <pre className="p-4 rounded-xl bg-[#0a101d] text-[#dbe8ff] border border-[var(--line)] max-h-[60dvh] overflow-auto text-xs font-mono leading-relaxed whitespace-pre-wrap">
                  {textPreview}
                </pre>
              ) : blobUrl ? (
                <div className="p-8 rounded-2xl bg-[var(--subtle)]/55 border border-[var(--line)] text-center grid justify-items-center gap-3">
                  <FileText size={34} className="text-[var(--accent-ink)]" />
                  <div>
                    <strong className="block text-sm">{material.fileName}</strong>
                    <small className="muted">
                      Tệp đã được lưu an toàn trong IndexedDB ({formatBytes(material.fileSize)}). Bấm Tải xuống để mở bằng ứng dụng trên máy.
                    </small>
                  </div>
                  <div className="flex gap-2 flex-wrap justify-center">
                    <Button variant="primary" onClick={handleDownload}>
                      <Download size={15} /> Tải tệp về máy
                    </Button>
                    <Button variant="secondary" onClick={() => replaceFileRef.current?.click()}>
                      <Upload size={15} /> Thay tệp khác
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-[var(--subtle)]/55 border border-[var(--line)] grid gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-ink)]">
                      <Check size={14} /> Tài liệu mẫu minh họa
                    </div>
                    <Button variant="primary" size="sm" onClick={() => replaceFileRef.current?.click()}>
                      <Upload size={13} /> Đính kèm PDF / File thật
                    </Button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--ink)] m-0">
                    {material.previewText || material.summary}
                  </pre>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}
