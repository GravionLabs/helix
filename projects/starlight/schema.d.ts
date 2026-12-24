import type { z } from 'astro/zod';

export declare const featureSchema: z.ZodObject<{
  title: z.ZodString;
  details: z.ZodString;
  link: z.ZodOptional<z.ZodString>;
}>;
export declare const vpHeroSchema: z.ZodObject<{
  name: z.ZodOptional<z.ZodString>;
  text: z.ZodOptional<z.ZodString>;
  tagline: z.ZodOptional<z.ZodString>;
  backdrop: z.ZodOptional<z.ZodBoolean>;
  frame: z.ZodOptional<z.ZodBoolean>;
}>;
/** The extension of Starlight's docs schema: `docsSchema({ extend: helixSchema })`. */
export declare const helixSchema: z.ZodObject<{
  vpHero: z.ZodOptional<typeof vpHeroSchema>;
  features: z.ZodOptional<z.ZodArray<typeof featureSchema>>;
}>;
