/* Winziger statischer Server zum lokalen Ausprobieren:  node build/server.js
   Danach im Browser http://localhost:8123 oeffnen.
   Im gleichen WLAN kommt auch das Handy ueber http://<IP-des-PCs>:8123 dran. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = process.env.PORT || 8123;
const TYPEN = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png'
};

http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const datei = path.join(ROOT, path.normalize(p).replace(/^[\\/]+/, ''));
  if (!datei.startsWith(ROOT) || !fs.existsSync(datei) || !fs.statSync(datei).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 ' + p);
  }
  res.writeHead(200, {
    'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(datei).pipe(res);
}).listen(PORT, () => {
  console.log('läuft auf http://localhost:' + PORT);
  const os = require('os');
  Object.values(os.networkInterfaces()).flat()
    .filter(n => n && n.family === 'IPv4' && !n.internal)
    .forEach(n => console.log('im WLAN:    http://' + n.address + ':' + PORT));
});
