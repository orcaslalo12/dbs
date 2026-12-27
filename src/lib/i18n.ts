import es from '../data/es.json';

export type Lang = 'es' | 'en';
/** A text written in both languages, side by side. */
export interface Txt { es: string; en: string }
export const tx = (es: string, en: string): Txt => ({ es, en });

const dictionary = es as Record<string, string>;
/** Database texts are stored in English. `es.json` holds the Spanish version of each one. */
export const local = (text: string | null | undefined, lang: Lang) => (!text ? '' : lang === 'es' ? dictionary[text] ?? text : text);
export const hasSpanish = (text: string) => text in dictionary;
