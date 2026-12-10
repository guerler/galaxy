import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import { useWorkflowStores } from "@/composables/workflowStores";

import { useToolLogic } from "../useToolLogic";
import { boxSelectBehaviour } from "./boxSelectBehaviour";
import { textCommentBehaviour } from "./commentBehaviour";
import { freehandBehaviour } from "./freehandBehaviour";
import type { WorkflowStores } from "./toolBehaviour";

let stores: WorkflowStores;

beforeEach(() => {
    setActivePinia(createPinia());
    stores = useWorkflowStores("tool-behaviour-test");
});

describe("comment behaviour", () => {
    it("creates a comment from the dragged box, records it and returns to the pointer", () => {
        stores.toolbarStore.currentTool = "textComment";
        const behaviour = textCommentBehaviour(stores);
        behaviour.pointerDown!([50, 40]);
        behaviour.pointerMove!([10, 10]);
        behaviour.pointerUp!([10, 10]);

        const [comment] = stores.commentStore.comments;
        expect(comment).toMatchObject({ type: "text", position: [10, 10], size: [40, 30] });
        expect(stores.undoRedoStore.undoStackLength).toBe(1);
        expect(stores.toolbarStore.currentTool).toBe("pointer");

        stores.undoRedoStore.undo();
        expect(stores.commentStore.comments).toHaveLength(0);
    });

    it("snaps the box when snapping is active", () => {
        stores.toolbarStore.snapActive = true;
        stores.toolbarStore.snapDistance = 10;
        const behaviour = textCommentBehaviour(stores);
        behaviour.pointerDown!([12, 13]);
        behaviour.pointerMove!([47, 38]);
        expect(stores.commentStore.comments[0]).toMatchObject({ position: [10, 10], size: [40, 30] });
    });
});

describe("freehand behaviour", () => {
    it("records a finished line relative to its position and keeps the tool", () => {
        stores.toolbarStore.currentTool = "freehandComment";
        const behaviour = freehandBehaviour(stores);
        behaviour.pointerDown!([100, 100]);
        behaviour.pointerMove!([110, 100]);
        behaviour.pointerMove!([120, 110]);
        behaviour.pointerUp!([120, 110]);

        const [comment] = stores.commentStore.comments;
        expect(comment?.type).toBe("freehand");
        expect(comment?.data).toMatchObject({ thickness: 5 });
        const line = (comment?.data as { line: [number, number][] }).line;
        expect(line[0]).toEqual([100 - comment!.position[0], 100 - comment!.position[1]]);
        expect(stores.undoRedoStore.undoStackLength).toBe(1);
        expect(stores.toolbarStore.currentTool).toBe("freehandComment");
    });
});

describe("box select behaviour", () => {
    it("adds and removes comments inside the box from the selection", () => {
        stores.commentStore.addComments([
            { id: 0, type: "frame", position: [20, 20], size: [10, 10], color: "none", data: { title: "Frame" } },
            { id: 1, type: "frame", position: [200, 200], size: [10, 10], color: "none", data: { title: "Frame" } },
        ]);
        const behaviour = boxSelectBehaviour(stores);
        behaviour.pointerDown!([0, 0]);
        behaviour.pointerMove!([50, 50]);
        expect(stores.toolbarStore.boxSelectRect).toEqual({ x: 0, y: 0, width: 50, height: 50 });
        behaviour.pointerUp!([50, 50]);
        expect(stores.commentStore.multiSelectedCommentIds).toEqual([0]);
        expect(stores.toolbarStore.boxSelectRect).toEqual({ x: 0, y: 0, width: 0, height: 0 });

        stores.toolbarStore.boxSelectMode = "remove";
        behaviour.pointerDown!([0, 0]);
        behaviour.pointerMove!([50, 50]);
        behaviour.pointerUp!([50, 50]);
        expect(stores.commentStore.multiSelectedCommentIds).toEqual([]);
    });
});

describe("useToolLogic", () => {
    it("routes input to the active tool and commits an unfinished comment when the tool changes", () => {
        useToolLogic(stores);
        stores.toolbarStore.currentTool = "frameComment";
        stores.toolbarStore.emitInputCatcherEvent("pointerdown", { type: "pointerdown", position: [0, 0] });
        stores.toolbarStore.emitInputCatcherEvent("pointermove", { type: "pointermove", position: [30, 30] });
        expect(stores.commentStore.comments[0]?.type).toBe("frame");
        expect(stores.undoRedoStore.undoStackLength).toBe(0);

        stores.toolbarStore.currentTool = "pointer";
        expect(stores.undoRedoStore.undoStackLength).toBe(1);
    });
});
