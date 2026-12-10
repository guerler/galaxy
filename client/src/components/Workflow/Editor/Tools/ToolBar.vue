<script setup lang="ts">
import { faChevronDown, faChevronUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { storeToRefs } from "pinia";
import { computed, watch } from "vue";

import { useWorkflowStores } from "@/composables/workflowStores";

import { activateTool, isToolPressed, toolGroups, toolOptions, toolTitle } from "./toolRegistry";
import { useToolLogic } from "./useToolLogic";
import { useToolShortcuts } from "./useToolShortcuts";

import SelectionOptions from "./SelectionOptions.vue";
import ToolIcon from "./ToolIcon.vue";
import GButton from "@/components/BaseComponents/GButton.vue";
import GButtonGroup from "@/components/BaseComponents/GButtonGroup.vue";

const stores = useWorkflowStores();
const { toolbarStore } = stores;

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

useToolLogic();

const toggleVisibilityButtonTitle = computed(() => (toolbarVisible.value ? "Hide Toolbar" : "Show Toolbar"));

const activeOptions = computed(() => toolOptions(toolbarStore.currentTool));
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
            <SelectionOptions />
            <component :is="option" v-for="(option, index) in activeOptions" :key="index" />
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
    }
}
</style>
