import { describe, expect, it } from "vitest";

import { toolGroups, toolTitle } from "./toolRegistry";
import { isEditableElement } from "./useToolShortcuts";

const descriptors = toolGroups.flat();

describe("toolRegistry", () => {
    it("has unique names and shortcuts", () => {
        const names = descriptors.map((descriptor) => descriptor.name);
        const shortcuts = descriptors.flatMap((descriptor) => (descriptor.shortcut ? [descriptor.shortcut] : []));
        expect(new Set(names).size).toBe(names.length);
        expect(new Set(shortcuts).size).toBe(shortcuts.length);
    });

    it("adds the shortcut to the title and switches toggle titles", () => {
        const snap = descriptors.find((descriptor) => descriptor.name === "toggle_snap")!;
        const output = descriptors.find((descriptor) => descriptor.name === "output_comment")!;
        expect(toolTitle(snap, false)).toBe("Activate snapping (Ctrl + 2)");
        expect(toolTitle(snap, true)).toBe("Deactivate snapping (Ctrl + 2)");
        expect(toolTitle(output)).toBe("Output comment");
    });
});

describe("isEditableElement", () => {
    it("treats text fields as editable and buttons or ranges as not", () => {
        const make = (html: string) => {
            const container = document.createElement("div");
            container.innerHTML = html;
            return container.firstElementChild;
        };
        expect(isEditableElement(make("<input type='text'>"))).toBe(true);
        expect(isEditableElement(make("<textarea></textarea>"))).toBe(true);
        expect(isEditableElement(make("<select></select>"))).toBe(true);
        expect(isEditableElement(make("<input type='range'>"))).toBe(false);
        expect(isEditableElement(make("<button></button>"))).toBe(false);
        expect(isEditableElement(null)).toBe(false);
    });
});
