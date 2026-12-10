<script setup lang="ts">
import { faChevronDown, faChevronUp, faClone, faTimes, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { storeToRefs } from "pinia";
import { computed, watch } from "vue";

import { RemoveAllFreehandCommentsAction } from "@/components/Workflow/Editor/Actions/commentActions";
import { useUid } from "@/composables/utils/uid";
import { useWorkflowStores } from "@/composables/workflowStores";
import type { WorkflowCommentColor } from "@/stores/workflowEditorCommentStore";
import { match } from "@/utils/utils";

import { activateTool, isToolPressed, toolGroups, toolTitle } from "./toolRegistry";
import { useSelectionOperations } from "./useSelectionOperations";
import { useToolLogic } from "./useToolLogic";
import { useToolShortcuts } from "./useToolShortcuts";

import GFormInput from "@/components/BaseComponents/Form/GFormInput.vue";
import GButton from "@/components/BaseComponents/GButton.vue";
import GButtonGroup from "@/components/BaseComponents/GButtonGroup.vue";
import ColorSelector from "@/components/Workflow/Editor/Comments/ColorSelector.vue";
import ToolIcon from "@/components/Workflow/Editor/Tools/ToolIcon.vue";

const stores = useWorkflowStores();
const { toolbarStore, undoRedoStore, commentStore } = stores;

const { commentOptions } = toolbarStore;
const { toolbarVisible } = storeToRefs(toolbarStore);

useToolShortcuts(toolGroups.flat(), (descriptor) => activateTool(descriptor, stores));

watch(
    () => toolbarStore.currentTool,
    (currentTool) => {
        if (currentTool === "pointer") {
            toolbarStore.inputCatcherActive = false;
        } else {
            toolbarStore.inputCatcherActive = true;
        }
    },
);

const snappingDistanceId = useUid("snapping-distance-");

const snappingDistanceRangeValue = computed({
    get() {
        return match(toolbarStore.snapDistance, {
            10: () => "1",
            20: () => "2",
            50: () => "3",
            100: () => "4",
            200: () => "5",
        });
    },
    set(value) {
        toolbarStore.snapDistance = match(parseInt(value), {
            1: () => 10,
            2: () => 20,
            3: () => 50,
            4: () => 100,
            5: () => 200,
        });
    },
});

const fontSizeId = useUid("font-size-");

const fontSize = computed({
    get() {
        return `${commentOptions.textSize}`;
    },
    set(value) {
        commentOptions.textSize = parseInt(value);
    },
});

const thicknessId = useUid("thickness-");

// Range inputs give strings; the freehand tool reads these as numbers
const lineThickness = computed({
    get() {
        return `${commentOptions.lineThickness}`;
    },
    set(value) {
        commentOptions.lineThickness = parseInt(value);
    },
});

const smoothingId = useUid("smoothing-");

const smoothing = computed({
    get() {
        return `${commentOptions.smoothing}`;
    },
    set(value) {
        commentOptions.smoothing = parseInt(value);
    },
});

function onRemoveAllFreehand() {
    undoRedoStore.applyAction(new RemoveAllFreehandCommentsAction(commentStore));
}

useToolLogic();

const toggleVisibilityButtonTitle = computed(() => (toolbarVisible.value ? "Hide Toolbar" : "Show Toolbar"));

const { anySelected, selectedCountText, deleteSelection, deselectAll, duplicateSelection } = useSelectionOperations();
</script>

<template>
    <div class="workflow-editor-toolbar">
        <div class="tools">
            <template v-if="toolbarVisible">
                <GButtonGroup v-for="(group, index) in toolGroups" :key="index" vertical>
                    <GButton
                        v-for="descriptor in group"
                        :key="descriptor.name"
                        tooltip
                        tooltip-placement="right"
                        outline
                        color="blue"
                        class="button"
                        :data-tool="descriptor.name"
                        :title="toolTitle(descriptor, isToolPressed(descriptor, stores))"
                        :pressed="isToolPressed(descriptor, stores)"
                        @click="activateTool(descriptor, stores)">
                        <ToolIcon :icon="descriptor.icon" />
                    </GButton>
                </GButtonGroup>
            </template>

            <GButton
                tooltip
                tooltip-placement="right"
                outline
                color="blue"
                class="toggle-visibility-button"
                :title="toggleVisibilityButtonTitle"
                @click="toolbarVisible = !toolbarVisible">
                <FontAwesomeIcon v-if="toolbarVisible" :icon="faChevronUp" />
                <FontAwesomeIcon v-else :icon="faChevronDown" />
            </GButton>
        </div>
        <div v-if="toolbarVisible" class="options">
            <div v-if="anySelected" class="selection-options">
                <span>{{ selectedCountText }}</span>

                <GButtonGroup>
                    <GButton class="button" title="clear selection" @click="deselectAll">
                        Clear <FontAwesomeIcon :icon="faTimes" />
                    </GButton>
                    <GButton class="button" title="duplicate selected" @click="duplicateSelection">
                        Duplicate <FontAwesomeIcon :icon="faClone" />
                    </GButton>
                    <GButton class="button" title="delete selected" @click="deleteSelection">
                        Delete <FontAwesomeIcon :icon="faTrash" />
                    </GButton>
                </GButtonGroup>
            </div>

            <div
                v-if="
                    toolbarStore.snapActive &&
                    !['freehandComment', 'freehandEraser', 'boxSelect'].includes(toolbarStore.currentTool)
                "
                class="option wide">
                <label :for="snappingDistanceId" class="flex-label">
                    <span class="font-weight-bold">Snapping Distance</span>
                    {{ toolbarStore.snapDistance }} pixels
                </label>
                <GFormInput
                    :id="snappingDistanceId"
                    v-model="snappingDistanceRangeValue"
                    data-option="snapping-distance"
                    type="range"
                    min="1"
                    max="5"
                    step="1" />
            </div>

            <div v-if="toolbarStore.currentTool === 'textComment'" class="option buttons">
                <GButtonGroup>
                    <GButton
                        v-model:pressed="commentOptions.bold"
                        outline
                        color="blue"
                        class="button font-weight-bold"
                        data-option="toggle-bold">
                        Bold
                    </GButton>
                    <GButton
                        v-model:pressed="commentOptions.italic"
                        outline
                        color="blue"
                        class="button font-italic"
                        data-option="toggle-italic">
                        Italic
                    </GButton>
                </GButtonGroup>
            </div>

            <div
                v-if="!['pointer', 'freehandEraser', 'boxSelect'].includes(toolbarStore.currentTool)"
                class="option buttons">
                <ColorSelector
                    :color="commentOptions.color"
                    class="color-selector"
                    @set-color="(color: WorkflowCommentColor) => (commentOptions.color = color)" />
            </div>

            <div v-if="toolbarStore.currentTool === 'textComment'" class="option small">
                <label :for="fontSizeId" class="flex-label">
                    <span class="font-weight-bold">Text Size</span>
                    {{ commentOptions.textSize }}00%
                </label>
                <GFormInput
                    :id="fontSizeId"
                    v-model="fontSize"
                    data-option="font-size"
                    type="range"
                    min="1"
                    max="5"
                    step="1" />
            </div>

            <div v-if="toolbarStore.currentTool === 'freehandComment'" class="option small">
                <label :for="thicknessId" class="flex-label">
                    <span class="font-weight-bold">Size</span>
                    {{ commentOptions.lineThickness }} pixels
                </label>
                <GFormInput
                    :id="thicknessId"
                    v-model="lineThickness"
                    data-option="line-thickness"
                    type="range"
                    min="4"
                    max="20"
                    step="1" />
            </div>

            <div v-if="toolbarStore.currentTool === 'freehandComment'" class="option small">
                <label :for="smoothingId" class="flex-label">
                    <span class="font-weight-bold">Smoothing</span>
                    {{ commentOptions.smoothing }}
                </label>
                <GFormInput
                    :id="smoothingId"
                    v-model="smoothing"
                    data-option="smoothing"
                    type="range"
                    min="1"
                    max="10"
                    step="1" />
            </div>

            <div v-if="['freehandComment', 'freehandEraser'].includes(toolbarStore.currentTool)" class="option buttons">
                <GButton
                    class="button"
                    data-option="remove-freehand"
                    title="Remove all freehand comments"
                    @click="onRemoveAllFreehand">
                    Remove all
                </GButton>
            </div>

            <div v-if="toolbarStore.currentTool === 'boxSelect'" class="option buttons">
                <GButtonGroup>
                    <GButton
                        :pressed="toolbarStore.boxSelectMode === 'add'"
                        class="button"
                        outline
                        color="blue"
                        data-option="select-mode-add"
                        title="add items to selection"
                        @click="toolbarStore.boxSelectMode = 'add'">
                        Add to selection
                    </GButton>
                    <GButton
                        :pressed="toolbarStore.boxSelectMode === 'remove'"
                        class="button"
                        outline
                        color="blue"
                        data-option="select-mode-remove"
                        title="remove items from selection"
                        @click="toolbarStore.boxSelectMode = 'remove'">
                        Remove from selection
                    </GButton>
                </GButtonGroup>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@import "@/style/scss/theme/blue.scss";

.workflow-editor-toolbar {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2000;
    pointer-events: none;
    display: flex;
    width: 100%;

    .tools {
        display: flex;
        flex-direction: column;
        padding: 0.25rem;
        gap: 0.25rem;
        pointer-events: auto;

        .button {
            padding: 0;
            display: grid;
            place-items: center;
            height: 2.25rem;
            width: 2.25rem;
        }

        &:deep(.btn-outline-primary) {
            &:not(.active) {
                background-color: $workflow-editor-bg;

                &:hover {
                    background-color: $brand-primary;
                }
            }
        }
    }

    .toggle-visibility-button {
        height: 1.5rem;
        display: grid;
        place-items: center;
        padding: 0;
        width: 2.25rem;
    }

    .options {
        display: flex;
        height: 3rem;
        padding: 0.25rem;
        gap: 1rem;
        pointer-events: auto;

        .option {
            display: flex;
            flex-direction: column;
            position: relative;

            &.small {
                width: 6rem;
            }

            &.wide {
                width: 12rem;
            }

            label {
                margin-bottom: 0;
            }

            &:not(:last-child)::after {
                content: "";
                position: absolute;
                top: 0.5rem;
                bottom: 0.5rem;
                width: 0;
                right: calc(-0.5rem - 1px);
                align-self: stretch;
                border: 1px solid $border-color;
            }

            &.buttons {
                flex-direction: row;
                align-items: center;
            }

            .button {
                height: 2rem;
                padding: 0 0.5rem;
            }

            &:deep(.btn-outline-primary) {
                &:not(.active) {
                    background-color: $workflow-editor-bg;
                }

                &:hover {
                    background-color: $brand-primary;
                }
            }
        }
    }

    .selection-options {
        flex: 1;
        pointer-events: none;
        display: flex;
        padding: 0.25rem;
        gap: 0.25rem;
        align-items: flex-start;
        flex-direction: column-reverse;
        align-self: flex-start;

        > * {
            pointer-events: auto;
        }

        .button {
            height: 2rem;
            padding: 0 0.5rem;
        }
    }
}

.flex-label {
    display: flex;
    justify-content: space-between;
}

.color-selector {
    position: relative;
}
</style>
