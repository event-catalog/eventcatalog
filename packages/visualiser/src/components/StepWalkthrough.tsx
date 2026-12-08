import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
  memo,
} from "react";
import { ChevronRight, ExternalLink, Play, RotateCcw, X } from "lucide-react";
import type { Edge } from "@xyflow/react";
import { buildUrl } from "../utils/url-builder";
import { isTyping } from "../utils/keyboard";
import {
  getNodeDocUrl,
  NODE_COLOR_CLASSES,
  NODE_TYPE_LABELS,
} from "../utils/node-labels";

type Resource = {
  summary?: string;
  data?: { summary?: string };
};

// A type (not an interface) so it's a record of node data, as React Flow's are
type NodeData = {
  summary?: string;
  step?: {
    title?: string;
    summary?: string;
  };
  service?: Resource;
  message?: Resource;
  agent?: Resource;
  flow?: Resource;
  container?: Resource;
  dataProduct?: Resource;
  custom?: {
    type?: string;
    summary?: string;
    url?: string;
  };
  externalSystem?: {
    url?: string;
  };
};

interface CustomNode {
  id: string;
  type?: string;
  data: NodeData;
}

interface StepWalkthroughProps {
  nodes: CustomNode[];
  edges: Edge[];
  isFlowVisualization: boolean;
  /**
   * Called when the step changes: the step (null when the walkthrough ends),
   * whether to zoom out to the whole flow, and the steps walked so far, in
   * order (ending with this one)
   */
  onStepChange: (
    nodeId: string | null,
    shouldZoomOut?: boolean,
    trail?: string[],
  ) => void;
  mode?: "full" | "simple";
}

interface PathOption {
  targetId: string;
  label?: string;
  targetNode: CustomNode;
}

/** What the walkthrough shows for a step */
const getStepInfo = (node: CustomNode) => {
  const { data } = node;
  const type = node.type ?? "step";
  // What the step points at (its service, message...), for its summary
  const resource =
    data.service ??
    data.message ??
    data.agent ??
    data.flow ??
    data.container ??
    data.dataProduct;
  // The flow's own words for the step first, then what the resource is
  const stepSummary = data.step?.summary;
  const resourceSummary =
    resource?.summary ||
    resource?.data?.summary ||
    data.custom?.summary ||
    data.summary;
  const docsPath = getNodeDocUrl(node);
  return {
    // The catalog names every step (after what it points at, if untitled)
    title: data.step?.title || node.id,
    typeLabel: data.custom?.type || NODE_TYPE_LABELS[type] || "Step",
    colorClass: NODE_COLOR_CLASSES[type] ?? NODE_COLOR_CLASSES.step,
    summary: stepSummary || resourceSummary,
    detail:
      stepSummary && resourceSummary && resourceSummary !== stepSummary
        ? resourceSummary
        : undefined,
    docsUrl: docsPath
      ? buildUrl(docsPath)
      : data.custom?.url || data.externalSystem?.url,
  };
};

// Neutral, as Vercel's (and the diagram's toolbar): the main action filled in the text colour, the rest grey on hover.
// (Colour-mixes: the visualiser's colour variables are comma-separated, so `rgb(var(--x) / a)` doesn't work in them.
// Written out in full, as Tailwind only finds class names that are in the source as they are.)
// Small, as the walkthrough sits over the flow
const BUTTON =
  "flex items-center justify-center gap-1.5 h-7 text-xs font-medium rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,rgb(var(--ec-page-text))_30%,transparent)]";
const PRIMARY_BUTTON = `${BUTTON} pl-2.5 pr-1.5 text-[rgb(var(--ec-page-bg))] bg-[rgb(var(--ec-page-text))] hover:opacity-85`;
const QUIET_BUTTON = `${BUTTON} pl-1.5 pr-2.5 text-[rgb(var(--ec-page-text-muted))] hover:text-[rgb(var(--ec-page-text))] hover:bg-[color-mix(in_srgb,rgb(var(--ec-page-text))_6%,transparent)]`;
const ICON_BUTTON =
  "flex items-center justify-center w-6 h-6 rounded-md text-[rgb(var(--ec-page-text-muted))] hover:text-[rgb(var(--ec-page-text))] hover:bg-[color-mix(in_srgb,rgb(var(--ec-page-text))_6%,transparent)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,rgb(var(--ec-page-text))_30%,transparent)]";
// The key that does the same, on its button
const KEY =
  "flex items-center justify-center min-w-4 h-4 px-1 rounded-[4px] font-mono text-[10px] leading-none";
