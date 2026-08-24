const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const failures = [];
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const authStore = read('app/store/auth.store.js');
if (/localStorage\.setItem[\s\S]{0,240}(?:accessToken|refreshToken)/i.test(authStore)) failures.push('auth.store.js persists browser credentials');
if (!/LEGACY_STORAGE_KEY[\s\S]*localStorage\.removeItem\(LEGACY_STORAGE_KEY\)/i.test(authStore)) failures.push('legacy persisted credential cleanup missing');
if (!/sessionStatus/.test(read('app/providers/AuthProvider.jsx'))) failures.push('cookie-session restoration state missing');
if (!/sessionStatus/.test(read('app/routes/route-guards.jsx'))) failures.push('route guards can redirect before session restoration');
if (!/production[\s\S]*COOKIE_REFRESH_MODE|COOKIE_REFRESH_MODE[\s\S]*production/i.test(read('app/config/env.js'))) failures.push('production cookie-refresh build gate missing');
if (!/withCredentials\s*:\s*cookieRefreshMode/.test(read('shared/api/http.js'))) failures.push('HTTP client must include credential cookie in cookie refresh mode');

for (const file of walk(root).filter((p) => /\.(?:js|jsx)$/i.test(p))) {
  const text = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file);
  if (/localStorage\.setItem\s*\([^\n]{0,300}(?:accessToken|refreshToken)/i.test(text) || /sessionStorage\.setItem\s*\([^\n]{0,300}(?:accessToken|refreshToken)/i.test(text)) {
    failures.push(`${rel}: token persistence pattern detected`);
  }
}

if (failures.length) {
  console.error('Phase 1 frontend security gate: FAIL');
  failures.forEach((f) => console.error(` - ${f}`));
  process.exit(1);
}
console.log('Phase 1 frontend security gate: PASS');
