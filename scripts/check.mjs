// Zero-dependency lint, asset integrity, and preview smoke tests for Odd Tuple.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const runLint = args.size === 0 || args.has('--lint');
const runTest = args.size === 0 || args.has('--test');

const failures = [];
let checksRun = 0;

function pass(label) {
  checksRun += 1;
  console.log(`  PASS  ${label}`);
}

function fail(label, detail) {
  checksRun += 1;
  failures.push({ label, detail });
  console.error(`  FAIL  ${label}${detail ? `\n        ${detail}` : ''}`);
}

async function listFiles(dir, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      await listFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

function runNodeCheck(filePath) {
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, ['--check', filePath], { stdio: 'pipe' });
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('close', (code) => resolvePromise({ ok: code === 0, stderr: stderr.trim() }));
  });
}

function getFreePort() {
  return new Promise((resolvePromise, reject) => {
    const srv = createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolvePromise(port));
    });
  });
}

async function lintSuite() {
  console.log('\n[Lint & Static Checks]');
  const allFiles = await listFiles(ROOT);

  // 1. Validate JSON files
  const jsonFiles = allFiles.filter((f) => extname(f) === '.json');
  for (const file of jsonFiles) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    try {
      JSON.parse(await readFile(file, 'utf8'));
      pass(`JSON syntax: ${rel}`);
    } catch (err) {
      fail(`JSON syntax: ${rel}`, err.message);
    }
  }

  // 2. JavaScript syntax (--check) & basic lint rules
  const jsFiles = allFiles.filter((f) => ['.js', '.mjs'].includes(extname(f)));
  const browserJs = new Set(['main.js', 'privacy.js', 'assets/audio.js', 'games/ember.js', 'games/orbit.js']);
  for (const file of jsFiles) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    const syntax = await runNodeCheck(file);
    if (syntax.ok) {
      pass(`JS syntax: ${rel}`);
    } else {
      fail(`JS syntax: ${rel}`, syntax.stderr);
    }

    const src = await readFile(file, 'utf8');
    if (/^(<<<<<<<|=======|>>>>>>>)/m.test(src)) {
      fail(`No merge markers: ${rel}`, 'Found git conflict marker');
    }
    if (/^\s*debugger\s*;?\s*$/m.test(src)) {
      fail(`No debugger statement: ${rel}`, 'Remove debugger statement');
    }
    if (browserJs.has(rel) && /\bconsole\.log\s*\(/.test(src)) {
      fail(`No console.log in browser JS: ${rel}`, 'Remove debug console.log');
    }
  }

  // 3. CSS brace balance & local url(...) references
  const cssFiles = allFiles.filter((f) => extname(f) === '.css');
  for (const file of cssFiles) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    const css = await readFile(file, 'utf8');
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const opens = (stripped.match(/\{/g) || []).length;
    const closes = (stripped.match(/\}/g) || []).length;
    if (opens === closes && opens > 0) {
      pass(`CSS braces balanced: ${rel} (${opens} blocks)`);
    } else {
      fail(`CSS braces balanced: ${rel}`, `Found ${opens} '{' vs ${closes} '}'`);
    }

    const missingUrls = [];
    for (const match of stripped.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
      const ref = match[1].trim();
      if (/^(https?:|data:|#)/i.test(ref)) continue;
      const clean = ref.split(/[?#]/)[0];
      const target = resolve(dirname(file), clean);
      if (!existsSync(target)) missingUrls.push(ref);
    }
    if (missingUrls.length === 0) {
      pass(`CSS asset references valid: ${rel}`);
    } else {
      fail(`CSS asset references valid: ${rel}`, `Missing: ${missingUrls.join(', ')}`);
    }
  }

  // 4. HTML structure & local asset integrity
  const htmlPath = join(ROOT, 'index.html');
  const html = await readFile(htmlPath, 'utf8');
  if (/^\s*<!doctype html>/i.test(html) && /<title>[^<]+<\/title>/i.test(html) && /<meta[^>]+name=["']viewport["']/i.test(html)) {
    pass('HTML document structure & meta tags: index.html');
  } else {
    fail('HTML document structure & meta tags: index.html', 'Missing doctype, title, or viewport meta');
  }

  const missingRefs = [];
  for (const match of html.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/gi)) {
    const ref = match[1].trim();
    if (/^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    const target = resolve(ROOT, clean.replace(/^\//, ''));
    if (!existsSync(target)) missingRefs.push(ref);
  }
  if (missingRefs.length === 0) {
    pass('HTML local asset references valid: index.html');
  } else {
    fail('HTML local asset references valid: index.html', `Missing: ${missingRefs.join(', ')}`);
  }

  // Match the static footer against the entity recorded for Steamworks.
  const accounts = await readFile(join(ROOT, 'ACCOUNTS.md'), 'utf8');
  const steamCompany = accounts.match(/\*\*Steamworks\*\*.*Legal entity: `([^`]+)`/)?.[1];
  const footerCompany = html.match(/<p id="company-name">([^<]+)<\/p>/)?.[1];
  const legal = await readFile(join(ROOT, 'privacy.js'), 'utf8');
  if (steamCompany && footerCompany === steamCompany && !/Odd Tuple Games S\.R\.L\.|Pixelilor|00000000|J00\/0000/.test(html + legal)) {
    pass('Steamworks company matches footer and sample details are absent');
  } else {
    fail('Company details', 'Check the Steamworks entry, footer and legal notices');
  }

  // 5. WebVTT subtitle format validation
  const vttFiles = allFiles.filter((f) => extname(f) === '.vtt');
  for (const file of vttFiles) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    const text = (await readFile(file, 'utf8')).replace(/^\uFEFF/, '');
    const hasHeader = text.startsWith('WEBVTT');
    const cues = text.match(/\d{2}:\d{2}(?::\d{2})?\.\d{3}\s+-->\s+\d{2}:\d{2}(?::\d{2})?\.\d{3}/g) || [];
    if (hasHeader && cues.length > 0) {
      pass(`WebVTT format: ${rel} (${cues.length} cues)`);
    } else {
      fail(`WebVTT format: ${rel}`, 'Missing WEBVTT header or valid cue timestamps');
    }
  }
}

async function testSuite() {
  console.log('\n[Preview Server Smoke Tests]');
  const port = await getFreePort();
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, [join(ROOT, 'preview.mjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    await new Promise((resolvePromise, reject) => {
      const timeout = setTimeout(() => reject(new Error('Preview server timed out starting')), 5000);
      server.stdout.on('data', (chunk) => {
        if (String(chunk).includes(`127.0.0.1:${port}`)) {
          clearTimeout(timeout);
          resolvePromise();
        }
      });
      server.on('exit', (code) => {
        clearTimeout(timeout);
        reject(new Error(`Preview server exited early with code ${code}`));
      });
    });

    const expectedOk = [
      ['/', 'text/html'],
      ['/style.css', 'text/css'],
      ['/privacy.css', 'text/css'],
      ['/main.js', 'text/javascript'],
      ['/privacy.js', 'text/javascript'],
      ['/games/ember.js', 'text/javascript'],
      ['/games/orbit.js', 'text/javascript'],
      ['/assets/tuple.svg', 'image/svg+xml'],
      ['/assets/dust-trailer-en.vtt', 'text/vtt']
    ];

    for (const [path, mime] of expectedOk) {
      const res = await fetch(base + path, { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      if (res.status === 200 && ct.includes(mime)) {
        pass(`GET/HEAD ${path} -> 200 (${mime})`);
      } else {
        fail(`GET/HEAD ${path}`, `Expected 200 ${mime}, got ${res.status} ${ct}`);
      }
    }

    // Verify byte-range streaming for trailer video
    const rangeRes = await fetch(`${base}/assets/dust-trailer-en.mp4`, {
      headers: { Range: 'bytes=0-15' }
    });
    const rangeBuf = await rangeRes.arrayBuffer();
    if (rangeRes.status === 206 && rangeBuf.byteLength === 16) {
      pass('Range request /assets/dust-trailer-en.mp4 -> 206 (16 bytes)');
    } else {
      fail('Range request /assets/dust-trailer-en.mp4', `Expected 206 (16 bytes), got ${rangeRes.status} (${rangeBuf.byteLength} bytes)`);
    }

    // Verify non-public files are blocked (404)
    for (const blocked of ['/README.md', '/DEPLOYMENT.md', '/package.json', '/.git/config', '/scripts/check.mjs']) {
      const res = await fetch(base + blocked, { method: 'HEAD' });
      if (res.status === 404) {
        pass(`Blocked non-public path ${blocked} -> 404`);
      } else {
        fail(`Blocked non-public path ${blocked}`, `Expected 404, got ${res.status}`);
      }
    }
  } finally {
    server.kill();
  }
}

async function main() {
  const started = performance.now();
  if (runLint) await lintSuite();
  if (runTest) await testSuite();
  const elapsed = ((performance.now() - started) / 1000).toFixed(2);
  console.log(`\nCompleted ${checksRun} checks in ${elapsed}s (${failures.length} failed).`);
  if (failures.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
