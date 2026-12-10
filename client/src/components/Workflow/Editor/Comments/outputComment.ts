import type { InjectionKey, Ref } from "vue";

import type { WorkflowInvocationElementView } from "@/api/invocations";
import type { GraphStep } from "@/composables/useInvocationGraph";

export interface InvocationOutputContext {
    invocation: Ref<WorkflowInvocationElementView>;
    steps: Ref<{ [index: string]: GraphStep }>;
}

export const invocationOutputKey: InjectionKey<InvocationOutputContext> = Symbol("invocationOutput");
