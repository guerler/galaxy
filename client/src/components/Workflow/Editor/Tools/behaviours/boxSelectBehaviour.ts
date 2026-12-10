import { AxisAlignedBoundingBox, type Vector } from "@/utils/geometry";

import { AddToSelectionAction, RemoveFromSelectionAction } from "../../Actions/workflowActions";
import { pointsToPositionSize, type ToolBehaviourFactory } from "./toolBehaviour";

export const boxSelectBehaviour: ToolBehaviourFactory = ({
    toolbarStore,
    commentStore,
    stepStore,
    stateStore,
    undoRedoStore,
}) => {
    let start: Vector | null = null;

    function selectInRect() {
        const box = new AxisAlignedBoundingBox();
        box.fitRectangle(toolbarStore.boxSelectRect);

        const comments = commentStore.comments.filter((comment) =>
            box.contains({
                x: comment.position[0],
                y: comment.position[1],
                width: comment.size[0],
                height: comment.size[1],
            }),
        );

        const steps = Object.values(stepStore.steps).filter((step) => {
            const rect = stateStore.stepPosition[step.id];
            return Boolean(
                rect &&
                    step.position &&
                    box.contains({
                        x: step.position.left,
                        y: step.position.top,
                        width: rect.width,
                        height: rect.height,
                    }),
            );
        });

        if (comments.length > 0 || steps.length > 0) {
            const changedSelection = {
                comments: comments.map((comment) => comment.id),
                steps: steps.map((step) => step.id),
            };
            const Action = toolbarStore.boxSelectMode === "add" ? AddToSelectionAction : RemoveFromSelectionAction;
            undoRedoStore.applyAction(new Action(commentStore, stateStore, changedSelection));
        }
    }

    function reset() {
        start = null;
        toolbarStore.resetBoxSelect();
    }

    return {
        activate() {
            toolbarStore.boxSelectMode = "add";
        },
        pointerDown(position) {
            start = position;
        },
        pointerMove(position) {
            if (start) {
                const [[x, y], [width, height]] = pointsToPositionSize(start, position);
                toolbarStore.boxSelectRect = { x, y, width, height };
            }
        },
        pointerUp() {
            if (start) {
                selectInRect();
            }
            reset();
        },
        deactivate: reset,
    };
};
