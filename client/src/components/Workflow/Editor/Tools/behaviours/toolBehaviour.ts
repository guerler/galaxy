import type { useWorkflowStores } from "@/composables/workflowStores";
import { vecMax, vecMin, vecSubtract, type Vector } from "@/utils/geometry";

export type WorkflowStores = ReturnType<typeof useWorkflowStores>;

export interface ToolBehaviour {
    activate?: () => void;
    pointerDown?: (position: Vector) => void;
    pointerMove?: (position: Vector) => void;
    pointerUp?: (position: Vector) => void;
    interrupt?: () => void;
    deactivate?: () => void;
}

export type ToolBehaviourFactory = (stores: WorkflowStores) => ToolBehaviour;

export function pointsToPositionSize(pointA: Vector, pointB: Vector): [Vector, Vector] {
    const pointMin = vecMin(pointA, pointB);
    const pointMax = vecMax(pointA, pointB);
    return [pointMin, vecSubtract(pointMax, pointMin)];
}
