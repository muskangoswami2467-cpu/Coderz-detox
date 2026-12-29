import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'netlify-singlefile');

let html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

// 1. Keep single-file <head> ultra-lean for Netlify Drop: inline ONE crisp 48x48 X-Man PNG favicon (~5.6 KB)
//    and remove duplicate large multi-size icon links that bloat <head> with base64 blobs.
const fav48Path = path.join(distDir, 'favicon-48x48.png');
if (fs.existsSync(fav48Path)) {
  const fav48Uri = `data:image/png;base64,${fs.readFileSync(fav48Path).toString('base64')}`;
  html = html.replace(/<link[^>]+href="\/favicon-48x48\.png"[^>]*>/i, () => `<link rel="icon" type="image/png" sizes="48x48" href="${fav48Uri}" />`);
  html = html.replace(/<link[^>]+href="\/favicon-96x96\.png"[^>]*>\s*/gi, '');
  html = html.replace(/<link[^>]+href="\/favicon-192x192\.png"[^>]*>\s*/gi, '');
  html = html.replace(/<link[^>]+href="\/favicon\.ico"[^>]*>\s*/gi, '');
  html = html.replace(/<link[^>]+href="\/apple-touch-icon\.png"[^>]*>/i, () => `<link rel="apple-touch-icon" href="${fav48Uri}" />`);
}

// 2. Inline all stylesheet <link rel="stylesheet" href="/assets/..."> tags cleanly inside <head>
html = html.replace(/<link[^>]+rel="stylesheet"[^>]+href="(\/assets\/[^"]+\.css)"[^>]*>/g, (_m, href) => {
  const cssPath = path.join(distDir, href.replace(/^\//, ''));
  if (!fs.existsSync(cssPath)) return _m;
  const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
  return `<style>${css}</style>`;
});

// 3. Collect all bundled JPG/PNG/WEBP assets as base64 data URIs
const assetsDir = path.join(distDir, 'assets');
const imageReplacements = new Map();
if (fs.existsSync(assetsDir)) {
  for (const file of fs.readdirSync(assetsDir)) {
    if (/\.(jpe?g|png|webp)$/i.test(file)) {
      const ext = path.extname(file).slice(1).toLowerCase();
      const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      const b64 = fs.readFileSync(path.join(assetsDir, file)).toString('base64');
      imageReplacements.set(`/assets/${file}`, `data:${mime};base64,${b64}`);
    }
  }
}

// 4. Extract all module scripts from <head>, inline images, escape HTML5 script-state tokens,
//    and inject the script cleanly at the END of <body> after <div id="root"></div>!
const extractedScripts = [];
html = html.replace(/<script[^>]+src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/g, (_m, src) => {
  const jsPath = path.join(distDir, src.replace(/^\//, ''));
  if (!fs.existsSync(jsPath)) return _m;
  let js = fs.readFileSync(jsPath, 'utf8');
  for (const [assetUrl, dataUri] of imageReplacements.entries()) {
    js = js.split(assetUrl).join(dataUri);
  }
  // CRITICAL: Escape HTML5 script-data parser triggers so the browser never enters
  // double-escaped mode and swallows </script> (fixes blank/broken page on Netlify!).
  js = js
    .replace(/<\/script/gi, '\\x3C/script')
    .replace(/<script/gi, '\\x3Cscript')
    .replace(/<!--/g, '\\x3C!--')
    .replace(/-->/g, '--\\x3E');

  extractedScripts.push(`<script type="module">${js}</script>`);
  return '';
});

// Also remove any leftover modulepreload links pointing to /assets/
html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>/g, '');

// Inject inlined module scripts right before </body> so #root always exists first
if (extractedScripts.length > 0) {
  html = html.replace('</body>', () => `${extractedScripts.join('\n')}\n</body>`);
}

fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'index.html');
fs.writeFileSync(outFile, html, 'utf8');

const sizeBytes = fs.statSync(outFile).size;
console.log(
  `Built single-file Netlify bundle: ${outFile} (${(sizeBytes / 1024).toFixed(1)} KB / ${(sizeBytes / (1024 * 1024)).toFixed(2)} MB)`
);
