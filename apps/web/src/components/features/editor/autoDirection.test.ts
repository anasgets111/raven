import { getSchema } from "@tiptap/core"
import Mention from "@tiptap/extension-mention"
import StarterKit from "@tiptap/starter-kit"
import { describe, expect, it } from "vitest"
import { blockDirection } from "./autoDirection"

const schema = getSchema([StarterKit, Mention.extend({ name: "userMention" })])
const paragraph = (...children: ReturnType<typeof schema.text>[]) => schema.nodes.paragraph.create(null, children)

describe("blockDirection", () => {
    it("follows prose as it is added after a mention, link or inline code", () => {
        const mention = schema.nodes.userMention.create({ id: "1", label: "Sara" })
        const link = schema.text("example.org", [schema.marks.link.create({ href: "https://example.org" })])
        const code = schema.text("yarn build", [schema.marks.code.create()])
        for (const prefix of [mention, link, code]) {
            expect(blockDirection(paragraph(prefix))).toBe("ltr")
            expect(blockDirection(paragraph(prefix, schema.text(" ١٢٣ 👍 مرحبا")))).toBe("rtl")
        }
    })

    it("skips code blocks in quotes and leaves neutral paragraphs alone", () => {
        const code = schema.nodes.codeBlock.create(null, schema.text("run"))
        const quote = schema.nodes.blockquote.create(null, [code, paragraph(schema.text("שלום"))])
        expect(blockDirection(quote)).toBe("rtl")
        expect(blockDirection(paragraph())).toBeUndefined()
        expect(blockDirection(paragraph(schema.text("123 👍")))).toBeUndefined()
    })
})
