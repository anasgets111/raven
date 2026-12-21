import { Extension } from "@tiptap/core"
import type { Node } from "@tiptap/pm/model"
import { Plugin } from "@tiptap/pm/state"
import { Decoration, DecorationSet } from "@tiptap/pm/view"
import { textDirection } from "@lib/locale"

/** Blocks that take their direction from their own text. The message renderer uses the same set. */
const AUTO_DIRECTION_NODES = new Set(["paragraph", "heading", "blockquote", "bulletList", "orderedList", "listItem"])

/** Prefer prose. If there is none, use the first mention, link or code with a letter. */
export const blockDirection = (node: Node) => {
    let direction: ReturnType<typeof textDirection>
    let fallback: ReturnType<typeof textDirection>
    node.descendants((child) => {
        if (direction) return false
        // Mentions are atoms, so their labels aren't part of textContent.
        if (child.type.name === "userMention" || child.type.name === "channelMention") {
            fallback ??= textDirection(child.attrs.label ?? child.attrs.id)
        } else if (child.type.spec.code || child.marks.some((mark) => mark.type.spec.code || mark.type.name === "link")) {
            fallback ??= textDirection(child.textContent)
            return false
        } else if (child.isText) {
            direction = textDirection(child.text)
        }
    })
    return direction ?? fallback
}

/**
 * Each paragraph, list and quote reads in its own language's direction while typing, like
 * the sent message will. An empty paragraph gets no direction, so the caret starts on the
 * interface's side. This only marks the screen: the saved HTML has no dir, so saving an
 * unchanged edit does not mark the message as edited.
 */
export const AutoDirection = Extension.create({
    name: "autoDirection",

    addProseMirrorPlugins() {
        return [
            new Plugin({
                props: {
                    decorations: ({ doc }) => {
                        const decorations: Decoration[] = []
                        doc.descendants((node, position) => {
                            if (!AUTO_DIRECTION_NODES.has(node.type.name)) return
                            const dir = blockDirection(node)
                            if (dir) decorations.push(Decoration.node(position, position + node.nodeSize, { dir }))
                        })
                        return DecorationSet.create(doc, decorations)
                    },
                },
            }),
        ]
    },
})
