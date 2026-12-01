import { getLocalVue } from "@tests/vitest/helpers";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { HistoryGraphResponse } from "./historyGraphMapper";

import HistoryGraphExport from "./HistoryGraphExport.vue";

const localVue = getLocalVue();

const GRAPH: HistoryGraphResponse = {
    nodes: [{ src: "hda", id: "a1", hid: 1, name: "reads.fastq", extension: "fastqsanger" }],
    edges: [],
    truncated: { item_count_capped: false, scope_type: "recent", seed_in_scope: null },
};

async function downloaded(item: string) {
    const blobs: Blob[] = [];
    const names: string[] = [];
    vi.stubGlobal("URL", { createObjectURL: (blob: Blob) => (blobs.push(blob), "blob:x"), revokeObjectURL: () => {} });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        names.push(this.download);
    });
    const wrapper = mount(HistoryGraphExport, {
        props: { graph: GRAPH, historyId: "h1", historyName: "Reads", seedSrc: "hda", seedId: "a1" },
        global: localVue,
    });
    await wrapper.get(`[data-description='history graph export ${item}']`).trigger("click");
    return { name: names[0], text: await blobs[0]!.text() };
}

describe("HistoryGraphExport", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("downloads the focused graph as YAML", async () => {
        const { name, text } = await downloaded("yaml");
        expect(name).toBe("Galaxy-History-Graph-Reads.yml");
        expect(text).toContain("scope:\n  type: focused\n  dataset_id: a1\n  truncated: false\n");
        expect(text).toContain("nodes:\n  d1:\n    type: dataset\n");
    });

    it("downloads the API response unchanged as JSON", async () => {
        const { name, text } = await downloaded("json");
        expect(name).toBe("Galaxy-History-Graph-Reads.json");
        expect(JSON.parse(text)).toEqual(GRAPH);
    });

    it("downloads a Mermaid diagram", async () => {
        const { name, text } = await downloaded("mermaid");
        expect(name).toBe("Galaxy-History-Graph-Reads.mmd");
        expect(text).toContain('graph LR\n    d1>"1: reads.fastq<br/><i>fastqsanger</i>"]');
    });
});
