<script setup lang="ts">
import { faDownload } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

import { useToast } from "@/composables/toast";
import { absPath } from "@/utils/redirect";

import { exportFilename, exportGraph, graphToMermaid, graphToYaml, mermaidSizeWarning } from "./historyGraphFormats";
import type { HistoryGraphResponse } from "./historyGraphMapper";

import GDropdown from "@/components/BaseComponents/GDropdown.vue";
import GDropdownItem from "@/components/BaseComponents/GDropdownItem.vue";

interface Props {
    graph: HistoryGraphResponse | null | undefined;
    historyId: string;
    historyName: string;
    seedSrc?: string;
    seedId?: string;
}

const props = defineProps<Props>();

const { warning } = useToast();

function download(text: string, extension: string, type: string) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFilename(props.historyName, extension);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function exported() {
    return exportGraph(props.graph!, {
        historyId: props.historyId,
        historyName: props.historyName,
        galaxyUrl: absPath("/"),
        created: new Date(),
        seedSrc: props.seedSrc,
        seedId: props.seedId,
    });
}

function downloadYaml() {
    download(graphToYaml(exported()), "yml", "application/yaml");
}

function downloadMermaid() {
    const graph = exported();
    const text = graphToMermaid(graph);
    const tooLarge = mermaidSizeWarning(text, graph);
    if (tooLarge) {
        warning(tooLarge, "Large Mermaid diagram");
    }
    download(text, "mmd", "text/plain");
}

function downloadJson() {
    download(JSON.stringify(props.graph, null, 2), "json", "application/json");
}
</script>

<template>
    <GDropdown size="sm" variant="outline-primary" right :disabled="!graph" data-description="history graph export">
        <template v-slot:button-content>
            <FontAwesomeIcon :icon="faDownload" fixed-width />
            Export
        </template>
        <GDropdownItem data-description="history graph export yaml" @click="downloadYaml">
            YAML (readable lineage)
        </GDropdownItem>
        <GDropdownItem data-description="history graph export mermaid" @click="downloadMermaid">
            Mermaid diagram
        </GDropdownItem>
        <GDropdownItem data-description="history graph export json" @click="downloadJson">
            JSON (API response)
        </GDropdownItem>
    </GDropdown>
</template>
