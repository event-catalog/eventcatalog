import { describe, expect, it } from "vitest";
import type { Node } from "@xyflow/react";
import {
  addAnnotationLayoutGroups,
  getFlowAnnotationColor,
  getAnnotationBounds,
  getFlowAnnotationGroups,
  removeAnnotationLayoutGroups,
} from "./flow-annotations";
import { layoutWithElk } from "./elk-layout";

const node = (id: string, annotations?: unknown): Node => ({
  id,
  position: { x: 0, y: 0 },
  data: annotations === undefined ? {} : { annotations },
});

const internal = (
  x: number,
  y: number,
  width: number,
  height: number,
  hidden = false,
) => ({
  hidden,
  measured: { width, height },
  internals: { positionAbsolute: { x, y } },
});

describe("getFlowAnnotationGroups", () => {
  it("groups the nodes that carry the same annotation, once per annotation", () => {
    const fallback = {
      id: "a0",
      title: "Fallback",
      description: "Only when the gateway fails",
    };
    const legacy = { id: "a1", title: "Legacy" };

    const groups = getFlowAnnotationGroups([
      node("step-1"),
      node("step-3", [fallback]),
      node("step-4", [fallback, legacy]),
    ]);

    expect(groups).toEqual([
      // "Legacy" is inside it (all of its steps are Fallback's)
      {
        ...fallback,
        annotationId: "a0",
        nodeIds: ["step-3", "step-4"],
        level: 1,
      },
      { ...legacy, annotationId: "a1", nodeIds: ["step-4"], level: 0 },
    ]);
  });

  it("nests annotations on the same steps one inside the next, in the order they're written", () => {
    const [first, second, third] = ["first", "second", "third"].map((id) => ({
      id,
      title: id,
    }));
    const nodes = [
      node("1", [first, second, third]),
      node("2", [first, second, third]),
    ];

    expect(
      getFlowAnnotationGroups(nodes).map((group) => [group.id, group.level]),
    ).toEqual([
      ["first", 2],
      ["second", 1],
      ["third", 0],
    ]);
    // No layout group is left without steps or a group in it
    expect(
      addAnnotationLayoutGroups(nodes).map((n) => [n.id, n.parentId]),
    ).toEqual([
      ["__flow-annotation__first", undefined],
      ["__flow-annotation__second", "__flow-annotation__first"],
      ["__flow-annotation__third", "__flow-annotation__second"],
      ["1", "__flow-annotation__third"],
      ["2", "__flow-annotation__third"],
    ]);
  });

  it("returns no groups when no node has annotations", () => {
    expect(
      getFlowAnnotationGroups([node("step-1"), node("step-2", "not a list")]),
    ).toEqual([]);
  });
});

describe("getAnnotationBounds", () => {
  it("is the box around the shown nodes, with the padding on every side", () => {
    const lookup = new Map([
      ["a", internal(0, 0, 100, 50)],
      ["b", internal(200, 100, 100, 50)],
      ["hidden", internal(1000, 1000, 100, 50, true)],
    ]);

    expect(
      getAnnotationBounds(["a", "b", "hidden", "missing"], lookup, 10),
    ).toEqual({
      x: -10,
      y: -10,
      width: 320,
      height: 170,
    });
  });

  it("is null when none of the nodes are shown", () => {
    const lookup = new Map([["a", internal(0, 0, 100, 50, true)]]);
    expect(getAnnotationBounds(["a", "missing"], lookup, 10)).toBeNull();
  });
});

