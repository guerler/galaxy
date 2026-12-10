import { getLocalVue, withPlugins } from "@tests/vitest/helpers";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it } from "vitest";

import { useWorkflowEditorToolbarStore } from "@/stores/workflowEditorToolbarStore";

import { toolGroups, toolTitle } from "./toolRegistry";

import ToolBar from "./ToolBar.vue";

const WORKFLOW_ID = "toolbar-test-workflow";

function mountToolBar() {
    const pinia = createPinia();
    setActivePinia(pinia);
    const toolbarStore = useWorkflowEditorToolbarStore(WORKFLOW_ID);
    toolbarStore.toolbarVisible = true;
    const wrapper = mount(ToolBar as object, {
        global: { ...withPlugins(getLocalVue(), pinia), provide: { workflowId: WORKFLOW_ID } },
    });
    return { wrapper, toolbarStore };
}

function rangeInput(wrapper: ReturnType<typeof mountToolBar>["wrapper"], option: string) {
    const input = wrapper.get(`[data-option='${option}']`);
    expect(input.element.tagName).toBe("INPUT");
    expect(input.classes()).toContain("g-form-input");
    expect(input.attributes("type")).toBe("range");
    return input;
}

describe("ToolBar", () => {
    it("sets the snapping distance from its range", async () => {
        const { wrapper, toolbarStore } = mountToolBar();
        toolbarStore.snapActive = true;
        await wrapper.vm.$nextTick();
        const input = rangeInput(wrapper, "snapping-distance");
        expect((input.element as HTMLInputElement).value).toBe("1");
        await input.setValue("3");
        expect(toolbarStore.snapDistance).toBe(50);
        expect(wrapper.text()).toContain("50 pixels");
    });

    it("sets the text comment size from its range", async () => {
        const { wrapper, toolbarStore } = mountToolBar();
        toolbarStore.currentTool = "textComment";
        await wrapper.vm.$nextTick();
        const input = rangeInput(wrapper, "font-size");
        expect((input.element as HTMLInputElement).value).toBe("2");
        await input.setValue("4");
        expect(toolbarStore.commentOptions.textSize).toBe(4);
    });

    it("sets the freehand size and smoothing as numbers", async () => {
        const { wrapper, toolbarStore } = mountToolBar();
        toolbarStore.currentTool = "freehandComment";
        await wrapper.vm.$nextTick();

        const thickness = rangeInput(wrapper, "line-thickness");
        expect((thickness.element as HTMLInputElement).value).toBe("5");
        await thickness.setValue("12");
        expect(toolbarStore.commentOptions.lineThickness).toBe(12);
        expect(wrapper.text()).toContain("12 pixels");

        const smoothing = rangeInput(wrapper, "smoothing");
        expect((smoothing.element as HTMLInputElement).value).toBe("2");
        await smoothing.setValue("7");
        expect(toolbarStore.commentOptions.smoothing).toBe(7);
    });

    it("renders one button per registered tool with its title", () => {
        const { wrapper } = mountToolBar();
        toolGroups.flat().forEach((descriptor) => {
            const button = wrapper.get(`[data-tool='${descriptor.name}']`);
            expect(button.attributes("data-title")).toBe(toolTitle(descriptor, false));
        });
    });

    it("activates mode tools and toggles snapping from their buttons", async () => {
        const { wrapper, toolbarStore } = mountToolBar();
        await wrapper.get("[data-tool='frame_comment']").trigger("click");
        expect(toolbarStore.currentTool).toBe("frameComment");
        expect(wrapper.get("[data-tool='frame_comment']").attributes("aria-pressed")).toBe("true");

        toolbarStore.boxSelectMode = "remove";
        await wrapper.get("[data-tool='box_select']").trigger("click");
        expect(toolbarStore.currentTool).toBe("boxSelect");
        expect(toolbarStore.boxSelectMode).toBe("add");

        const snapActive = toolbarStore.snapActive;
        await wrapper.get("[data-tool='toggle_snap']").trigger("click");
        expect(toolbarStore.snapActive).toBe(!snapActive);
        expect(wrapper.get("[data-tool='auto_layout']").attributes("aria-pressed")).toBeUndefined();
    });

    it("shows only the options the active tool lists", async () => {
        const { wrapper, toolbarStore } = mountToolBar();
        const shown = async (tool: typeof toolbarStore.currentTool) => {
            toolbarStore.currentTool = tool;
            await wrapper.vm.$nextTick();
            return {
                color: wrapper.find(".color-selector").exists(),
                fontSize: wrapper.find("[data-option='font-size']").exists(),
                removeFreehand: wrapper.find("[data-option='remove-freehand']").exists(),
                selectMode: wrapper.find("[data-option='select-mode-add']").exists(),
            };
        };
        expect(await shown("textComment")).toEqual({
            color: true,
            fontSize: true,
            removeFreehand: false,
            selectMode: false,
        });
        expect(await shown("outputComment")).toEqual({
            color: false,
            fontSize: false,
            removeFreehand: false,
            selectMode: false,
        });
        expect(await shown("freehandEraser")).toEqual({
            color: false,
            fontSize: false,
            removeFreehand: true,
            selectMode: false,
        });
        expect(await shown("boxSelect")).toEqual({
            color: false,
            fontSize: false,
            removeFreehand: false,
            selectMode: true,
        });
    });
});