const QUIET_KEY = `${KEY} border border-[color-mix(in_srgb,rgb(var(--ec-page-text))_14%,transparent)] text-[rgb(var(--ec-page-text-muted))]`;
const PRIMARY_KEY = `${KEY} bg-[color-mix(in_srgb,rgb(var(--ec-page-bg))_18%,transparent)]`;
const CARD =
  "ml-12 w-[340px] rounded-xl border border-[color-mix(in_srgb,rgb(var(--ec-page-text))_12%,transparent)] bg-[rgb(var(--ec-card-bg))] shadow-[0_1px_1px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.22)]";
// Past this many steps the progress is one bar rather than a segment per step
const MAX_SEGMENTS = 28;

export default memo(function StepWalkthrough({
  nodes,
  edges,
  isFlowVisualization,
  onStepChange,
}: StepWalkthroughProps) {
  // The steps walked so far, in order (empty before the walkthrough starts)
  const [trail, setTrail] = useState<string[]>([]);
  const currentNodeId = trail[trail.length - 1] ?? null;
  const [startNodeId, setStartNodeId] = useState<string | null>(null);

  // Stable structural keys — only change when nodes/edges are added/removed,
  // not when positions change during drag.
  const nodeIdsKeyRef = useRef("");
  const computedNodeIdsKey = nodes.map((n) => n.id).join(",");
  if (computedNodeIdsKey !== nodeIdsKeyRef.current) {
    nodeIdsKeyRef.current = computedNodeIdsKey;
  }
  const nodeIdsKey = nodeIdsKeyRef.current;

  const edgeKeyRef = useRef("");
  const computedEdgeKey = edges.map((e) => `${e.source}-${e.target}`).join(",");
  if (computedEdgeKey !== edgeKeyRef.current) {
    edgeKeyRef.current = computedEdgeKey;
  }
  const edgeKey = edgeKeyRef.current;

  const nodesById = useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodeIdsKey],
  );

  useEffect(() => {
    if (!isFlowVisualization || nodes.length === 0) return;
    // The flow starts at the first step with no edges into it. Worked out
    // again when the cached one no longer exists (e.g. a sub-flow expanded)
    const targets = new Set(edges.map((edge) => edge.target));
    const start = nodes.find((node) => !targets.has(node.id));
    if (start && !(startNodeId && nodesById.has(startNodeId))) {
      setStartNodeId(start.id);
    }
  }, [nodeIdsKey, edgeKey, isFlowVisualization, startNodeId]);

  // The current step no longer exists (e.g. the sub-flow it was in was
  // collapsed): start again
  useEffect(() => {
    if (currentNodeId && !nodesById.has(currentNodeId)) setTrail([]);
  }, [currentNodeId, nodesById]);

  const pathsFrom = useCallback(
    (nodeId: string | null): PathOption[] =>
      nodeId
        ? edges
            .filter((edge) => edge.source === nodeId)
            .map((edge) => ({
              targetId: edge.target,
              label: edge.label as string | undefined,
              targetNode: nodesById.get(edge.target)!,
            }))
            .filter((path) => !!path.targetNode)
        : [],
    [edgeKey, nodesById],
  );
  const availablePaths = useMemo(
    () => pathsFrom(currentNodeId),
    [pathsFrom, currentNodeId],
  );

  // How many steps the flow has on the way it's being walked: those walked,
  // then the first way on from each step until it ends (or loops)
  const stepsAfter = useCallback(
    (nodeId: string, walked: string[]) => {
      const seen = new Set(walked);
      let steps = 0;
      let next = pathsFrom(nodeId)[0]?.targetId;
      while (next && !seen.has(next)) {
        seen.add(next);
        steps++;
        next = pathsFrom(next)[0]?.targetId;
      }
      return steps;
    },
    [pathsFrom],
  );
  const totalSteps = useMemo(
    () => (currentNodeId ? trail.length + stepsAfter(currentNodeId, trail) : 0),
    [trail, currentNodeId, stepsAfter],
  );
  // The same, before starting
  const startSteps = useMemo(
    () => (startNodeId ? 1 + stepsAfter(startNodeId, [startNodeId]) : 0),
    [startNodeId, stepsAfter],
  );

  const goTo = useCallback(
    (nextTrail: string[]) => {
      setTrail(nextTrail);
      const nodeId = nextTrail[nextTrail.length - 1];
      if (!nodeId) {
        onStepChange(null);
        return;
      }
      onStepChange(nodeId, false, nextTrail);
    },
    [onStepChange],
  );

  const start = useCallback(() => {
    if (startNodeId) goTo([startNodeId]);
  }, [startNodeId, goTo]);
  // The only way on, or at a branch the one picked
  const next = useCallback(
    (index = 0) => {
      const path = availablePaths[index];
      if (path) goTo([...trail, path.targetId]);
    },
    [availablePaths, trail, goTo],
  );
  const previous = useCallback(() => goTo(trail.slice(0, -1)), [trail, goTo]);
  const finish = useCallback(() => {
    setTrail([]);
    onStepChange(null, true); // Zoom out to the whole flow again
  }, [onStepChange]);

  // ←/→ to step through (→ does nothing at a branch), 1–9 to pick a way on, Esc to stop
  const isWalking = trail.length > 0;
  useEffect(() => {
    if (!isWalking) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;
      // At a branch there's no Next: a way on is picked (clicked, or its number pressed)
      if (event.key === "ArrowRight") {
        if (availablePaths.length > 1) return;
        next();
      } else if (event.key === "ArrowLeft") previous();
      else if (event.key === "Escape") finish();
      else if (/^[1-9]$/.test(event.key) && availablePaths.length > 1)
        next(Number(event.key) - 1);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isWalking, availablePaths, next, previous, finish]);

  const currentNode = currentNodeId ? nodesById.get(currentNodeId) : undefined;
  const info = useMemo(
    () => (currentNode ? getStepInfo(currentNode) : undefined),
    [currentNode],
  );

  // Long text is cut short (the title to a line, the summary to two), and
  // can be expanded to read in full. Collapsed again on each step.
  const [expanded, setExpanded] = useState(false);
  const [isCut, setIsCut] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => setExpanded(false), [currentNodeId]);
  useLayoutEffect(() => {
    if (expanded) return;
    const title = titleRef.current;
    const summary = summaryRef.current;
    setIsCut(
      !!info?.detail ||
        (!!title && title.scrollWidth > title.clientWidth) ||
        (!!summary && summary.scrollHeight > summary.clientHeight + 1),
    );
  }, [info, expanded]);

  const startInfo = useMemo(() => {
    const startNode = startNodeId ? nodesById.get(startNodeId) : undefined;
    return startNode ? getStepInfo(startNode) : undefined;
  }, [startNodeId, nodesById]);

  if (!isFlowVisualization || nodes.length === 0) {
    return null;
  }

  // Before starting: one small button, so the flow isn't covered until it's asked for
  if (!isWalking || !info) {
    return (
      <button
        type="button"
        onClick={start}
        title={
          startInfo
            ? `Step through the flow one hop at a time, starting at ${startInfo.title}`
            : "Step through the flow one hop at a time"
        }
        className="group ml-12 flex h-9 items-center gap-2 rounded-full border border-[color-mix(in_srgb,rgb(var(--ec-page-text))_12%,transparent)] bg-[rgb(var(--ec-card-bg))] pl-1.5 pr-3.5 shadow-[0_1px_1px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.22)] transition-[border-color,box-shadow] duration-150 hover:border-[color-mix(in_srgb,rgb(var(--ec-page-text))_28%,transparent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,rgb(var(--ec-page-text))_30%,transparent)]"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--ec-page-text))] text-[rgb(var(--ec-page-bg))] transition-transform duration-150 group-hover:scale-105">
          <Play className="ml-px h-2.5 w-2.5 fill-current" />
        </span>
        <span className="text-[13px] font-medium tracking-[-0.01em] text-[rgb(var(--ec-page-text))]">
          Walk through
        </span>
        {startSteps > 0 && (
          <span className="font-mono text-[11px] tabular-nums text-[rgb(var(--ec-page-text-muted))]">
            {startSteps} steps
          </span>
        )}
      </button>
    );
  }

  const stepNumber = trail.length;
  const atEnd = availablePaths.length === 0;
  const isBranch = availablePaths.length > 1;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className={CARD}>
      <div className="px-3.5 pt-3 pb-3">
        {/* What kind of step it is, and how far through the flow (on the way it's being walked) */}
        <div className="flex items-center gap-2 min-w-0 h-6">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${info.colorClass}`}
            aria-hidden
          />
          <span className="flex-1 min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.08em] text-[rgb(var(--ec-page-text-muted))]">
            {info.typeLabel}
          </span>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-[rgb(var(--ec-page-text-muted))]">
            <span className="text-[rgb(var(--ec-page-text))]">
              {pad(stepNumber)}
            </span>
            {" / "}
            {pad(totalSteps)}
          </span>
          {info.docsUrl && (
            <a
              href={info.docsUrl}
              aria-label={`Open the docs for ${info.title}`}
              title="Open docs"
              className={ICON_BUTTON}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={finish}
            aria-label="Stop walking through the flow"
            title="Stop (Esc)"
            className={`${ICON_BUTTON} -mr-1`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* A segment per step, filled as they're walked */}
        <div className="mt-2 flex h-[3px] gap-[3px]">
          {totalSteps <= MAX_SEGMENTS ? (
            Array.from({ length: totalSteps }, (_, index) => (
              <span
                key={index}
                className={`h-full flex-1 rounded-full transition-colors duration-300 ${
                  index < stepNumber
                    ? "bg-[rgb(var(--ec-page-text))]"
                    : "bg-[color-mix(in_srgb,rgb(var(--ec-page-text))_12%,transparent)]"
                }`}
              />
            ))
          ) : (
            <span className="h-full flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,rgb(var(--ec-page-text))_12%,transparent)]">
              <span
                className="block h-full rounded-full bg-[rgb(var(--ec-page-text))] transition-[width] duration-300"
                style={{ width: `${(stepNumber / totalSteps) * 100}%` }}
              />
            </span>
          )}
        </div>

        <h3
          ref={titleRef}
          className={`mt-3 text-[15px] font-semibold leading-tight tracking-[-0.02em] text-[rgb(var(--ec-page-text))] ${
            expanded ? "break-words" : "truncate"
          }`}
          title={expanded ? undefined : info.title}
        >
          {info.title}
        </h3>

        {info.summary && (
          <p
            ref={summaryRef}
            onClick={isCut ? () => setExpanded(!expanded) : undefined}
            className={`mt-1 text-[13px] leading-[1.45] text-[rgb(var(--ec-page-text-muted))] ${
              expanded ? "max-h-40 overflow-y-auto" : "line-clamp-2"
            } ${isCut ? "cursor-pointer" : ""}`}
          >
            {info.summary}
          </p>
        )}
        {expanded && info.detail && (
          <p className="mt-2 pt-2 border-t border-[color-mix(in_srgb,rgb(var(--ec-page-text))_10%,transparent)] text-[13px] leading-[1.45] text-[rgb(var(--ec-page-text-muted))] max-h-32 overflow-y-auto">
            {info.detail}
          </p>
        )}
        {isCut && (
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            className="mt-1 text-xs font-medium text-[rgb(var(--ec-page-text))] underline-offset-2 hover:underline"
          >
            {expanded ? "Show less" : "Show more"}
          </button>
        )}

        {/* A branch: each way on, picked by clicking it or pressing its number */}
        {isBranch && (
          <div className="mt-3 overflow-hidden rounded-lg border border-[color-mix(in_srgb,rgb(var(--ec-page-text))_10%,transparent)]">
            {availablePaths.map((path, index) => {
              const target = getStepInfo(path.targetNode).title;
              return (
                <button
                  key={path.targetId}
                  type="button"
                  onClick={() => next(index)}
                  title={`Go this way (${index + 1})`}
                  className={`group flex w-full items-center gap-2 px-2 h-8 text-left text-xs transition-colors hover:bg-[color-mix(in_srgb,rgb(var(--ec-page-text))_5%,transparent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,rgb(var(--ec-page-text))_30%,transparent)] ${
                    index > 0
                      ? "border-t border-[color-mix(in_srgb,rgb(var(--ec-page-text))_10%,transparent)]"
                      : ""
                  }`}
                >
                  <kbd className={QUIET_KEY}>{index + 1}</kbd>
                  <span className="min-w-0 flex-1 truncate">
                    {path.label && (
                      <span className="text-[rgb(var(--ec-page-text-muted))]">
                        {path.label}
                        {" → "}
                      </span>
                    )}
                    <span className="font-medium text-[rgb(var(--ec-page-text))]">
                      {target}
                    </span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[rgb(var(--ec-page-text-muted))] opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mt-3">
          <button
            type="button"
            onClick={previous}
            title="Back (←)"
            className={QUIET_BUTTON}
          >
            <kbd className={QUIET_KEY}>←</kbd>
            Back
          </button>
          {atEnd ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={start}
                title="Walk through again"
                className={`${QUIET_BUTTON} pl-2.5`}
              >
                <RotateCcw className="w-3 h-3" />
                Restart
              </button>
              <button
                type="button"
                onClick={finish}
                title="Finish (Esc)"
                className={`${PRIMARY_BUTTON} pr-2.5`}
              >
                Done
              </button>
            </div>
          ) : isBranch ? (
            <span className="text-xs text-[rgb(var(--ec-page-text-muted))]">
              Pick a path
            </span>
          ) : (
            <button
              type="button"
              onClick={() => next()}
              title="Next (→)"
              className={PRIMARY_BUTTON}
            >
              Next
              <kbd className={PRIMARY_KEY}>→</kbd>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
