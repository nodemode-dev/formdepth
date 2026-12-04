export interface Heading { level: number; text: string; id: string }

const INLINE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))/g;

function slug(text: string, used: Set<string>): string {
  const base = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
  let id = `doc-${base}`;
  for (let n = 2; used.has(id); n++) id = `doc-${base}-${n}`;
  used.add(id);
  return id;
}

function inline(parent: HTMLElement, text: string): void {
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    const index = m.index ?? 0;
    if (index > at) parent.append(text.slice(at, index));
    const token = m[0];
    if (m[1]) {
      const code = document.createElement('code');
      code.textContent = token.slice(1, -1);
      parent.append(code);
    } else if (m[2]) {
      const strong = document.createElement('strong');
      strong.textContent = token.slice(2, -2);
      parent.append(strong);
    } else {
      const label = token.slice(1, token.indexOf(']('));
      const href = token.slice(token.indexOf('](') + 2, -1);
      if (/^https:\/\//.test(href)) {
        const a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = label;
        parent.append(a);
      } else {
        parent.append(label);
      }
    }
    at = index + token.length;
  }
  if (at < text.length) parent.append(text.slice(at));
}

function cells(line: string): string[] {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

export function render(md: string): { body: DocumentFragment; headings: Heading[] } {
  const body = document.createDocumentFragment();
  const headings: Heading[] = [];
  const used = new Set<string>();
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  const add = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] => {
    const node = document.createElement(tag);
    if (text !== undefined) inline(node, text);
    body.append(node);
    return node;
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const head = /^(#{1,4})\s+(.*)$/.exec(line);
    if (head) {
      const level = head[1].length;
      const node = add(`h${level}` as 'h1' | 'h2' | 'h3' | 'h4', head[2]);
      node.id = slug(head[2], used);
      headings.push({ level, text: node.textContent ?? '', id: node.id });
      i++;
      continue;
    }
    if (line.startsWith('```')) {
      const pre = add('pre');
      const code = document.createElement('code');
      const out: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) out.push(lines[i]);
      code.textContent = out.join('\n');
      pre.append(code);
      i++;
      continue;
    }
    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      const table = add('table');
      const thead = document.createElement('thead');
      const row = document.createElement('tr');
      for (const c of cells(line)) { const th = document.createElement('th'); inline(th, c); row.append(th); }
      thead.append(row);
      table.append(thead);
      const tbody = document.createElement('tbody');
      for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i++) {
        const tr = document.createElement('tr');
        for (const c of cells(lines[i])) { const td = document.createElement('td'); inline(td, c); tr.append(td); }
        tbody.append(tr);
      }
      table.append(tbody);
      continue;
    }
    const bullet = /^\s*[-*]\s+(.*)$/;
    const numbered = /^\s*\d+\.\s+(.*)$/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line) && !bullet.test(line);
      const pattern = ordered ? numbered : bullet;
      const list = add(ordered ? 'ol' : 'ul');
      for (; i < lines.length && pattern.test(lines[i]); i++) {
        const li = document.createElement('li');
        inline(li, pattern.exec(lines[i])?.[1] ?? '');
        list.append(li);
      }
      continue;
    }
    const para: string[] = [];
    for (; i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*[-*]\s|\s*\d+\.\s|\s*\|)/.test(lines[i]); i++) para.push(lines[i].trim());
    if (para.length) add('p', para.join(' '));
    else i++;
  }
  return { body, headings };
}
