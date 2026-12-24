import http from 'node:http';
import sirv from 'sirv';
const assets = sirv('.', { dev: true, etag: true });
const server = http.createServer((req, res) => {
  if (
    !/^\/(?:$|index\.html$|icon\.svg$|LICENSE-muse\.txt$|(?:media|topics|posters|build|gym|face)\/[a-zA-Z0-9_./-]+$)/.test(
      req.url.split('?')[0],
    ) ||
    req.url.includes('..')
  ) {
    res.writeHead(404);
    return res.end();
  }
  assets(req, res);
});
const port = Number(process.env.PORT || 4858);
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
