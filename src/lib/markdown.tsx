import type { ReactNode } from 'react'

/** Render inline **bold** segments within a line. */
function inline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={`${keyPrefix}-b${i}`} className="text-navy font-semibold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return <span key={`${keyPrefix}-t${i}`}>{part}</span>
  })
}

/**
 * Minimal markdown renderer for lesson content: #/##/### headings, bullet lists,
 * and paragraphs with **bold**. Deliberately small — lesson content only uses these.
 */
export function Markdown({ content }: { content: string }) {
  const lines = content.split('\n')
  const blocks: ReactNode[] = []
  let list: string[] = []
  let key = 0

  const flushList = () => {
    if (list.length === 0) return
    const items = [...list]
    blocks.push(
      <ul key={`ul-${key++}`} className="list-disc pl-5 space-y-1 my-3 text-text-primary text-sm">
        {items.map((item, i) => (
          <li key={i}>{inline(item, `li-${key}-${i}`)}</li>
        ))}
      </ul>,
    )
    list = []
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      flushList()
      continue
    }
    if (line.startsWith('### ')) {
      flushList()
      blocks.push(
        <h3 key={`h3-${key++}`} className="font-heading font-semibold text-navy text-base mt-5 mb-2">
          {inline(line.slice(4), `h3-${key}`)}
        </h3>,
      )
    } else if (line.startsWith('## ')) {
      flushList()
      blocks.push(
        <h2 key={`h2-${key++}`} className="font-heading font-bold text-navy text-lg mt-6 mb-2">
          {inline(line.slice(3), `h2-${key}`)}
        </h2>,
      )
    } else if (line.startsWith('# ')) {
      flushList()
      blocks.push(
        <h1 key={`h1-${key++}`} className="font-heading font-bold text-navy text-xl mt-6 mb-3">
          {inline(line.slice(2), `h1-${key}`)}
        </h1>,
      )
    } else if (/^[-*] /.test(line.trim())) {
      list.push(line.trim().slice(2))
    } else {
      flushList()
      blocks.push(
        <p key={`p-${key++}`} className="text-sm text-text-primary leading-relaxed my-3">
          {inline(line, `p-${key}`)}
        </p>,
      )
    }
  }
  flushList()

  return <div className="prose-sm max-w-none">{blocks}</div>
}
