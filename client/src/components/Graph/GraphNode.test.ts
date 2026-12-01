import { faFile } from "@fortawesome/free-solid-svg-icons";
import { getLocalVue } from "@tests/vitest/helpers";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import type { GraphNode as GraphNodeType } from "./types";

import GraphNode from "./GraphNode.vue";

vi.stubGlobal(
    "ResizeObserver",
    class {
        observe() {}
        disconnect() {}
    },
);

const localVue = getLocalVue();

function mountNode(node: Partial<GraphNodeType>) {
    const props = {
        node: { id: "hda:a", x: 0, y: 0, width: 200, height: 0, label: "1: reads", icon: faFile, ...node },
    };
    return mount(GraphNode, { props: { ...props, selected: false }, global: localVue });
}

describe("GraphNode", () => {
    it("shows the node's tags in its body", () => {
        const wrapper = mountNode({ badge: "fastq", tags: ["name:sample", "group:control"] });
        const tags = wrapper.findAll(".graph-node-body .tag").map((tag) => tag.text());
        expect(tags).toEqual(["#sample", "group:control"]);
    });

    it("shows no body for a node without badge, state or tags", () => {
        expect(mountNode({ tags: [] }).find(".graph-node-body").exists()).toBe(false);
    });
});
