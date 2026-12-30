import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const sha256Hash = content => `'sha256-${createHash('sha256').update(content, 'utf8').digest('base64')}'`;

// Package the original markup, never a visitor's live data or preferences.
// Computes strict SHA-256 CSP hashes for every inlined <style> and <script> block (zero 'unsafe-inline').
export function offlineHTML() {
  const source = read('index.html');
  const cssContent = '\n' + read('style.css');
  const styleHash = sha256Hash(cssContent);

  const scriptEntries = [...source.matchAll(/<script defer src="\.\/([^"]+)"><\/script>/g)]
    .map(match => match[1])
    .filter(file => !['site.js', 'download.js', 'versions.js'].includes(file))
    .map(file => {
      const code = read(file);
      if (/<\/script/i.test(code)) throw Error('Unsafe inline script in ' + file);
      const body = '\n' + code;
      return { tag: `<script>${body}</script>`, hash: sha256Hash(body) };
    });

  const scriptHashes = scriptEntries.map(s => s.hash).join(' ');
  const offlineCsp = `default-src 'none'; script-src ${scriptHashes}; style-src ${styleHash}; img-src data:; base-uri 'none'; form-action 'none'`;
  const notice = read('LICENSE').trimEnd().replaceAll('&', '&amp;').replaceAll('<', '&lt;');

  return source
    .replace(/<meta\b[^>]*\bhttp-equiv\s*=\s*"Content-Security-Policy"[^>]*>/i,
      `<meta http-equiv="Content-Security-Policy" content="${offlineCsp}">`)
    .replace(/<meta\b[^>]*\bname\s*=\s*(?:"robots"|'robots'|robots\b)[^>]*>\s*/gi, '')
    .replace(/<!-- web:head -->[\s\S]*?<!-- \/web:head -->/, () =>
      '<meta name="robots" content="noindex">\n  <style>' + cssContent + '</style>')
    .replace(/ *<!-- web:install -->[\s\S]*?<!-- \/web:install -->\n/, '    <p data-text="fixedVersion"></p>\n')
    .replace(/<a href="\.\/LICENSE" dir="ltr">([^<]+)<\/a>/, (_, label) =>
      '<details dir="ltr" lang="en"><summary>' + label + '</summary><pre>' + notice + '</pre></details>')
    .replace('</body>', () => scriptEntries.map(s => s.tag).join('\n') + '\n</body>');
}

export function buildOffline() {
  writeFileSync('offline.html', offlineHTML());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildOffline();
