// node scripts/boneco/servir.js <pasta para os quadros>  → abre o gerador em http://localhost:5203
const http = require('http'), fs = require('fs'), path = require('path');
const fora = process.argv[2] || path.join(require('os').tmpdir(), 'boneco'), tipos = { '.html': 'text/html', '.js': 'text/javascript' };
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), m = u.pathname.match(/^\/quadro\/([a-z-]+)\/(\d+)$/);
  if (q.method === 'POST' && m) { const d = path.join(fora, m[1]); fs.mkdirSync(d, { recursive: true }); const p = []; q.on('data', (c) => p.push(c)).on('end', () => { fs.writeFileSync(path.join(d, m[2].padStart(2, '0') + '.png'), Buffer.concat(p)); fs.writeFileSync(path.join(d, 'seg.txt'), u.searchParams.get('seg') || '2'); r.end('ok'); }); return; }
  const f = path.join(__dirname, path.basename(u.pathname) || 'index.html'); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', (tipos[path.extname(f)] || 'text/plain') + '; charset=utf-8'); r.setHeader('cache-control', 'no-store'); fs.createReadStream(f).pipe(r);
}).listen(5203, '127.0.0.1', () => console.log('http://localhost:5203'));
