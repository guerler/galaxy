import type { WorkflowComment } from "@/stores/workflowEditorCommentStore";
import type { WorkflowEditorToolbarStore } from "@/stores/workflowEditorToolbarStore";
import { assertDefined } from "@/utils/assertions";
import { vecSnap, type Vector } from "@/utils/geometry";

import { AddCommentAction } from "../../Actions/commentActions";
import { pointsToPositionSize, type ToolBehaviourFactory } from "./toolBehaviour";

type CommentOptions = WorkflowEditorToolbarStore["commentOptions"];
type BoxComment = Exclude<WorkflowComment, { type: "freehand" }>;
type InitialComment = Pick<BoxComment, "type" | "data">;

export function createCommentBehaviour(
    initialComment: (options: CommentOptions) => InitialComment,
): ToolBehaviourFactory {
    return ({ toolbarStore, commentStore, undoRedoStore }) => {
        let start: Vector | null = null;
        let commentId: number | null = null;

        function commit() {
            if (commentId !== null) {
                const comment = commentStore.commentsRecord[commentId];
                assertDefined(comment);
                undoRedoStore.applyAction(new AddCommentAction(commentStore, comment));
            }
            commentId = null;
            start = null;
        }

        return {
            pointerDown(position) {
                start = position;
                if (commentId === null) {
                    const comment = {
                        id: commentStore.highestCommentId + 1,
                        position,
                        size: [0, 0] as Vector,
                        color: toolbarStore.commentOptions.color,
                        ...initialComment(toolbarStore.commentOptions),
                    };
                    commentStore.createComment(comment);
                    commentId = comment.id;
                }
            },
            pointerMove(position) {
                if (start && commentId !== null) {
                    let pointA = start;
                    let pointB = position;
                    if (toolbarStore.snapActive) {
                        pointA = vecSnap(pointA, toolbarStore.snapDistance);
                        pointB = vecSnap(pointB, toolbarStore.snapDistance);
                    }
                    const [commentPosition, size] = pointsToPositionSize(pointA, pointB);
                    commentStore.changePosition(commentId, commentPosition);
                    commentStore.changeSize(commentId, size);
                }
            },
            pointerUp() {
                commit();
                toolbarStore.currentTool = "pointer";
            },
            deactivate: commit,
        };
    };
}

export const textCommentBehaviour = createCommentBehaviour((options) => ({
    type: "text",
    data: {
        size: options.textSize,
        text: "Enter Text",
        bold: options.bold || undefined,
        italic: options.italic || undefined,
    },
}));

export const markdownCommentBehaviour = createCommentBehaviour(() => ({
    type: "markdown",
    data: { text: "*Enter Text*" },
}));

export const frameCommentBehaviour = createCommentBehaviour(() => ({
    type: "frame",
    data: { title: "Frame" },
}));

export const outputCommentBehaviour = createCommentBehaviour(() => ({
    type: "output",
    data: { step: null, output_name: null },
}));
