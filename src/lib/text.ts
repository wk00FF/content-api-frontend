export function getTextPreview(html: string, maxLength = 160): string {
  const div = document.createElement('div')
  div.innerHTML = html
  const text = div.textContent ?? ''
  return text.length > maxLength ? text.slice(0, maxLength) + '…' : text
}
