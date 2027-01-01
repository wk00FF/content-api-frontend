import { describe, expect, it } from 'vitest'
import { sanitizeArticleHtml } from './sanitize'

describe('sanitizeArticleHtml', () => {
  it('сохраняет обычное форматирование', () => {
    const html = '<p><strong>жирный</strong> <em>курсив</em></p><ul><li>пункт</li></ul>'
    const result = sanitizeArticleHtml(html)
    expect(result).toContain('<strong>жирный</strong>')
    expect(result).toContain('<em>курсив</em>')
    expect(result).toContain('<li>пункт</li>')
  })

  it('удаляет script и обработчики событий', () => {
    const html = '<p onclick="alert(1)">текст</p><script>alert(2)</script>'
    const result = sanitizeArticleHtml(html)
    expect(result).not.toContain('<script')
    expect(result).not.toContain('onclick')
    expect(result).toContain('текст')
  })

  it('блокирует javascript: ссылки', () => {
    const html = '<a href="javascript:alert(1)">ссылка</a>'
    const result = sanitizeArticleHtml(html)
    expect(result).not.toContain('javascript:')
  })

  it('не исполняет опасные SVG/HTML-конструкции', () => {
    const html = '<svg><script>alert(1)</script></svg><img src=x onerror=alert(2)>'
    const result = sanitizeArticleHtml(html)
    expect(result).not.toContain('<script')
    expect(result).not.toContain('onerror')
  })
})
