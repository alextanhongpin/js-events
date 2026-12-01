// Small Markdown converter for the subset used in patterns/*.md. Not general purpose.
export const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function inline(s, sources = {}) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/\[([^\]]+)\]\(((?:[^()]|\([^()]*\))+)\)/g, '<a href="$2">$1</a>')
    .replace(/\[(\d+)\]/g, (m, n) => sources[n] ? `<sup><a href="${esc(sources[n])}" aria-label="Source ${n}">${n}</a></sup>` : m)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
}
const item = /^(\s*)(?:[-*]|\d+\.)\s+(.*)$/;
export function blocks(lines, src) {
  let out = '', i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const h = l.match(/^(#{3,4})\s+(.*)/);
    if (h) { out += `<h3>${inline(h[2], src)}</h3>`; i++; continue; }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++].split('|').slice(1, -1).map(c => c.trim()));
      const [head, , ...body] = rows;
      out += `<div class="scroll" tabindex="0" role="region" aria-label="Table: ${esc(head[0])}"><table><thead><tr>${head.map(c => `<th scope="col">${inline(c, src)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c, src)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (l.startsWith('>')) {
      const q = [];
      while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^>\s?/, ''));
      out += `<aside class="note"><p>${inline(q.join(' '), src)}</p></aside>`;
      continue;
    }
    if (item.test(l)) {
      const tag = /^\s*\d/.test(l) ? 'ol' : 'ul';
      out += `<${tag}>`;
      while (i < lines.length && item.test(lines[i])) {
        const text = lines[i].match(item)[2], sub = [];
        i++;
        while (i < lines.length && /^\s+\S/.test(lines[i])) sub.push(lines[i++].replace(/^\s{2,3}/, ''));
        out += `<li>${inline(text, src)}${sub.length ? blocks(sub, src) : ''}</li>`;
      }
      out += `</${tag}>`;
      continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(\||>|#)/.test(lines[i]) && !item.test(lines[i])) p.push(lines[i++]);
    const t = inline(p.join(' '), src);
    out += t.startsWith('<img') ? `<figure>${t}</figure>` : `<p>${t}</p>`;
  }
  return out;
}
export function parse(md) {
  const lines = md.split('\n'), sources = {};
  const at = lines.findIndex(l => l.startsWith('Sources:'));
  if (at > -1) for (const l of lines.slice(at)) { const m = l.match(/^(\d+)\.\s+\[[^\]]+\]\((.+)\)\s*$/); if (m) sources[m[1]] = m[2]; }
  const sections = []; let cur = { title: null, lines: [] };
  for (const l of lines) {
    if (l.startsWith('# ')) continue;
    if (l.startsWith('## ')) { sections.push(cur); cur = { title: l.slice(3).trim(), lines: [] }; } else cur.lines.push(l);
  }
  sections.push(cur);
  return { sources, sections };
}
