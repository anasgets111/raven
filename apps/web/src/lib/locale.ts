type Boot = { lang?: string; layout_direction?: string }

/** The page direction from the boot. A boot without it (an older server) stays left to right. */
export const layoutDirection = (boot: Boot): "ltr" | "rtl" => (boot.layout_direction === "rtl" ? "rtl" : "ltr")

/** 1 left to right, -1 right to left. A horizontal distance times this is measured along the line. */
export const lineSign = (direction: string): 1 | -1 => (direction === "rtl" ? -1 : 1)

/**
 * Puts the user's language and direction on the html tag. The server page already has them,
 * but the dev server, the offline shell and the native app start from a plain html file.
 */
export const applyLocale = (boot: Boot) => {
    document.documentElement.lang = boot.lang || "en"
    document.documentElement.dir = layoutDirection(boot)
}

const FIRST_LETTER = /\p{L}/u
const RIGHT_TO_LEFT_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u

/**
 * The direction of text someone wrote, from its first letter: Arabic, Hebrew and the like
 * read right to left, every other letter left to right. Text with no letters (empty, emoji,
 * numbers) gives undefined, so it keeps the interface direction. `dir="auto"` and CSS can't
 * do that last part: browsers turn such text left to right.
 */
export const textDirection = (text: string | null | undefined): "ltr" | "rtl" | undefined => {
    const letter = text?.match(FIRST_LETTER)?.[0]
    if (!letter) return undefined
    return RIGHT_TO_LEFT_LETTER.test(letter) ? "rtl" : "ltr"
}

/** "https://…", "www.…" or a bare domain such as "example.com/report". */
const URL_WORD = /^(https?:\/\/|www\.)|\w\.[a-z]{2,}(\/|$)/i

/**
 * The words of a plain-text preview, marking mentions and links. Plain text doesn't show where a
 * mention's name ends, so an @ or # takes the words after it that read its way. In "@Sara ok تمام",
 * "ok" counts as part of the name; the message itself knows better.
 */
const plainTextWords = (text: string) => {
    let mention: ReturnType<typeof textDirection> | null = null
    return text.split(/(\s+)/).map((word) => {
        const direction = textDirection(word)
        const start = /^[@#]/.test(word) || URL_WORD.test(word)
        if (/^[@#]/.test(word)) mention = direction
        else if (direction && direction !== mention) mention = null
        return { word, start, named: mention !== null || URL_WORD.test(word) }
    })
}

/** The direction of a plain-text preview, past a leading mention, link, `code` or emoji. */
export const plainTextDirection = (text: string): "ltr" | "rtl" | undefined => {
    for (const { word, named } of plainTextWords(text.replace(/`[^`]*`/g, " "))) {
        const direction = textDirection(word)
        if (direction && !named) return direction
    }
    return textDirection(text)
}

/** Each mention and link in first-strong isolates, so "@Sara" keeps its @ in front in an Arabic preview. */
export const isolateMentions = (text: string): string => {
    let out = "", gap = "", open = false
    for (const { word, start, named } of plainTextWords(text)) {
        if (!word.trim()) {
            gap += word
            continue
        }
        if (open && (!named || start)) {
            out += "\u2069"
            open = false
        }
        out += gap
        gap = ""
        if (named && !open) {
            out += "\u2068"
            open = true
        }
        out += word
    }
    return out + (open ? "\u2069" : "") + gap
}

/**
 * Month and day names, and "2 hours ago", for the languages Raven is translated into. Each one
 * is its own small file, loaded only for that language. English is built into dayjs.
 * Keyed by Frappe's language codes.
 */
const DATE_LOCALES: Record<string, () => Promise<{ default: { name: string } }>> = {
    ar: () => import("dayjs/locale/ar"),
    de: () => import("dayjs/locale/de"),
    es: () => import("dayjs/locale/es"),
    fa: () => import("dayjs/locale/fa"),
    fr: () => import("dayjs/locale/fr"),
    hi: () => import("dayjs/locale/hi"),
    id: () => import("dayjs/locale/id"),
    "pt-BR": () => import("dayjs/locale/pt-br"),
    tr: () => import("dayjs/locale/tr"),
    zh: () => import("dayjs/locale/zh-cn"),
}

/** The languages Raven ships translations for. English is the source language. */
export const translatedLanguages = (): string[] => ["en", ...Object.keys(DATE_LOCALES)]

/** The dayjs locale name for a language, loaded if it is not English. "en" when there is none. */
export const loadDateLocale = async (lang = "en"): Promise<string> => {
    const load = DATE_LOCALES[lang] ?? DATE_LOCALES[lang.split("-")[0]]
    if (!load) return "en"
    try {
        return (await load()).default.name
    } catch {
        // Offline before the file was cached: dates show in English.
        return "en"
    }
}
