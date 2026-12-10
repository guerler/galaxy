<script setup lang="ts">
import { useEventListener } from "@vueuse/core";
import { computed, ref } from "vue";

import { useWorkflowStores } from "@/composables/workflowStores";
import { Transform, type WorkflowTransform } from "@/utils/geometry";

const props = defineProps<{
    transform: WorkflowTransform;
}>();

const { toolbarStore } = useWorkflowStores();

const inputCatcher = ref<HTMLDivElement>();
const events = ["pointerup", "pointerdown", "pointermove", "pointerleave"] as const;

const inverseCanvasTransform = computed(() =>
    new Transform()
        .translate([props.transform.x, props.transform.y])
        .scale([props.transform.k, props.transform.k])
        .inverse(),
);

const zIndexLow = 0;
const zIndexHigh = 1500;

const zIndex = computed(() =>
    toolbarStore.currentTool === "boxSelect" && !toolbarStore.inputCatcherPressed ? zIndexLow : zIndexHigh,
);

const style = computed(() => ({
    transform: `matrix(${inverseCanvasTransform.value.matrix.join(",")})`,
    "z-index": `${zIndex.value}`,
}));

useEventListener(inputCatcher, [...events], (event: PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    toolbarStore.emitInputCatcherEvent({
        type: event.type as (typeof events)[number],
        position: inverseCanvasTransform.value.apply([event.offsetX, event.offsetY]),
    });
});
</script>

<template>
    <div
        v-if="toolbarStore.inputCatcherActive && toolbarStore.inputCatcherEnabled"
        ref="inputCatcher"
        class="input-catcher"
        :style="style"></div>
</template>

<style scoped lang="scss">
.input-catcher {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: top left;
    width: 100%;
    height: 100%;
    cursor: crosshair;
}
</style>
