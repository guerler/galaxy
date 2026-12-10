import { createTestingPinia } from "@pinia/testing";
import { flushPromises, mount } from "@vue/test-utils";
import { setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import type { OutputWorkflowComment } from "@/stores/workflowEditorCommentStore";

import { invocationOutputKey } from "./outputComment";

import OutputComment from "./OutputComment.vue";

setActivePinia(createTestingPinia({ createSpy: vi.fn }));

vi.mock("@/composables/workflowStores", () => ({
    useWorkflowStores: () => ({
        commentStore: { getCommentMultiSelected: () => false },
        stepStore: {
            steps: {
                0: { id: 0, name: "Input dataset", label: "image", outputs: [{ name: "output" }] },
                1: { id: 1, name: "Convert", label: null, outputs: [{ name: "out_file1" }, { name: "log" }] },
            },
        },
    }),
}));

vi.mock("@/composables/datatypesMapper", () => ({
    useDatatypesMapper: () => ({
        datatypesMapper: ref({ isSubTypeOfAny: (extension: string) => extension === "png" }),
    }),
}));

vi.mock("@/onload/loadConfig", () => ({ getAppRoot: () => "/" }));

vi.mock("@/api", () => ({
    GalaxyApi: () => ({
        GET: async () => ({ data: { outputs: { out_file1: { src: "hda", id: "d1" } } } }),
    }),
}));

const dataset = ref({ id: "d1", name: "plot.png", extension: "png", state: "ok", deleted: false });

vi.mock("@/api/datasets", () => ({
    fetchDatasetDetails: async () => dataset.value,
}));

function makeComment(data: OutputWorkflowComment["data"]): OutputWorkflowComment {
    return { id: 0, type: "output", color: "none", position: [0, 0], size: [200, 150], data };
}

function mountComment(data: OutputWorkflowComment["data"], readonly: boolean) {
    const provide: Record<symbol | string, unknown> = { transform: ref({ x: 0, y: 0, k: 1 }) };
    if (readonly) {
        provide[invocationOutputKey as symbol] = {
            invocation: ref({ steps: [{ id: "s1", order_index: 1 }] }),
            steps: ref({ 1: { state: "ok" } }),
        };
    }
    return mount(OutputComment as any, {
        props: { comment: makeComment(data), scale: 1, rootOffset: {}, readonly },
        global: { provide, stubs: { DraggablePan: true } },
    });
}

describe("OutputComment", () => {
    it("lists step outputs and emits the selection", async () => {
        const wrapper = mountComment({ step: null, output_name: null }, false);
        const options = wrapper.findAll("option").map((option) => option.text());
        expect(options).toEqual([
            "Select a step output",
            "1: image / output",
            "2: Convert / out_file1",
            "2: Convert / log",
        ]);

        await wrapper.find("select").setValue("1:out_file1");
        expect(wrapper.emitted("change")?.[0]?.[0]).toEqual({ step: 1, output_name: "out_file1" });
    });

    it("shows an image output of the invocation", async () => {
        dataset.value = { id: "d1", name: "plot.png", extension: "png", state: "ok", deleted: false };
        const wrapper = mountComment({ step: 1, output_name: "out_file1" }, true);
        await flushPromises();
        expect(wrapper.find(".output-title").text()).toBe("2: Convert / out_file1");
        expect(wrapper.find("img").attributes("src")).toBe("/api/datasets/d1/display?preview=true");
    });

    it("describes an output that is not an image", async () => {
        dataset.value = { id: "d1", name: "table.tsv", extension: "tabular", state: "ok", deleted: false };
        const wrapper = mountComment({ step: 1, output_name: "out_file1" }, true);
        await flushPromises();
        expect(wrapper.find("img").exists()).toBe(false);
        expect(wrapper.find(".output-message").text()).toBe("table.tsv (tabular, ok)");
    });
});
