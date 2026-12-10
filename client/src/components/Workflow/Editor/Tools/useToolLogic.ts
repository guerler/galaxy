import { watch } from "vue";

import type { EditorTool } from "@/stores/workflowEditorToolbarStore";

import type { ToolBehaviour, WorkflowStores } from "./behaviours/toolBehaviour";
import { modeTools } from "./toolRegistry";

export function useToolLogic(stores: WorkflowStores) {
    const { toolbarStore } = stores;

    const behaviours = new Map<EditorTool, ToolBehaviour>();
    modeTools.forEach((descriptor) => {
        if (descriptor.behaviour) {
            behaviours.set(descriptor.tool, descriptor.behaviour(stores));
        }
    });

    function activeBehaviour() {
        return behaviours.get(toolbarStore.currentTool);
    }

    watch(
        () => toolbarStore.currentTool,
        (tool, previousTool) => {
            behaviours.get(previousTool)?.deactivate?.();
            behaviours.get(tool)?.activate?.();
        },
        { flush: "sync" },
    );

    toolbarStore.onInputCatcherEvent("pointerdown", ({ position }) => activeBehaviour()?.pointerDown?.(position));
    toolbarStore.onInputCatcherEvent("pointermove", ({ position }) => activeBehaviour()?.pointerMove?.(position));
    toolbarStore.onInputCatcherEvent("pointerup", ({ position }) => activeBehaviour()?.pointerUp?.(position));
    toolbarStore.onInputCatcherEvent("pointerleave", () => activeBehaviour()?.interrupt?.());
    toolbarStore.onInputCatcherEvent("interrupt", () => activeBehaviour()?.interrupt?.());
}
