// Ordena los escritos para el panel Pages CMS:
//  1. "nombre" (oculto): el título, o "[st] primeras palabras…" si no tiene título.
//  2. "fecha": la pasa a dd/mm/aaaa si se entiende.
// Solo toca esas dos líneas; el resto del archivo queda igual.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'src/content/escritos';
const PALABRAS = 6;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const anio = (a) => (a < 100 ? 2000 + a : a);
function armar(a, m, d) {
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d ? f : null;
}
function leerFecha(valor) {
  const t = String(valor).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return armar(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})\s*[-/.\s]\s*(\d{1,2})\s*[-/.\s]\s*(\d{2,4})$/);
  if (m) return armar(anio(+m[3]), +m[2], +m[1]);
  m = t.match(/^(\d{1,2})\s*(?:de\s+)?([a-z]+)\.?\s*(?:del?\s+)?(\d{2,4})$/);
  if (m) {
    const mes = MESES.indexOf(m[2].slice(0, 3).replace('set', 'sep')) + 1;
    if (mes) return armar(anio(+m[3]), mes, +m[1]);
  }
  return null;
}
const dosDigitos = (n) => String(n).padStart(2, '0');
const ddmmaaaa = (f) => `${dosDigitos(f.getUTCDate())}/${dosDigitos(f.getUTCMonth() + 1)}/${f.getUTCFullYear()}`;

function valor(crudo) {
  const v = crudo.trim();
  if (v.startsWith('"') && v.endsWith('"') && v.length > 1) {
    try { return JSON.parse(v); } catch { return v.slice(1, -1); }
  }
  if (v.startsWith("'") && v.endsWith("'") && v.length > 1) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}

function primerasPalabras(html) {
  const texto = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  const palabras = texto.split(' ').filter(Boolean);
  return palabras.slice(0, PALABRAS).join(' ') + (palabras.length > PALABRAS ? '…' : '');
}

let cambiados = 0;
for (const archivo of readdirSync(DIR).filter((f) => f.endsWith('.md'))) {
  const ruta = join(DIR, archivo);
  const original = readFileSync(ruta, 'utf8');
  const m = original.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n[\s\S]*)?$/);
  if (!m) continue;

  const lineas = m[1].split(/\r?\n/);
  const cuerpo = m[2] ?? '';
  const buscar = (clave) => lineas.findIndex((l) => l.startsWith(clave + ':'));
  const leer = (clave) => {
    const i = buscar(clave);
    return i === -1 ? '' : valor(lineas[i].slice(clave.length + 1));
  };

  // 1. nombre para el panel
  const titulo = leer('titulo');
  const inicio = primerasPalabras(cuerpo);
  const nombre = titulo ? titulo : inicio ? `[st] ${inicio}` : '[st]';
  const lineaNombre = `nombre: ${JSON.stringify(nombre)}`;
  const iNombre = buscar('nombre');
  if (iNombre === -1) lineas.push(lineaNombre);
  else lineas[iNombre] = lineaNombre;

  // 2. fecha en dd/mm/aaaa
  const iFecha = buscar('fecha');
  if (iFecha !== -1) {
    const f = leerFecha(leer('fecha'));
    if (f) lineas[iFecha] = `fecha: ${ddmmaaaa(f)}`;
  }

  const nuevo = `---\n${lineas.join('\n')}\n---${cuerpo}`;
  if (nuevo !== original) {
    writeFileSync(ruta, nuevo);
    cambiados++;
    console.log(`ordenado: ${archivo} -> ${nombre}`);
  }
}
console.log(`${cambiados} archivo(s) actualizado(s).`);