describe("laying out annotations", () => {
  const a = { id: "a", title: "A" };
  const inner = { id: "inner", title: "Inner" };
  const partial = { id: "partial", title: "Partial" };

  it("puts each step in a group for its smallest annotation, nested in the annotations around it", () => {
    const nodes = addAnnotationLayoutGroups([
      node("1", [a]),
      node("2", [a, inner]),
      node("3", [a, inner]),
      node("4"),
    ]);

    expect(nodes.map((n) => [n.id, n.parentId])).toEqual([
      ["__flow-annotation__a", undefined],
      ["__flow-annotation__inner", "__flow-annotation__a"],
      ["1", "__flow-annotation__a"],
      ["2", "__flow-annotation__inner"],
      ["3", "__flow-annotation__inner"],
      ["4", undefined],
    ]);
  });

  it("leaves out an annotation that shares only some steps with a bigger one", () => {
    const nodes = addAnnotationLayoutGroups([
      node("1", [a]),
      node("2", [a, partial]),
      node("3", [partial]),
    ]);

    expect(nodes.map((n) => [n.id, n.parentId])).toEqual([
      ["__flow-annotation__a", undefined],
      ["1", "__flow-annotation__a"],
      ["2", "__flow-annotation__a"],
      ["3", undefined],
    ]);
  });

  it("groups an annotation's steps in each swimlane they're in, as a part of it per lane", () => {
    const lane = (id: string): Node => ({
      id,
      position: { x: 0, y: 0 },
      data: {},
    });
    const nodes = addAnnotationLayoutGroups([
      lane("ordering"),
      lane("payments"),
      { ...node("1", [a]), parentId: "ordering" },
      { ...node("2", [a]), parentId: "ordering" },
      { ...node("3", [a]), parentId: "payments" },
    ]);

    expect(nodes.map((n) => [n.id, n.parentId])).toEqual([
      ["ordering", undefined],
      ["__flow-annotation__a@ordering", "ordering"],
      ["payments", undefined],
      ["__flow-annotation__a@payments", "payments"],
      ["1", "__flow-annotation__a@ordering"],
      ["2", "__flow-annotation__a@ordering"],
      ["3", "__flow-annotation__a@payments"],
    ]);
    expect(
      removeAnnotationLayoutGroups(nodes).map((n) => [n.id, n.parentId]),
    ).toEqual([
      ["ordering", undefined],
      ["payments", undefined],
      ["1", "ordering"],
      ["2", "ordering"],
      ["3", "payments"],
    ]);
  });

  it("keeps an expanded sub-flow (a step with steps inside it) in the annotation its step was in", () => {
    const nodes = addAnnotationLayoutGroups([
      node("1", [a]),
      node("sub-flow", [a]),
      { ...node("sub-flow__1"), parentId: "sub-flow" },
    ]);

    expect(nodes.map((n) => [n.id, n.parentId])).toEqual([
      ["__flow-annotation__a", undefined],
      ["1", "__flow-annotation__a"],
      ["sub-flow", "__flow-annotation__a"],
      ["sub-flow__1", "sub-flow"],
    ]);
  });

  it("returns the same nodes when there are no annotations", () => {
    const nodes = [node("1"), node("2")];
    expect(addAnnotationLayoutGroups(nodes)).toBe(nodes);
  });

  it("puts the steps back where they were laid out, without the groups", () => {
    const nodes = removeAnnotationLayoutGroups([
      { id: "__flow-annotation__a", position: { x: 100, y: 50 }, data: {} },
      {
        id: "__flow-annotation__inner",
        parentId: "__flow-annotation__a",
        position: { x: 10, y: 20 },
        data: {},
      },
      {
        ...node("1"),
        parentId: "__flow-annotation__inner",
        position: { x: 1, y: 2 },
      },
      { ...node("2"), position: { x: 5, y: 5 } },
    ]);

    expect(nodes.map((n) => [n.id, n.parentId, n.position])).toEqual([
      ["1", undefined, { x: 111, y: 72 }],
      ["2", undefined, { x: 5, y: 5 }],
    ]);
  });

  it("keeps an annotation's steps together, apart from the steps around them", async () => {
    // b is annotated with d, though the flow runs a -> b -> c -> d
    const steps = ["a", "b", "c", "d"].map((id) => ({
      ...node(id, id === "b" || id === "d" ? [a] : undefined),
      type: "step",
    }));
    const edges = [
      { id: "ab", source: "a", target: "b" },
      { id: "bc", source: "b", target: "c" },
      { id: "cd", source: "c", target: "d" },
    ];

    const { nodes } = await layoutWithElk({ nodes: steps, edges });
    const lookup = new Map(
      nodes.map((n) => [
        n.id,
        {
          measured: { width: 100, height: 50 },
          internals: { positionAbsolute: n.position },
        },
      ]),
    );
    const box = getAnnotationBounds(["b", "d"], lookup, 24)!;
    const overlaps = (id: string) => {
      const { x, y } = lookup.get(id)!.internals.positionAbsolute;
      return (
        x < box.x + box.width &&
        x + 100 > box.x &&
        y < box.y + box.height &&
        y + 50 > box.y
      );
    };

    expect(nodes.map((n) => n.id).sort()).toEqual(["a", "b", "c", "d"]);
    expect(nodes.every((n) => !n.parentId)).toBe(true);
    expect([overlaps("a"), overlaps("c")]).toEqual([false, false]);
  });
});

describe("getFlowAnnotationColor", () => {
  it("is the colour picked, or amber when none (or one that isn't in the list) is", () => {
    expect(getFlowAnnotationColor("blue")).toBe("#0070f3");
    expect(getFlowAnnotationColor()).toBe("#f5a623");
    expect(getFlowAnnotationColor("chartreuse")).toBe("#f5a623");
  });
});
