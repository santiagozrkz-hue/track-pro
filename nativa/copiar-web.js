// Copia la app web (raíz del repo) a www/ para meterla dentro de la app nativa.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www);
const archivos = ['index.html', 'motos.js', 'camaras.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'nosleep.mp4', 'privacidad.html', 'sw.js'];
for (const f of archivos) if (fs.existsSync(path.join(raiz, f))) fs.copyFileSync(path.join(raiz, f), path.join(www, f));
fs.cpSync(path.join(raiz, 'tut'), path.join(www, 'tut'), { recursive: true });
// Librerías dentro de la app: así abre aunque no haya señal desde el primer uso.
const nm = path.join(__dirname, 'node_modules');
fs.mkdirSync(path.join(www, 'lib'));
fs.cpSync(path.join(nm, '@supabase/supabase-js/dist/umd'), path.join(www, 'lib/supabase'), { recursive: true });
fs.cpSync(path.join(nm, 'leaflet/dist'), path.join(www, 'lib/leaflet'), { recursive: true });
fs.cpSync(path.join(raiz, 'lib/pdfjs'), path.join(www, 'lib/pdfjs'), { recursive: true }); // PDF → imágenes al subir papeles
const ix = path.join(www, 'index.html');
let html = fs.readFileSync(ix, 'utf8');
const libs = {
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js': 'lib/supabase/supabase.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css': 'lib/leaflet/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js': 'lib/leaflet/leaflet.js',
};
for (const [url, local] of Object.entries(libs)) {
  if (!html.includes(url)) throw new Error('No encontré ' + url + ' en index.html');
  html = html.split(url).join(local);
}
fs.writeFileSync(ix, html);
// Número de compilación, para avisar cuando haya un APK más nuevo.
fs.writeFileSync(path.join(www, 'build.json'), JSON.stringify({ build: Number(process.env.BUILD_NUMBER || 1) }));
console.log('www listo');
