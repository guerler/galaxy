import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import { type InputCatcherEvent, useWorkflowEditorToolbarStore } from "./workflowEditorToolbarStore";

describe("workflowEditorToolbarStore", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it("has an input catcher event bus", () => {
        const toolbarStore = useWorkflowEditorToolbarStore("mock-workflow-id");

        const receivedEvents: InputCatcherEvent[] = [];

        toolbarStore.onInputCatcherEvent("pointerdown", (e) => receivedEvents.push(e));
        toolbarStore.onInputCatcherEvent("pointerup", (e) => receivedEvents.push(e));
        toolbarStore.onInputCatcherEvent("pointermove", (e) => receivedEvents.push(e));
        toolbarStore.onInputCatcherEvent("interrupt", (e) => receivedEvents.push(e));

        toolbarStore.emitInputCatcherEvent({ type: "pointerdown", position: [100, 200] });
        expect(receivedEvents).toEqual([{ type: "pointerdown", position: [100, 200] }]);

        toolbarStore.emitInputCatcherEvent({ type: "pointermove", position: [0, 0] });
        toolbarStore.emitInputCatcherEvent({ type: "pointerup", position: [0, 0] });
        toolbarStore.emitInputCatcherEvent({ type: "interrupt" });

        expect(receivedEvents.map((event) => event.type)).toEqual([
            "pointerdown",
            "pointermove",
            "pointerup",
            "interrupt",
        ]);
    });

    it("activates the input catcher for tools and interrupts input when it stops receiving it", () => {
        const toolbarStore = useWorkflowEditorToolbarStore("mock-workflow-id");
        const interrupts: InputCatcherEvent[] = [];
        toolbarStore.onInputCatcherEvent("interrupt", (e) => interrupts.push(e));

        expect(toolbarStore.inputCatcherActive).toBe(false);
        toolbarStore.currentTool = "freehandComment";
        expect(toolbarStore.inputCatcherActive).toBe(true);

        toolbarStore.emitInputCatcherEvent({ type: "pointerdown", position: [0, 0] });
        expect(toolbarStore.inputCatcherPressed).toBe(true);

        toolbarStore.inputCatcherTemporarilyDisabled = true;
        expect(interrupts).toHaveLength(1);
        expect(toolbarStore.inputCatcherPressed).toBe(false);
    });
});
