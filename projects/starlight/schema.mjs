// The front matter the Hero override reads, as an extension of Starlight's docs schema:
//   docsSchema({ extend: helixSchema })
// `vpHero` holds the three lines of the VitePress hero (name in the brand color, text, tagline); `features` the
// cards below it. `vpHero.backdrop` and `vpHero.frame` are the showcase look (Hero.astro). Both are optional: without `vpHero` the hero shows Starlight's `hero.title` and `hero.tagline`.
import { z } from 'astro/zod';

export const featureSchema = z.object({
  title: z.string(),
  details: z.string(),
  link: z.string().optional(),
});

export const vpHeroSchema = z.object({
  name: z.string().optional(),
  text: z.string().optional(),
  tagline: z.string().optional(),
  // the brand backdrop behind the hero and the window frame around wide media (hero.image.html)
  backdrop: z.boolean().optional(),
  frame: z.boolean().optional(),
});

export const helixSchema = z.object({
  vpHero: vpHeroSchema.optional(),
  features: z.array(featureSchema).optional(),
});
