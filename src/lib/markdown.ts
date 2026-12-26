/**
 * Lightweight, safe Markdown-to-HTML renderer for private Journal entries.
 * Escapes HTML entities first to prevent injection, then renders headings,
 * bold/italic, inline code, blockquotes, lists, and paragraphs.
 */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderInline(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/_([^_]+)_/g, '<em>$1</em>')
}

export function renderMarkdown(markdown: string): string {
  if (!markdown.trim()) return '<p class="italic opacity-60">Nothing written yet.</p>'

  const lines = escapeHtml(markdown).split(/\r?\n/)
  const out: string[] = []
  let inUl = false
  let inOl = false

  const closeLists = () => {
    if (inUl) {
      out.push('</ul>')
      inUl = false
    }
    if (inOl) {
      out.push('</ol>')
      inOl = false
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      closeLists()
      continue
    }

    if (line.startsWith('### ')) {
      closeLists()
      out.push(`<h3>${renderInline(line.slice(4))}</h3>`)
    } else if (line.startsWith('## ')) {
      closeLists()
      out.push(`<h2>${renderInline(line.slice(3))}</h2>`)
    } else if (line.startsWith('# ')) {
      closeLists()
      out.push(`<h1>${renderInline(line.slice(2))}</h1>`)
    } else if (line.startsWith('&gt; ')) {
      closeLists()
      out.push(`<blockquote>${renderInline(line.slice(5))}</blockquote>`)
    } else if (/^[-*]\s+/.test(line)) {
      if (inOl) {
        out.push('</ol>')
        inOl = false
      }
      if (!inUl) {
        out.push('<ul>')
        inUl = true
      }
      out.push(`<li>${renderInline(line.replace(/^[-*]\s+/, ''))}</li>`)
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        out.push('</ul>')
        inUl = false
      }
      if (!inOl) {
        out.push('<ol>')
        inOl = true
      }
      out.push(`<li>${renderInline(line.replace(/^\d+\.\s+/, ''))}</li>`)
    } else {
      closeLists()
      out.push(`<p>${renderInline(line)}</p>`)
    }
  }

  closeLists()
  return out.join('\n')
}
