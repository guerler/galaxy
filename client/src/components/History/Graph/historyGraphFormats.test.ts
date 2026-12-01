import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import {
    exportFilename,
    exportGraph,
    graphToMermaid,
    graphToYaml,
    MERMAID_MAX_EDGES,
    mermaidSizeWarning,
} from "./historyGraphFormats";
import type { HistoryGraphResponse } from "./historyGraphMapper";

const BWA = "toolshed.g2.bx.psu.edu/repos/devteam/bwa/bwa/0.7.18";

const GRAPH: HistoryGraphResponse = {
    nodes: [
        {
            src: "hda",
            id: "a1",
            hid: 1,
            name: "sample (R1).fastq",
            extension: "fastqsanger",
            state: "ok",
            tags: ["name:sample"],
        },
        { src: "tool_request", id: "r1", tool_id: BWA, tool_name: "Map with BWA" },
        { src: "hda", id: "a2", hid: 2, name: "aligned.bam", extension: "bam", state: "ok", tags: [] },
        { src: "hdca", id: "c3", hid: 3, name: "alignments", collection_type: "list", state: "ok" },
    ],
    edges: [
        { source: { src: "hda", id: "a1" }, target: { src: "tool_request", id: "r1" }, type: "dataset_input" },
        { source: { src: "tool_request", id: "r1" }, target: { src: "hda", id: "a2" }, type: "dataset_output" },
        { source: { src: "hda", id: "a2" }, target: { src: "hdca", id: "c3" }, type: "dataset_element" },
    ],
    truncated: { item_count_capped: false, scope_type: "recent", seed_in_scope: null },
};

const CONTEXT = {
    historyId: "h1",
    historyName: "RNA-seq: run 2",
    galaxyUrl: "https://usegalaxy.org/",
    created: new Date("2026-12-01T12:00:00Z"),
};

describe("exportGraph", () => {
    it("keys nodes by hid or execution number and keeps the encoded ids", () => {
        const graph = exportGraph(GRAPH, CONTEXT);
        expect(graph.nodes).toEqual({
            d1: {
                type: "dataset",
                hid: 1,
                id: "a1",
                name: "sample (R1).fastq",
                extension: "fastqsanger",
                state: "ok",
                tags: ["name:sample"],
            },
            t1: { type: "tool", id: "r1", name: "Map with BWA", tool_id: BWA },
            d2: { type: "dataset", hid: 2, id: "a2", name: "aligned.bam", extension: "bam", state: "ok" },
            c3: { type: "collection", hid: 3, id: "c3", name: "alignments", collection_type: "list", state: "ok" },
        });
        expect(graph.edges).toEqual([
            { from: "d1", to: "t1" },
            { from: "t1", to: "d2" },
            { from: "d2", to: "c3" },
        ]);
        expect(graph.history).toEqual({ id: "h1", name: "RNA-seq: run 2", galaxy_url: "https://usegalaxy.org/" });
        expect(graph.export).toEqual({ created: "2026-12-01T12:00:00.000Z" });
    });

    it("describes the scope of the graph the user is looking at", () => {
        expect(exportGraph(GRAPH, CONTEXT).scope).toEqual({ type: "history", truncated: false });
        const truncated = { ...GRAPH, truncated: { ...GRAPH.truncated, item_count_capped: true } };
        expect(exportGraph(truncated, { ...CONTEXT, seedSrc: "hda", seedId: "a2" }).scope).toEqual({
            type: "focused",
            dataset_id: "a2",
            truncated: true,
        });
    });

    it("keeps keys unique when items share a hid", () => {
        const nodes = [GRAPH.nodes[0]!, { ...GRAPH.nodes[0]!, id: "a9" }];
        expect(Object.keys(exportGraph({ ...GRAPH, nodes, edges: [] }, CONTEXT).nodes)).toEqual(["d1", "d1_2"]);
    });
});

describe("serializations", () => {
    it("writes the export graph as YAML", () => {
        const graph = exportGraph(GRAPH, CONTEXT);
        const yaml = graphToYaml(graph);
        expect(parse(yaml)).toEqual(graph);
        expect(yaml).toContain("edges:\n  - from: d1\n    to: t1\n");
    });

    it("writes the export graph as a Mermaid flowchart with escaped labels", () => {
        expect(graphToMermaid(exportGraph(GRAPH, CONTEXT)).split("\n")).toEqual([
            "%% Galaxy history graph: RNA-seq: run 2 (https://usegalaxy.org/)",
            "%% Scope: history; exported 2026-12-01T12:00:00.000Z",
            "graph LR",
            '    d1>"1: sample #40;R1#41;.fastq<br/><i>fastqsanger</i>"]',
            '    t1["1: Map with BWA"]',
            '    d2>"2: aligned.bam<br/><i>bam</i>"]',
            '    c3>"3: alignments<br/><i>list</i>"]',
            "    d1 --> t1",
            "    t1 --> d2",
            "    d2 --> c3",
        ]);
    });

    it("warns about diagrams beyond Mermaid's default limits", () => {
        const graph = exportGraph(GRAPH, CONTEXT);
        expect(mermaidSizeWarning(graphToMermaid(graph), graph)).toBeNull();
        const edges = Array.from({ length: MERMAID_MAX_EDGES + 1 }, () => ({ from: "d1", to: "t1" }));
        expect(mermaidSizeWarning("graph LR", { ...graph, edges })).toContain(`${MERMAID_MAX_EDGES + 1} edges`);
    });

    it("names files after the history", () => {
        expect(exportFilename("RNA-seq: run 2", "yml")).toBe("Galaxy-History-Graph-RNA-seq_run_2.yml");
        expect(exportFilename("", "mmd")).toBe("Galaxy-History-Graph-history.mmd");
    });
});
