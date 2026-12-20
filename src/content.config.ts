import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const anio = (a: number) => (a < 100 ? 2000 + a : a);

function armar(a: number, m: number, d: number): Date | null {
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d ? f : null;
}

// Entiende la fecha escrita de varias formas:
// 20/02/2022 · 20-2-22 · 20.02.2022 · 20 de febrero de 2022 · 20 set 2022 · 2022-02-20
export function leerFecha(valor: unknown): Date | null {
  if (valor instanceof Date) return isNaN(valor.valueOf()) ? null : valor;
  if (typeof valor !== 'string') return null;
  const t = valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return armar(+m[1], +m[2], +m[3]);

  m = t.match(/^(\d{1,2})\s*[-/.\s]\s*(\d{1,2})\s*[-/.\s]\s*(\d{2,4})$/);
  if (m) return armar(anio(+m[3]), +m[2], +m[1]);

  m = t.match(/^(\d{1,2})\s*(?:de\s+)?([a-z]+)\.?\s*(?:del?\s+)?(\d{2,4})$/);
  if (m) {
    const corto = m[2].slice(0, 3).replace('set', 'sep');
    const mes = MESES.indexOf(corto) + 1;
    if (mes) return armar(anio(+m[3]), mes, +m[1]);
  }
  return null;
}

// Cada escrito es un archivo .md dentro de src/content/escritos
// (los crea el panel Pages CMS).
const escritos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/escritos' }),
  schema: z
    .object({
      titulo: z.string().nullish(),
      fecha: z.union([z.date(), z.string(), z.number()]).nullish(),
      imagen: z.string().nullish(),
      alineacion: z.string().nullish(),
    })
    .transform((d) => ({
      ...d,
      // Si la fecha no se entiende, se muestra tal cual la escribiste.
      fechaTexto: d.fecha == null ? null : String(d.fecha),
      fecha: leerFecha(d.fecha),
    })),
});

export const collections = { escritos };
