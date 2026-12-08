import * as Tooltip from "@radix-ui/react-tooltip";
import { useStoreApi } from "@xyflow/react";
import { EdgeLabelPortal } from "../utils/flow-portals";
import type { CSSProperties, ReactNode } from "react";
import { CROSS_DOMAIN_CLASS } from "./use-cross-domain";
import { usePortalContainer } from "../context/PortalContainerContext";

interface EdgeLabelProps {
  /** The edge's layer, so the label is drawn with it rather than on top of nodes */
  zIndex: number;
  /** Part of cross-domain communication, to highlight */
  crossDomain?: boolean;
  label: ReactNode;
  /** More about the edge (e.g. from a service's sends or receives entry), shown when the label is hovered or focused */
  description?: unknown;
  /** The edge's id: a label with a description takes the pointer, so clicking it selects the edge instead */
  edgeId?: string;
  labelX: number;
  labelY: number;
  style?: CSSProperties;
}

const LABEL_CLASS =
  "ec-edge-label nodrag nopan rounded-[5px] border border-[rgb(var(--ec-page-border))] px-1.5 py-0.5 text-center text-[10px] leading-[14px] tracking-[-0.01em] shadow-[0_1px_2px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(0,0,0,0.08)]";

/**
 * An edge's label, as a small neutral pill (as Vercel's): the first line (what the edge does, e.g. "publishes") in the
 * text colour, any lines after it (the message, or the rest of a route) muted, with no italics. A label with a
 * description underlines its first line (dotted) and shows the description in a tooltip.
 */
export default function EdgeLabel({
  zIndex,
  crossDomain = false,
  label,
  description,
  edgeId,
  labelX,
  labelY,
  style,
}: EdgeLabelProps) {
  if (label === undefined || label === null || label === "") return null;

  const lines = String(label).split("\n");
  const described =
    typeof description === "string" && description.trim() !== ""
      ? description.trim()
      : undefined;

  const pill = (
    <div
      className={`${LABEL_CLASS} ${crossDomain ? CROSS_DOMAIN_CLASS : ""} ${described ? "cursor-help" : ""}`}
      // Focusable when it has a description, so it can be read without a mouse
      tabIndex={described ? 0 : undefined}
      style={{
        position: "absolute",
        transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
        zIndex,
        // Only labels with a description take the pointer (to show it): the rest let clicks through to the edge
        pointerEvents: described ? "all" : "none",
        backgroundColor: "rgb(var(--ec-card-bg))",
        ...style,
      }}
    >
      {lines.map((line, index) => (
        <div
          key={`${line}-${index}`}
          className={`whitespace-nowrap ${
            index > 0
              ? "text-[rgb(var(--ec-page-text-muted))]"
              : `font-medium text-[rgb(var(--ec-page-text))] ${described ? "underline decoration-dotted decoration-[rgb(var(--ec-page-text-muted))] underline-offset-2" : ""}`
          }`}
        >
          {line}
        </div>
      ))}
    </div>
  );

  return (
    <EdgeLabelPortal>
      {described ? (
        <EdgeDescription description={described} edgeId={edgeId}>
          {pill}
        </EdgeDescription>
      ) : (
        pill
      )}
    </EdgeLabelPortal>
  );
}

const TOOLTIP_STYLE: CSSProperties = {
  maxWidth: 280,
  whiteSpace: "pre-line",
};

/** The description's tooltip: only labels with a description have one (each its own provider, so it works anywhere) */
function EdgeDescription({
  description,
  edgeId,
  children,
}: {
  description: string;
  edgeId?: string;
  children: ReactNode;
}) {
  const portalContainer = usePortalContainer();
  const store = useStoreApi();
  // The label sits on the edge, so a click on it selects the edge (as a click on the edge would, where edges can be)
  const selectEdge = () => {
    const { elementsSelectable, addSelectedEdges } = store.getState();
    if (edgeId && elementsSelectable) addSelectedEdges([edgeId]);
  };
  return (
    <Tooltip.Provider delayDuration={200}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild onClick={selectEdge}>
          {children}
        </Tooltip.Trigger>
        <Tooltip.Portal container={portalContainer}>
          <Tooltip.Content
            side="top"
            sideOffset={6}
            className="z-50 rounded-md bg-[rgb(var(--ec-page-text))] px-2 py-1 text-xs text-[rgb(var(--ec-page-bg))] shadow-md"
            // Inline, as the tooltip can be drawn outside the visualiser's styles (e.g. in Studio)
            style={TOOLTIP_STYLE}
          >
            {description}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
