import { faMarkdown } from "@fortawesome/free-brands-svg-icons";
import {
    faEraser,
    faImage,
    faMagnet,
    faMousePointer,
    faObjectGroup,
    faPen,
    type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { SquareDashed, Workflow } from "@lucide/vue";
import type { Component } from "vue";

import type { useWorkflowStores } from "@/composables/workflowStores";
import type { EditorTool } from "@/stores/workflowEditorToolbarStore";

import { AutoLayoutAction } from "../Actions/stepActions";

export type WorkflowStores = ReturnType<typeof useWorkflowStores>;

export type ToolIcon = IconDefinition | Component | string;

interface BaseToolDescriptor {
    name: string;
    title: string;
    icon: ToolIcon;
    shortcut?: number;
}

export interface ModeToolDescriptor extends BaseToolDescriptor {
    kind: "mode";
    tool: EditorTool;
}

export interface ToggleToolDescriptor extends BaseToolDescriptor {
    kind: "toggle";
    activeTitle: string;
    isActive: (stores: WorkflowStores) => boolean;
    toggle: (stores: WorkflowStores) => void;
}

export interface ActionToolDescriptor extends BaseToolDescriptor {
    kind: "action";
    run: (stores: WorkflowStores) => void;
}

export type ToolDescriptor = ModeToolDescriptor | ToggleToolDescriptor | ActionToolDescriptor;

export const toolGroups: ToolDescriptor[][] = [
    [
        { kind: "mode", tool: "pointer", name: "pointer", title: "Pointer Tool", icon: faMousePointer, shortcut: 1 },
        {
            kind: "toggle",
            name: "toggle_snap",
            title: "Activate snapping",
            activeTitle: "Deactivate snapping",
            icon: faMagnet,
            shortcut: 2,
            isActive: ({ toolbarStore }) => toolbarStore.snapActive,
            toggle: ({ toolbarStore }) => {
                toolbarStore.snapActive = !toolbarStore.snapActive;
            },
        },
    ],
    [
        { kind: "mode", tool: "textComment", name: "text_comment", title: "Text comment", icon: "T", shortcut: 3 },
        {
            kind: "mode",
            tool: "markdownComment",
            name: "markdown_comment",
            title: "Markdown comment",
            icon: faMarkdown,
            shortcut: 4,
        },
        {
            kind: "mode",
            tool: "frameComment",
            name: "frame_comment",
            title: "Frame comment",
            icon: faObjectGroup,
            shortcut: 5,
        },
        { kind: "mode", tool: "outputComment", name: "output_comment", title: "Output comment", icon: faImage },
    ],
    [
        {
            kind: "mode",
            tool: "freehandComment",
            name: "freehand_pen",
            title: "Freehand Pen",
            icon: faPen,
            shortcut: 6,
        },
        {
            kind: "mode",
            tool: "freehandEraser",
            name: "freehand_eraser",
            title: "Freehand Eraser",
            icon: faEraser,
            shortcut: 7,
        },
    ],
    [{ kind: "mode", tool: "boxSelect", name: "box_select", title: "Box Select", icon: SquareDashed, shortcut: 8 }],
    [
        {
            kind: "action",
            name: "auto_layout",
            title: "Auto Layout",
            icon: Workflow,
            shortcut: 9,
            run: ({ undoRedoStore, workflowId }) => undoRedoStore.applyAction(new AutoLayoutAction(workflowId)),
        },
    ],
];

export function toolTitle(descriptor: ToolDescriptor, active?: boolean): string {
    const title = descriptor.kind === "toggle" && active ? descriptor.activeTitle : descriptor.title;
    return descriptor.shortcut ? `${title} (Ctrl + ${descriptor.shortcut})` : title;
}

export function activateTool(descriptor: ToolDescriptor, stores: WorkflowStores) {
    if (descriptor.kind === "mode") {
        if (descriptor.tool === "boxSelect") {
            stores.toolbarStore.boxSelectMode = "add";
        }
        stores.toolbarStore.currentTool = descriptor.tool;
    } else if (descriptor.kind === "toggle") {
        descriptor.toggle(stores);
    } else {
        descriptor.run(stores);
    }
}

export function isToolPressed(descriptor: ToolDescriptor, stores: WorkflowStores): boolean | undefined {
    let pressed: boolean | undefined;
    if (descriptor.kind === "mode") {
        pressed = stores.toolbarStore.currentTool === descriptor.tool;
    } else if (descriptor.kind === "toggle") {
        pressed = descriptor.isActive(stores);
    }
    return pressed;
}
