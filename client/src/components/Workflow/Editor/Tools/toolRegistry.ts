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

import type { EditorTool } from "@/stores/workflowEditorToolbarStore";

import { AutoLayoutAction } from "../Actions/stepActions";
import { boxSelectBehaviour } from "./behaviours/boxSelectBehaviour";
import {
    frameCommentBehaviour,
    markdownCommentBehaviour,
    outputCommentBehaviour,
    textCommentBehaviour,
} from "./behaviours/commentBehaviour";
import { freehandBehaviour } from "./behaviours/freehandBehaviour";
import type { ToolBehaviourFactory, WorkflowStores } from "./behaviours/toolBehaviour";

import BoxSelectModeOption from "./Options/BoxSelectModeOption.vue";
import ColorOption from "./Options/ColorOption.vue";
import FreehandStrokeOptions from "./Options/FreehandStrokeOptions.vue";
import RemoveFreehandOption from "./Options/RemoveFreehandOption.vue";
import SnapDistanceOption from "./Options/SnapDistanceOption.vue";
import TextSizeOption from "./Options/TextSizeOption.vue";
import TextStyleOption from "./Options/TextStyleOption.vue";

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
    options: Component[];
    behaviour?: ToolBehaviourFactory;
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
        {
            kind: "mode",
            tool: "pointer",
            name: "pointer",
            title: "Pointer Tool",
            icon: faMousePointer,
            shortcut: 1,
            options: [SnapDistanceOption],
        },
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
        {
            kind: "mode",
            tool: "textComment",
            behaviour: textCommentBehaviour,
            name: "text_comment",
            title: "Text comment",
            icon: "T",
            shortcut: 3,
            options: [SnapDistanceOption, TextStyleOption, ColorOption, TextSizeOption],
        },
        {
            kind: "mode",
            tool: "markdownComment",
            behaviour: markdownCommentBehaviour,
            name: "markdown_comment",
            title: "Markdown comment",
            icon: faMarkdown,
            shortcut: 4,
            options: [SnapDistanceOption, ColorOption],
        },
        {
            kind: "mode",
            tool: "frameComment",
            behaviour: frameCommentBehaviour,
            name: "frame_comment",
            title: "Frame comment",
            icon: faObjectGroup,
            shortcut: 5,
            options: [SnapDistanceOption, ColorOption],
        },
        {
            kind: "mode",
            tool: "outputComment",
            behaviour: outputCommentBehaviour,
            name: "output_comment",
            title: "Output comment",
            icon: faImage,
            options: [SnapDistanceOption],
        },
    ],
    [
        {
            kind: "mode",
            tool: "freehandComment",
            behaviour: freehandBehaviour,
            name: "freehand_pen",
            title: "Freehand Pen",
            icon: faPen,
            shortcut: 6,
            options: [ColorOption, FreehandStrokeOptions, RemoveFreehandOption],
        },
        {
            kind: "mode",
            tool: "freehandEraser",
            name: "freehand_eraser",
            title: "Freehand Eraser",
            icon: faEraser,
            shortcut: 7,
            options: [RemoveFreehandOption],
        },
    ],
    [
        {
            kind: "mode",
            tool: "boxSelect",
            behaviour: boxSelectBehaviour,
            name: "box_select",
            title: "Box Select",
            icon: SquareDashed,
            shortcut: 8,
            options: [BoxSelectModeOption],
        },
    ],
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

export const modeTools: ModeToolDescriptor[] = toolGroups
    .flat()
    .filter((descriptor): descriptor is ModeToolDescriptor => descriptor.kind === "mode");

export function toolOptions(tool: EditorTool): Component[] {
    return modeTools.find((descriptor) => descriptor.tool === tool)?.options ?? [];
}
