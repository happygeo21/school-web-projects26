// Inlines the scripts, styles, fonts and icons into ../index.html (doodle-qr-studio/index.html),
// a single file that works from file://. Run: node doodle-qr-studio/_src/scripts/build.js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (file, encoding) => fs.readFileSync(path.join(ROOT, file), encoding);
const base64 = (file) => read(file).toString('base64');
const inlineScript = (source) => source.replace(/<\/script/gi, '<\\/script');

// The sources are CommonJS modules, so that Node can run the engine as it is. In the page and in its
// workers this stands in for require(). Modules go by their file name alone, whatever folder they are in.
const LOADER = `const modules = {}, loaded = {};
function require(file) {
  const name = file.split('/').pop();
  if (!loaded[name]) {
    const module = { exports: {} };
    modules[name](module);
    loaded[name] = module.exports;
  }
  return loaded[name];
}`;

const scriptsIn = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((file) => file.endsWith('.js')).sort();
const bundle = (dir) =>
  scriptsIn(dir)
    .map((file) => `modules['${file}'] = function (module) {\n${read(`${dir}/${file}`, 'utf8')}};`)
    .join('\n');

function buildPage() {
  const names = [...scriptsIn('src/engine'), ...scriptsIn('src/page')];
  const twice = names.find((name, i) => names.indexOf(name) !== i);
  if (twice) throw new Error(`Two modules are called ${twice}`);

  const parts = {
    style: read('src/page/style.css', 'utf8').replace(
      /url\('?([^')]+\.woff2)'?\)/g,
      (_, file) => `url(data:font/woff2;base64,${base64(path.join('src/page', file))})`,
    ),
    'icon.svg': base64('src/page/icon.svg'),
    'icon.png': base64('src/page/icon.png'),
    jsQR: inlineScript(read('vendor/jsQR.js', 'utf8')),
    'mp4-muxer': inlineScript(read('vendor/mp4-muxer.js', 'utf8')),
    engine: inlineScript(`${LOADER}\n${bundle('src/engine')}`),
    page: inlineScript(`${bundle('src/page')}\nrequire('app.js');`),
  };
  return read('src/page/index.html', 'utf8').replace(/\{\{([\w.-]+)\}\}/g, (_, name) => {
    if (!(name in parts)) throw new Error(`Nothing to put in {{${name}}}`);
    return parts[name];
  });
}

if (require.main === module) {
  const html = buildPage();
  const out = path.join(ROOT, '..', 'index.html');
  fs.writeFileSync(out, html);
  console.log(`${out} ${(html.length / 1024).toFixed(0)} KB`);
}

module.exports = { buildPage };
