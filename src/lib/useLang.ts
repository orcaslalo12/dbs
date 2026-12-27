import { useAtlas } from '../store/atlas';
import { local, type Lang, type Txt } from './i18n';

/** `t` picks the language of a written pair; `d` translates a text that comes from the database. */
export function useLang(): { lang: Lang; t: (text: Txt | string, en?: string) => string; d: (text: string | null | undefined) => string } {
  const lang = useAtlas((s) => s.lang);
  return {
    lang,
    t: (text, en) => (typeof text === 'string' ? (lang === 'es' ? text : en ?? text) : text[lang]),
    d: (text) => local(text, lang),
  };
}
