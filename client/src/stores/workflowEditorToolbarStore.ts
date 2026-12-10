import { computed, getCurrentScope, onScopeDispose, reactive, ref, watch } from "vue";

import { useMagicKeys } from "@/composables/useMagicKeys";
import { useUserLocalStorage } from "@/composables/userLocalStorage";
import type { Rectangle } from "@/utils/geometry";

import { defineScopedStore } from "./scopedStore";
import type { WorkflowCommentColor } from "./workflowEditorCommentStore";

export const SNAP_DISTANCES = [10, 20, 50, 100, 200] as const;
export type SnapDistance = (typeof SNAP_DISTANCES)[number];

export type CommentTool =
    | "textComment"
    | "markdownComment"
    | "frameComment"
    | "outputComment"
    | "freehandComment"
    | "freehandEraser";
export type EditorTool = "pointer" | "boxSelect" | CommentTool;
export type InputCatcherPointerEventType = "pointerdown" | "pointerup" | "pointermove" | "pointerleave";

export type InputCatcherEvent =
    | { type: InputCatcherPointerEventType; position: [number, number] }
    | { type: "interrupt" };

export type InputCatcherEventType = InputCatcherEvent["type"];

type InputCatcherCallback<T extends InputCatcherEventType> = (event: Extract<InputCatcherEvent, { type: T }>) => void;

interface InputCatcherEventListener {
    type: InputCatcherEventType;
    callback: (event: InputCatcherEvent) => void;
}

export type WorkflowEditorToolbarStore = ReturnType<typeof useWorkflowEditorToolbarStore>;

export const useWorkflowEditorToolbarStore = defineScopedStore("workflowEditorToolbarStore", () => {
    const snapActive = useUserLocalStorage("workflow-editor-toolbar-snap-active", false);
    const currentTool = ref<EditorTool>("pointer");
    const inputCatcherActive = computed(() => currentTool.value !== "pointer");
    const inputCatcherEventListeners = new Set<InputCatcherEventListener>();
    const snapDistance = ref<SnapDistance>(10);
    const toolbarVisible = useUserLocalStorage("workflow-editor-toolbar-visible", true);
    const boxSelectMode = ref<"add" | "remove">("add");
    const boxSelectRect = ref<Rectangle>({ x: 0, y: 0, width: 0, height: 0 });

    const commentOptions = reactive({
        bold: false,
        italic: false,
        color: "none" as WorkflowCommentColor,
        textSize: 2,
        lineThickness: 5,
        smoothing: 2,
    });

    const inputCatcherPressed = ref(false);

    function resetBoxSelect() {
        boxSelectRect.value = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
        };
    }

    function onInputCatcherEvent<T extends InputCatcherEventType>(type: T, callback: InputCatcherCallback<T>) {
        const listener = {
            type,
            callback: callback as InputCatcherEventListener["callback"],
        };

        inputCatcherEventListeners.add(listener);

        if (getCurrentScope()) {
            onScopeDispose(() => {
                inputCatcherEventListeners.delete(listener);
            });
        }
    }

    function emitInputCatcherEvent(event: InputCatcherEvent) {
        inputCatcherEventListeners.forEach((listener) => {
            if (listener.type === event.type) {
                listener.callback(event);
            }
        });
    }

    const { shift, space, alt, ctrl } = useMagicKeys();
    const modifierPressed = computed(() => shift?.value || space?.value || alt?.value || ctrl?.value);
    const inputCatcherTemporarilyDisabled = ref(false);

    const inputCatcherEnabled = computed(() => !modifierPressed.value && !inputCatcherTemporarilyDisabled.value);

    watch(
        () => inputCatcherActive.value && inputCatcherEnabled.value,
        (receivingInput) => {
            if (!receivingInput) {
                emitInputCatcherEvent({ type: "interrupt" });
            }
        },
        { flush: "sync" },
    );

    onInputCatcherEvent("pointerdown", () => (inputCatcherPressed.value = true));
    onInputCatcherEvent("pointerup", () => (inputCatcherPressed.value = false));
    onInputCatcherEvent("interrupt", () => (inputCatcherPressed.value = false));

    return {
        toolbarVisible,
        snapActive,
        snapDistance,
        currentTool,
        inputCatcherActive,
        inputCatcherEnabled,
        inputCatcherTemporarilyDisabled,
        commentOptions,
        inputCatcherPressed,
        onInputCatcherEvent,
        emitInputCatcherEvent,
        boxSelectMode,
        boxSelectRect,
        resetBoxSelect,
    };
});
