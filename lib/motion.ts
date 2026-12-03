/** Shared motion tokens for JS-driven animation (framer-motion).
 *  CSS side lives in app/globals.css: --motion-micro/standard/hero,
 *  --motion-ease, --motion-signature-pulse, --motion-signature (collapse). */
export const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const DUR = { micro: 0.15, standard: 0.3, hero: 0.5 } as const;
export const T_MICRO = { duration: DUR.micro, ease: EASE };
export const T_STANDARD = { duration: DUR.standard, ease: EASE };
export const T_HERO = { duration: DUR.hero, ease: EASE };
