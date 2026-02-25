// ============================================
// WebSocket Calculator Server
// Run: node server.js
// Then open: http://localhost:3000
// ============================================

const http = require('http');
const fs   = require('fs');
const path = require('path');
const WebSocket = require('ws');

// ---------- HTTP server (serves the HTML) ----------
const httpServer = http.createServer((req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    const file = path.join(__dirname, 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

// ---------- WebSocket server ----------
const wss = new WebSocket.Server({ server: httpServer });

wss.on('connection', (ws, req) => {
  const ip = req.socket.remoteAddress;
  console.log(`[+] Client connected: ${ip}`);

  ws.on('message', (raw) => {
    let payload;
    try { payload = JSON.parse(raw); }
    catch { ws.send(JSON.stringify({ error: 'Invalid JSON' })); return; }

    const { num1, num2, operation } = payload;
    const a = parseFloat(num1);
    const b = parseFloat(num2);

    if (isNaN(a) || isNaN(b)) {
      ws.send(JSON.stringify({ error: 'Both inputs must be valid numbers.' }));
      return;
    }

    let result;
    const opSymbol = { add: '+', subtract: '−', multiply: '×', divide: '÷' };

    switch (operation) {
      case 'add':      result = a + b; break;
      case 'subtract': result = a - b; break;
      case 'multiply': result = a * b; break;
      case 'divide':
        if (b === 0) { ws.send(JSON.stringify({ error: 'Division by zero is undefined.' })); return; }
        result = a / b;
        break;
      default:
        ws.send(JSON.stringify({ error: `Unknown operation: ${operation}` })); return;
    }

    result = parseFloat(result.toPrecision(10));

    const response = {
      result,
      expression: `${a} ${opSymbol[operation]} ${b}`,
      operation, num1: a, num2: b,
      timestamp: Date.now(),
    };

    console.log(`   ${response.expression} = ${result}`);
    ws.send(JSON.stringify(response));
  });

  ws.on('close', () => console.log(`[-] Client disconnected: ${ip}`));
  ws.on('error', (err) => console.error(`[!] Error: ${err.message}`));
});

const PORT = 3000;
httpServer.listen(PORT, () => {
  console.log(`\n  WebSocket Calculator`);
  console.log(`  Open → http://localhost:${PORT}\n`);
});
