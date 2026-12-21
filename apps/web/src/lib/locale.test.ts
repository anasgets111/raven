import { describe, expect, it } from "vitest"
import { isolateMentions, plainTextDirection, textDirection } from "./locale"

describe("textDirection", () => {
    it("follows the first letter, past any numbers, emoji or punctuation before it", () => {
        expect(textDirection("مرحبا Hello")).toBe("rtl")
        expect(textDirection("Hello مرحبا")).toBe("ltr")
        expect(textDirection("123 👍 مرحبا")).toBe("rtl")
        expect(textDirection("שלום")).toBe("rtl")
    })

    it("gives nothing for text with no letters, so it keeps the interface direction", () => {
        expect(textDirection("")).toBeUndefined()
        expect(textDirection("👍 123")).toBeUndefined()
    })
})

describe("plainTextDirection", () => {
    it("reads past a leading mention, link, code or emoji, as the message does", () => {
        expect(plainTextDirection("@Sara مرحبا!")).toBe("rtl")
        expect(plainTextDirection("@Sara Ahmed مرحبا")).toBe("rtl")
        expect(plainTextDirection("@سارة hello")).toBe("ltr")
        expect(plainTextDirection("https://example.org/ راجع `git pull` هنا")).toBe("rtl")
        expect(plainTextDirection("example.com/report هذا رابط")).toBe("rtl")
        expect(plainTextDirection("🇪🇬 👋🏽 👨‍👩‍👧 ☺️ مرحبا!")).toBe("rtl")
        expect(plainTextDirection("@Sara")).toBe("ltr")
        expect(plainTextDirection("🇪🇬")).toBeUndefined()
        expect(isolateMentions("@Sara Ahmed مرحبا @علي https://example.org/ ok")).toBe(
            "\u2068@Sara Ahmed\u2069 مرحبا \u2068@علي\u2069 \u2068https://example.org/\u2069 ok",
        )
    })
})
