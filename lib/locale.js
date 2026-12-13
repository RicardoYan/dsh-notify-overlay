// UI language: follow DSH's language setting (Settings → General).
//
// The setting is the volatile `preference` field of the
// `@deepseek-ai/dsh-client-locale` row (a cosmokit volatile reference with
// `get()`). It is absent while the user lets the browser decide; the Host cannot
// see the browser, so the operating-system locale stands in.
//
// Strings are `L(zh, en)` values that pick their language when converted to a
// string, so text stored earlier still follows a later language change.
//
// This file is a self-contained copy: plugins never import each other's code.
const LOCALE_ROW = '@deepseek-ai/dsh-client-locale';
/** UI languages translated by this plugin. */
export const LOCALES = ['de', 'en', 'es', 'fr', 'ja', 'pt', 'ru', 'zh'];
let source = () => undefined;
/** Set where the language preference comes from (`() => tag | undefined`). */
export function setLocaleSource(fn) {
    source = typeof fn === 'function' ? fn : () => undefined;
}
export function osLocale() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().locale;
    }
    catch {
        return undefined;
    }
}
/** `'zh'` for any Chinese tag, otherwise `'en'`. */
export function normalizeLocale(tag) {
    const primary = (String(tag ?? '').toLowerCase().split(/[-_]/)[0] ?? '').trim();
    return LOCALES.includes(primary) ? primary : 'en';
}
/** The current UI language: `'zh'` or `'en'`. */
export function lang() {
    let tag;
    try {
        tag = source();
    }
    catch {
        tag = undefined;
    }
    return normalizeLocale(tag ?? osLocale());
}
/** Read the language preference from the loader tree; undefined when unset. */
export function preferenceFromLoader(loader) {
    const entries = loader?.entries?.();
    if (entries === undefined)
        return undefined;
    for (const entry of entries) {
        if (entry?.options?.name !== LOCALE_ROW)
            continue;
        // In 0.3, the resolved config retains the volatile reference. A live
        // undefined preference means automatic language, not the last raw value.
        const stored = (entry.fiber?.effectiveConfig ?? entry.options.config)?.preference;
        const value = stored !== null && typeof stored === 'object' && typeof stored.get === 'function'
            ? stored.get()
            : stored;
        if (typeof value === 'string' && value !== '')
            return value;
    }
    return undefined;
}
/**
 * A string in every language this plugin translates that renders in the current one.
 *
 * Instances are plain values: `String(x)` and template interpolation both pick
 * the language at that moment, which is why stored text follows a later change.
 * `extra` carries the remaining DSH languages; a language it does not name falls
 * back to `en`, so a partially translated sentence never renders half in one
 * language and half in another.
 */
export class Text {
    zh;
    en;
    extra;
    /**
     * @param zh - the Chinese text, or a function rendering it.
     * @param en - the English text, or a function; also the fallback language.
     * @param extra - translations for the other DSH languages.
     */
    constructor(zh, en, extra = {}) {
        this.zh = zh;
        this.en = en;
        this.extra = extra;
    }
    toString() {
        const tag = lang();
        let v = this.en;
        if (tag === 'zh')
            v = this.zh;
        else if (tag !== 'en')
            v = this.extra[tag] ?? this.en;
        return typeof v === 'function' ? v() : v;
    }
}
/**
 * A string that renders in the current language.
 * Interpolated values that are themselves `L(...)` must be passed through `T`
 * (or a function) so they render at display time too, not when this is built.
 * @param zh - Chinese text.
 * @param en - English text, also the fallback for every language not in `extra`.
 * @param extra - translations for the other DSH languages.
 */
export const L = (zh, en, extra) => new Text(zh, en, extra);
/** Tagged template: ``T`...${x}...` `` renders `x` lazily (at display time). */
export const T = (strings, ...values) => () => strings.reduce((out, s, i) => out + s + (i < values.length ? String(values[i]) : ''), '');
