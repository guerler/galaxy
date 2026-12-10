import { useMagicKeys, whenever } from "@vueuse/core";

import type { ToolDescriptor } from "./toolRegistry";

const NON_TEXT_INPUT_TYPES = ["button", "checkbox", "color", "radio", "range", "reset", "submit"];

export function isEditableElement(element: Element | null): boolean {
    let editable = false;
    if (element instanceof HTMLElement) {
        editable =
            element.isContentEditable ||
            element instanceof HTMLTextAreaElement ||
            element instanceof HTMLSelectElement ||
            (element instanceof HTMLInputElement && !NON_TEXT_INPUT_TYPES.includes(element.type));
    }
    return editable;
}

export function useToolShortcuts(descriptors: ToolDescriptor[], onShortcut: (descriptor: ToolDescriptor) => void) {
    const keys = useMagicKeys();
    descriptors.forEach((descriptor) => {
        if (descriptor.shortcut) {
            whenever(keys[`ctrl_${descriptor.shortcut}`]!, () => {
                if (!isEditableElement(document.activeElement)) {
                    onShortcut(descriptor);
                }
            });
        }
    });
}
