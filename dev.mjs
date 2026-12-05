import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serverDir = path.join(__dirname, 'server');
const clientDir = path.join(__dirname, 'client');
const viteBin = path.join(clientDir, 'node_modules', 'vite', 'bin', 'vite.js');

function startProcess(label, colorCode, args, cwd, extraEnv = {}) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...extraEnv },
    stdio: ['inherit', 'pipe', 'pipe'],
    windowsHide: false,
  });

  const prefix = `\x1b[${colorCode}m[${label}]\x1b[0m`;

  const pipeLines = (stream, target) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        target.write(`${prefix} ${line}\n`);
      }
    });
    stream.on('end', () => {
      if (buffer) target.write(`${prefix} ${buffer}\n`);
    });
  };

  pipeLines(child.stdout, process.stdout);
  pipeLines(child.stderr, process.stderr);

  child.on('exit', (code) => {
    console.log(`${prefix} exited with code ${code ?? 0}`);
  });

  return child;
}

console.log('\n\x1b[33m======================================================\x1b[0m');
console.log('\x1b[33m  VELOR PERFUMES — STARTING TWO SEPARATE PORTALS\x1b[0m');
console.log('  User Storefront : \x1b[36mhttp://localhost:5173/\x1b[0m');
console.log('  Admin Portal    : \x1b[32mhttp://localhost:5174/\x1b[0m');
console.log('  Backend API     : \x1b[35mhttp://localhost:5000/\x1b[0m');
console.log('\x1b[33m======================================================\x1b[0m\n');

const serverProc = startProcess('SERVER', '35', ['--watch', 'server.js'], serverDir);
const userProc = startProcess('USER  ', '36', [viteBin], clientDir, { VITE_PORTAL: 'user' });
const adminProc = startProcess('ADMIN ', '32', [viteBin], clientDir, { VITE_PORTAL: 'admin' });

function shutdown() {
  if (!serverProc.killed) serverProc.kill();
  if (!userProc.killed) userProc.kill();
  if (!adminProc.killed) adminProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
