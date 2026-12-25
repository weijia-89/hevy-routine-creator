'use strict';

// Serves app/ on localhost: a real http origin, so storage and downloads act as on the live site.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const app = path.join(__dirname, '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const file = path.join(app, pathname === '/' ? 'index.html' : pathname);
  fs.readFile(file, (err, body) => {
    res.writeHead(err ? 404 : 200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(err ? '' : body);
  });
}).listen(Number(process.argv[2]), '127.0.0.1');
