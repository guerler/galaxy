import { getLocalVue } from "@tests/vitest/helpers";
import { mount } from "@vue/test-utils";
import flushPromises from "flush-promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

import { getTool } from "../services";

import WorkflowRunStepParameters from "./WorkflowRunStepParameters.vue";

vi.mock("../services", () => ({ getTool: vi.fn() }));
vi.mock("@/components/Form/FormDisplay.vue", () => ({
    default: { name: "FormDisplay", props: ["inputs", "errors"], render: () => h("div") },
}));
vi.mock("./StepParameterPicker.vue", () => ({
    default: { name: "StepParameterPicker", props: ["tree", "selectedKeys"], render: () => h("div") },
}));

const STEPS = [
    { index: 0, step_index: 0, step_type: "data_input", step_label: "Counts", inputs: [] },
    {
        index: 1,
        step_index: 1,
        step_type: "tool",
        step_name: "Cut",
        id: "Cut1",
        version: "1.0.2",
        inputs: [
            { name: "input1", type: "hidden", step_linked: [{ index: 0, step_type: "data_input" }] },
            { name: "column", type: "data_column", data_ref: "input1", label: "Column", value: "2" },
        ],
    },
];

const COUNTS = { values: [{ id: "d1", src: "hda" }] };

async function mountWithColumnCard(inputValues: Record<string, unknown>) {
    const wrapper = mount(WorkflowRunStepParameters as object, {
        props: { steps: STEPS, workflowId: "w1", version: 0, inputValues, historyId: "h1" },
        global: getLocalVue(),
    });
    wrapper.findComponent({ name: "StepParameterPicker" }).vm.$emit("apply", ["1/column"]);
    await flushPromises();
    return wrapper;
}

function cardInput(wrapper: Awaited<ReturnType<typeof mountWithColumnCard>>) {
    return wrapper.findComponent({ name: "FormDisplay" }).props("inputs")[0];
}

describe("WorkflowRunStepParameters", () => {
    beforeEach(() => {
        vi.mocked(getTool).mockReset();
        vi.mocked(getTool).mockResolvedValue({
            inputs: [
                { name: "input1", type: "data" },
                {
                    name: "column",
                    type: "data_column",
                    options: [
                        ["Column: 1", "1", false],
                        ["Column: 2", "2", false],
                    ],
                },
            ],
        });
    });

    it("offers the columns of the dataset selected for the workflow input", async () => {
        const wrapper = await mountWithColumnCard({ "0": COUNTS });
        expect(getTool).toHaveBeenCalledWith("Cut1", "1.0.2", { input1: COUNTS }, "h1");
        const input = cardInput(wrapper);
        expect(input.options).toEqual([
            ["Column: 1", "1", false],
            ["Column: 2", "2", false],
        ]);
        expect(input.is_workflow).toBe(false);
        expect(input.value).toBe("2");
    });

    it("asks for the dataset while none is selected, and loads the columns once it is", async () => {
        const wrapper = await mountWithColumnCard({});
        expect(getTool).not.toHaveBeenCalled();
        expect(cardInput(wrapper).is_workflow).toBe(true);
        expect(wrapper.find("[data-description='step parameter options']").text()).toBe(
            "The options come from the dataset selected for 'Counts'. Select it, or enter the value.",
        );
        await wrapper.setProps({ inputValues: { "0": COUNTS } } as object);
        await flushPromises();
        expect(cardInput(wrapper).options).toHaveLength(2);
        expect(cardInput(wrapper).is_workflow).toBe(false);
        expect(wrapper.find("[data-description='step parameter options']").exists()).toBe(false);
    });
});
