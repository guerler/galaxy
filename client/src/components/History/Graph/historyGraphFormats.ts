import { stringify } from "yaml";

import type { HistoryGraphResponse } from "./historyGraphMapper";

type ApiGraphNode = HistoryGraphResponse["nodes"][number];

export interface ExportNode {
    type: "dataset" | "collection" | "tool";
    hid?: number;
    id: string;
    name?: string;
    extension?: string;
    collection_type?: string;
    state?: string;
    tags?: string[];
    tool_id?: string;
}

export interface ExportScope {
    type: "history" | "focused";
    dataset_id?: string;
    collection_id?: string;
    tool_request_id?: string;
    truncated: boolean;
}

export interface ExportGraph {
    history: { id: string; name: string; galaxy_url: string };
    export: { created: string };
    scope: ExportScope;
    nodes: Record<string, ExportNode>;
    edges: { from: string; to: string }[];
}

export interface ExportContext {
    historyId: string;
    historyName: string;
    galaxyUrl: string;
    created: Date;
    seedSrc?: string;
    seedId?: string;
}

const KEY_PREFIX: Record<ApiGraphNode["src"], string> = { hda: "d", hdca: "c", tool_request: "t" };
const NODE_TYPE: Record<ApiGraphNode["src"], ExportNode["type"]> = {
    hda: "dataset",
    hdca: "collection",
    tool_request: "tool",
};
const SEED_FIELD: Record<string, "dataset_id" | "collection_id" | "tool_request_id"> = {
    hda: "dataset_id",
    hdca: "collection_id",
    tool_request: "tool_request_id",
};

export const MERMAID_MAX_EDGES = 500;
export const MERMAID_MAX_TEXT_SIZE = 50000;

function exportNode(node: ApiGraphNode): ExportNode {
    const fields: ExportNode = {
        type: NODE_TYPE[node.src],
        hid: node.hid ?? undefined,
        id: node.id,
        name: (node.src === "tool_request" ? node.tool_name : node.name) ?? undefined,
        extension: node.extension ?? undefined,
        collection_type: node.collection_type ?? undefined,
        state: node.state ?? undefined,
        tags: node.tags?.length ? node.tags : undefined,
        tool_id: node.tool_id ?? undefined,
    };
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as ExportNode;
}

export function exportGraph(graph: HistoryGraphResponse, context: ExportContext): ExportGraph {
    const keys = new Map<string, string>();
    const nodes: Record<string, ExportNode> = {};
    let executions = 0;
    for (const node of graph.nodes) {
        const number = node.src === "tool_request" ? ++executions : node.hid;
        const base = `${KEY_PREFIX[node.src]}${number ?? ""}`;
        let key = base;
        for (let suffix = 2; key in nodes; suffix++) {
            key = `${base}_${suffix}`;
        }
        keys.set(`${node.src}:${node.id}`, key);
        nodes[key] = exportNode(node);
    }
    const seedField = context.seedSrc && context.seedId ? SEED_FIELD[context.seedSrc] : undefined;
    const scope: ExportScope = seedField
        ? { type: "focused", [seedField]: context.seedId, truncated: graph.truncated.item_count_capped }
        : { type: "history", truncated: graph.truncated.item_count_capped };
    const edges = graph.edges
        .map((edge) => ({
            from: keys.get(`${edge.source.src}:${edge.source.id}`),
            to: keys.get(`${edge.target.src}:${edge.target.id}`),
        }))
        .filter((edge): edge is { from: string; to: string } => Boolean(edge.from && edge.to));
    return {
        history: { id: context.historyId, name: context.historyName, galaxy_url: context.galaxyUrl },
        export: { created: context.created.toISOString() },
        scope,
        nodes,
        edges,
    };
}

export function graphToYaml(graph: ExportGraph): string {
    return stringify(graph);
}

function mermaidText(text: string): string {
    return text.replace(/"/g, "#quot;").replace(/[()[\]{}<>]/g, (ch) => `#${ch.charCodeAt(0)};`);
}

function mermaidNode(key: string, node: ExportNode): string {
    const detail = node.type === "dataset" ? node.extension : node.collection_type;
    const hid = node.hid !== undefined ? `${node.hid}: ` : "";
    const label = mermaidText(`${hid}${node.name ?? node.type}`);
    const italic = detail ? `<br/><i>${mermaidText(detail)}</i>` : "";
    return node.type === "tool"
        ? `    ${key}["${mermaidText(`${key.slice(1)}: ${node.name ?? node.tool_id ?? "Tool"}`)}"]`
        : `    ${key}>"${label}${italic}"]`;
}

export function graphToMermaid(graph: ExportGraph): string {
    const scope = graph.scope.type === "focused" ? "focused" : "history";
    return [
        `%% Galaxy history graph: ${graph.history.name} (${graph.history.galaxy_url})`,
        `%% Scope: ${scope}${graph.scope.truncated ? ", truncated" : ""}; exported ${graph.export.created}`,
        "graph LR",
        ...Object.entries(graph.nodes).map(([key, node]) => mermaidNode(key, node)),
        ...graph.edges.map((edge) => `    ${edge.from} --> ${edge.to}`),
    ].join("\n");
}

export function mermaidSizeWarning(text: string, graph: ExportGraph): string | null {
    const tooLarge = graph.edges.length > MERMAID_MAX_EDGES || text.length > MERMAID_MAX_TEXT_SIZE;
    return tooLarge
        ? `This diagram has ${graph.edges.length} edges and ${text.length} characters. ` +
              `Mermaid viewers render up to ${MERMAID_MAX_EDGES} edges and ${MERMAID_MAX_TEXT_SIZE} characters by default, ` +
              "so it may need a viewer configured for larger diagrams."
        : null;
}

export function exportFilename(historyName: string, extension: string): string {
    const name = historyName.replace(/[^\w.-]+/g, "_").slice(0, 150) || "history";
    return `Galaxy-History-Graph-${name}.${extension}`;
}
