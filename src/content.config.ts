import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Cada escrito es un archivo .md dentro de src/content/escritos
// (los crea el panel Pages CMS).
const escritos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/escritos' }),
  schema: z.object({
    titulo: z.string().nullish(),
    fecha: z.coerce.date(),
    imagen: z.string().nullish(),
    alineacion: z.string().nullish(),
  }),
});

export const collections = { escritos };
