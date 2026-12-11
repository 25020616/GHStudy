/**
 * Vietnamese diacritic-insensitive text normalization (matching giahuydevtrai.online),
 * date countdowns, file size formatting, and lightweight safe markdown HTML rendering.
 */

export function safeHttpUrl(raw?: string): string | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
  } catch {
    return undefined
  }
  return undefined
}

export function normalizeVi(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const exp = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / Math.pow(1024, exp)
  return `${value >= 10 || exp === 0 ? Math.round(value) : value.toFixed(1)} ${units[exp]}`
}

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return null
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(y, m - 1, d)
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function formatDateVi(dateStr?: string): string {
  if (!dateStr) return 'Chưa đặt'
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
}

export function formatDueBadge(dateStr: string): { label: string; tone: 'rose' | 'amber' | 'blue' | 'emerald' } {
  const diff = daysUntil(dateStr)
  if (diff === null) return { label: dateStr, tone: 'blue' }
  if (diff < 0) return { label: `Quá hạn ${Math.abs(diff)} ngày`, tone: 'rose' }
  if (diff === 0) return { label: 'Hạn hôm nay!', tone: 'rose' }
  if (diff === 1) return { label: 'Hạn ngày mai', tone: 'amber' }
  if (diff <= 3) return { label: `Còn ${diff} ngày`, tone: 'amber' }
  if (diff <= 7) return { label: `Còn ${diff} ngày`, tone: 'blue' }
  return { label: formatDateVi(dateStr), tone: 'emerald' }
}

export function guessMaterialCategoryFromFile(fileName: string): 'slide' | 'textbook' | 'exercise' | 'exam' | 'note' {
  const lower = normalizeVi(fileName)
  if (lower.includes('de thi') || lower.includes('midterm') || lower.includes('final') || lower.includes('exam') || lower.includes('kt')) return 'exam'
  if (lower.includes('lab') || lower.includes('bt') || lower.includes('bai tap') || lower.includes('hw') || lower.includes('assignment')) return 'exercise'
  if (lower.endsWith('.ppt') || lower.endsWith('.pptx') || lower.includes('slide') || lower.includes('lec') || lower.includes('chuong')) return 'slide'
  if (lower.endsWith('.md') || lower.endsWith('.txt')) return 'note'
  return 'textbook'
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/**
 * Clean, zero-dependency, XSS-safe Markdown renderer for lecture notes & formulas.
 */
export function renderSimpleMarkdown(md: string): string {
  if (!md.trim()) return '<p>Chưa có nội dung ghi chú.</p>'
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let inCode = false
  let codeLines: string[] = []
  let inList = false

  const closeList = () => {
    if (inList) {
      out.push('</ul>')
      inList = false
    }
  }

  const inline = (text: string) => {
    let s = escapeHtml(text)
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>')
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>')
    return s
  }

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList()
      if (!inCode) {
        inCode = true
        codeLines = []
      } else {
        inCode = false
        out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
      }
      continue
    }
    if (inCode) {
      codeLines.push(line)
      continue
    }

    const trimmed = line.trim()
    if (!trimmed) {
      closeList()
      continue
    }

    if (trimmed.startsWith('### ')) {
      closeList()
      out.push(`<h3>${inline(trimmed.slice(4))}</h3>`)
    } else if (trimmed.startsWith('## ')) {
      closeList()
      out.push(`<h2>${inline(trimmed.slice(3))}</h2>`)
    } else if (trimmed.startsWith('# ')) {
      closeList()
      out.push(`<h1>${inline(trimmed.slice(2))}</h1>`)
    } else if (trimmed.startsWith('> ')) {
      closeList()
      out.push(`<blockquote>${inline(trimmed.slice(2))}</blockquote>`)
    } else if (/^[-*•]\s+/.test(trimmed)) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`<li>${inline(trimmed.replace(/^[-*•]\s+/, ''))}</li>`)
    } else {
      closeList()
      out.push(`<p>${inline(trimmed)}</p>`)
    }
  }

  if (inCode) {
    out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
  }
  closeList()
  return out.join('\n')
}
