<script setup lang="ts">
import { faTrashAlt } from "@fortawesome/free-regular-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import type { Position, UseElementBoundingReturn } from "@vueuse/core";
import { computed, inject, reactive, ref, watch } from "vue";

import { GalaxyApi, type HDADetailed } from "@/api";
import { fetchDatasetDetails } from "@/api/datasets";
import { useDatatypesMapper } from "@/composables/datatypesMapper";
import { useWorkflowStores } from "@/composables/workflowStores";
import { getAppRoot } from "@/onload/loadConfig";
import type { OutputWorkflowComment } from "@/stores/workflowEditorCommentStore";

import { invocationOutputKey } from "./outputComment";
import { useResizable } from "./useResizable";
import { keepFocusOnButtonPress } from "./utilities";

import GButton from "@/components/BaseComponents/GButton.vue";
import GButtonGroup from "@/components/BaseComponents/GButtonGroup.vue";
import DraggablePan from "@/components/Workflow/Editor/DraggablePan.vue";

const props = defineProps<{
    comment: OutputWorkflowComment;
    rootOffset: UseElementBoundingReturn;
    scale: number;
    readonly?: boolean;
}>();

const emit = defineEmits<{
    (e: "change", data: OutputWorkflowComment["data"]): void;
    (e: "resize", size: [number, number]): void;
    (e: "move", position: [number, number]): void;
    (e: "pan-by", position: { x: number; y: number }): void;
    (e: "remove"): void;
}>();

const resizeContainer = ref<HTMLDivElement>();

useResizable(
    resizeContainer,
    computed(() => props.comment.size),
    ([width, height]) => {
        emit("resize", [width, height]);
    },
);

const { commentStore, stepStore } = useWorkflowStores();
const { datatypesMapper } = useDatatypesMapper();
const invocationOutput = inject(invocationOutputKey, null);

const outputOptions = computed(() =>
    Object.values(stepStore.steps).flatMap((step) =>
        step.outputs.map((output) => ({
            value: `${step.id}:${output.name}`,
            text: `${step.id + 1}: ${step.label || step.name} / ${output.name}`,
        })),
    ),
);

const selectedValue = computed(() =>
    props.comment.data.step !== null && props.comment.data.output_name
        ? `${props.comment.data.step}:${props.comment.data.output_name}`
        : "",
);

const title = computed(
    () => outputOptions.value.find((option) => option.value === selectedValue.value)?.text ?? "Output not found",
);

const invocationStep = computed(() =>
    invocationOutput?.invocation.value.steps.find((step) => step.order_index === props.comment.data.step),
);

const stepState = computed(() =>
    props.comment.data.step !== null ? invocationOutput?.steps.value[props.comment.data.step]?.state : undefined,
);

const dataset = ref<HDADetailed | null>(null);

watch(
    () => [invocationStep.value?.id, stepState.value, props.comment.data.output_name] as const,
    async ([stepId, _state, outputName]) => {
        dataset.value = null;
        if (stepId && outputName) {
            const { data } = await GalaxyApi().GET("/api/invocations/steps/{step_id}", {
                params: { path: { step_id: stepId } },
            });
            const output = data?.outputs[outputName];
            if (output?.src === "hda") {
                dataset.value = await fetchDatasetDetails({ id: output.id });
            }
        }
    },
    { immediate: true },
);

const thumbnail = computed(() => {
    let url: string | null = null;
    const item = dataset.value;
    if (
        item &&
        item.state === "ok" &&
        item.extension &&
        !item.deleted &&
        datatypesMapper.value?.isSubTypeOfAny(item.extension, ["galaxy.datatypes.images.Image"])
    ) {
        url = `${getAppRoot()}api/datasets/${item.id}/display?preview=true`;
    }
    return url;
});

const message = computed(() => {
    let text = "Select a step output";
    if (dataset.value) {
        text = `${dataset.value.name} (${dataset.value.extension}, ${dataset.value.state})`;
    } else if (invocationOutput) {
        text = stepState.value ?? "Not scheduled";
    } else if (selectedValue.value) {
        text = "Output preview";
    }
    return text;
});

function onSelect(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    const separator = value.indexOf(":");
    emit("change", { step: parseInt(value.slice(0, separator)), output_name: value.slice(separator + 1) });
}

function onMove(position: { x: number; y: number }) {
    emit("move", [position.x, position.y]);
}

const position = computed(() => ({ x: props.comment.position[0], y: props.comment.position[1] }));
</script>

<template>
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
    <div class="output-workflow-comment" @mousedown="keepFocusOnButtonPress">
        <div
            ref="resizeContainer"
            class="resize-container"
            :class="{
                resizable: !props.readonly,
                'prevent-zoom': !props.readonly,
                'multi-selected': commentStore.getCommentMultiSelected(props.comment.id),
            }">
            <DraggablePan
                v-if="!props.readonly"
                :root-offset="reactive(props.rootOffset)"
                :scale="props.scale"
                :position="position"
                :selected="commentStore.getCommentMultiSelected(props.comment.id)"
                class="draggable-pan"
                @move="onMove"
                @pan-by="(p: Position) => emit('pan-by', p)" />

            <div class="output-header">
                <select
                    v-if="!props.readonly"
                    class="output-select prevent-zoom"
                    title="Step output"
                    :value="selectedValue"
                    @change="onSelect">
                    <option value="" disabled>Select a step output</option>
                    <option v-for="option in outputOptions" :key="option.value" :value="option.value">
                        {{ option.text }}
                    </option>
                </select>
                <span v-else class="output-title" :title="title">{{ title }}</span>
            </div>

            <div class="output-body">
                <img v-if="thumbnail" :src="thumbnail" alt="" loading="lazy" />
                <span v-else class="output-message">{{ message }}</span>
            </div>
        </div>

        <GButtonGroup v-if="!props.readonly" class="style-buttons">
            <GButton
                class="button prevent-zoom"
                color="blue"
                outline
                title="Delete comment"
                @click="() => emit('remove')">
                <FontAwesomeIcon :icon="faTrashAlt" class="prevent-zoom" />
            </GButton>
        </GButtonGroup>
    </div>
</template>

<style scoped lang="scss">
@import "@/style/scss/theme/blue.scss";
@import "buttonGroup.scss";

.output-workflow-comment {
    position: absolute;
    width: 100%;
    height: 100%;

    &:focus-within {
        .resize-container {
            resize: both;
        }

        .style-buttons {
            visibility: visible;
        }
    }

    .style-buttons {
        visibility: hidden;
        @include button-group-style;
    }
}

.resize-container {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 6rem;
    min-height: 4rem;
    position: relative;
    overflow: hidden;
    z-index: 50;
    background-color: $white;
    border: solid 2px $brand-primary;
    border-radius: 0.25rem;

    .draggable-pan {
        cursor: move;
        position: absolute;
        width: 100%;
        height: 100%;
        top: 0;
    }

    &.multi-selected {
        box-shadow:
            0 0 0 2px $white,
            0 0 0 4px lighten($brand-info, 20%);
    }
}

.output-header {
    position: relative;
    padding: 0.25rem 0.5rem;
    border-bottom: solid 1px $border-color;
    color: $brand-primary;
    font-weight: bold;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    .output-select {
        width: 100%;
    }
}

.output-body {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.25rem;

    img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
    }

    .output-message {
        color: $text-muted;
        text-align: center;
    }
}
</style>
