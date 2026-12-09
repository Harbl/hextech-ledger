// Builds dist/Hextech-Ledger-Security-and-Privacy.pdf from SECURITY.md, for
// shops that want a document to file. Only the Markdown SECURITY.md uses is
// handled; headless Edge does the printing.   node tools/build-security-pdf.js
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\*([^*]+)\*/g, '<i>$1</i>')
  .replace(/\[([^\]]+)\]\(#[^)]+\)/g, '$1');        // in-page links read fine as text on paper

const node = fs.readFileSync(path.join(root, 'tools', 'build-portable.ps1'), 'utf8').match(/NodeVersion = '(v[\d.]+)'/)[1];
const md = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8').replace(/\r/g, '');
let html = '', title = '';
// Blocks are separated by blank lines; a list item's wrapped lines are indented.
for (const block of md.split(/\n{2,}/)) {
  const lines = block.split('\n');
  if (block.startsWith('# ')) title = block.slice(2);
  else if (block.startsWith('## ')) html += `<h2>${inline(block.slice(3))}</h2>`;
  else if (block === '---') continue;
  else if (block.startsWith('|')) {
    const rows = lines.filter(l => !/^\|[-| ]+\|$/.test(l)).map(l => l.slice(1, -1).split('|').map(c => inline(c.trim())));
    html += `<table><tr>${rows[0].map(c => `<th>${c}</th>`).join('')}</tr>${rows.slice(1)
      .map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  } else if (/^(- |\d+\. )/.test(block)) {
    const tag = block.startsWith('- ') ? 'ul' : 'ol';
    const items = block.split(/\n(?=- |\d+\. )/).map(i => i.replace(/^(- |\d+\. )/, '').replace(/\n\s+/g, ' '));
    html += `<${tag}>${items.map(i => `<li>${inline(i)}</li>`).join('')}</${tag}>`;
  } else if (block.startsWith('**In one line:**')) html += `<div class="lead">${inline(lines.join(' '))}</div>`;
  else html += `<p>${inline(lines.join(' '))}</p>`;
}

const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  @page { size: Letter; margin: 0.7in 0.75in; }
  body { font: 10.5pt/1.55 "Segoe UI", system-ui, sans-serif; color: #222; }
  h1 { color: #0b3d5c; font-size: 22pt; margin: 0 0 2px; }
  .meta { color: #777; font-size: 8.5pt; margin-bottom: 16px; }
  h2 { color: #0b3d5c; font-size: 13pt; border-bottom: 1px solid #dde5ea; padding-bottom: 3px; margin: 20px 0 8px; break-after: avoid; }
  .lead { background: #eef4f7; border-left: 4px solid #0b5c8a; padding: 10px 16px; margin: 12px 0; }
  table { border-collapse: collapse; width: 100%; font-size: 9pt; break-inside: avoid; }
  th, td { border: 1px solid #dde5ea; padding: 6px 9px; text-align: left; vertical-align: top; }
  th { background: #eef4f7; }
  code { background: #f1f3f4; padding: 1px 4px; border-radius: 3px; font-size: 9pt; }
  li { margin: 4px 0; } ul, ol { padding-left: 22px; }
</style></head><body><h1>${esc(title)}</h1>
<div class="meta">Covers the portable Windows package and the macOS version &middot; Reviewed ${date} &middot; Bundled Node.js ${node} (LTS)</div>
${html}</body></html>`;

fs.mkdirSync(dist, { recursive: true });
const tmp = path.join(dist, 'security.html'), out = path.join(dist, 'Hextech-Ledger-Security-and-Privacy.pdf');
fs.writeFileSync(tmp, page);
execFileSync(EDGE, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${out}`, 'file:///' + tmp.replace(/\\/g, '/')]);
fs.copyFileSync(out, path.join(dist, 'Hextech Ledger - Security and Privacy.pdf'));
fs.unlinkSync(tmp);
console.log('Built ' + out);
