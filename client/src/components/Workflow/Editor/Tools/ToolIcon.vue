<script setup lang="ts">
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { type Component, computed } from "vue";

import type { ToolIconSource } from "./toolRegistry";

const props = defineProps<{
    icon: ToolIconSource;
}>();

function isIconDefinition(icon: ToolIconSource): icon is IconDefinition {
    return typeof icon === "object" && "iconName" in icon && "prefix" in icon;
}

const faIcon = computed(() => (isIconDefinition(props.icon) ? props.icon : null));
const textIcon = computed(() => (typeof props.icon === "string" ? props.icon : null));
const componentIcon = computed(() => (!faIcon.value && textIcon.value === null ? (props.icon as Component) : null));
</script>

<template>
    <FontAwesomeIcon v-if="faIcon" :icon="faIcon" size="lg" />
    <span v-else-if="textIcon !== null" class="tool-icon-text">{{ textIcon }}</span>
    <component :is="componentIcon" v-else />
</template>

<style scoped lang="scss">
.tool-icon-text {
    font-size: 1.2rem;
    font-weight: bold;
}
</style>
