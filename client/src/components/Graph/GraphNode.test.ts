import { faFile } from "@fortawesome/free-solid-svg-icons";
import { shallowMount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import type { GraphNode } from "./types";

import GraphNodeComponent from "./GraphNode.vue";

vi.stubGlobal(
    "ResizeObserver",
    class {
        observe() {}
        disconnect() {}
    },
);

function mountNode(overrides: Partial<GraphNode> = {}) {
    const node: GraphNode = {
        id: "n",
        x: 0,
        y: 0,
        width: 200,
        height: 0,
        label: "1: plot.png",
        icon: faFile,
        ...overrides,
    };
    return shallowMount(GraphNodeComponent as object, { propsData: { node, selected: false } });
}

describe("GraphNode", () => {
    it("shows the thumbnail below the badge", () => {
        const wrapper = mountNode({ badge: "png", thumbnail: "/api/datasets/a/display?preview=true" });
        expect(wrapper.find(".graph-node-thumbnail img").attributes("src")).toBe(
            "/api/datasets/a/display?preview=true",
        );
        expect(wrapper.find(".graph-node-body").element.nextElementSibling?.className).toBe("graph-node-thumbnail");
    });

    it("shows no thumbnail without one", () => {
        expect(mountNode({ badge: "txt" }).find(".graph-node-thumbnail").exists()).toBe(false);
    });

    it("hides a thumbnail that fails to load", async () => {
        const wrapper = mountNode({ thumbnail: "/api/datasets/a/display?preview=true" });
        await wrapper.find(".graph-node-thumbnail img").trigger("error");
        expect(wrapper.find(".graph-node-thumbnail").exists()).toBe(false);
    });
});
