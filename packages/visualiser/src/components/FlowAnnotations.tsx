import {
  memo,
  useCallback,
  useId,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  useStore,
  useStoreApi,
  type NodeChange,
  type ReactFlowState,
} from "@xyflow/react";
import { Info } from "lucide-react";
import { CanvasPortal } from "../utils/flow-portals";
import {
  getAnnotationBounds,
  getFlowAnnotationColor,
  type FlowAnnotationGroup,
} from "../utils/flow-annotations";

/** Space between the box and the steps in it */
const PADDING = 24;
/** A box with other annotations inside it is drawn this much further out for each level of them, so their borders and titles don't touch */
const LEVEL_PADDING = 32;
/** How wide the description can get when it's shown */
const DESCRIPTION_WIDTH = 280;

const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

const AnnotationBox = memo(function AnnotationBox({
  group,
  color,
  onDragStart,
  onDragEnd,
}: {
  group: FlowAnnotationGroup;
  color: string;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}) {
  const descriptionId = useId();
  // One subscription per box, returning a string, so it only re-renders when
  // the box moves (a step in it is dragged or laid out again), not on pan or zoom
  const selectBounds = useCallback(
    (state: ReactFlowState) => {
      const bounds = getAnnotationBounds(
        group.nodeIds,
        state.nodeLookup,
        PADDING + group.level * LEVEL_PADDING,
      );
      return bounds
        ? `${bounds.x},${bounds.y},${bounds.width},${bounds.height}`
        : "";
    },
    [group.nodeIds, group.level],
  );
  const key = useStore(selectBounds);
  // The description is shown while the title is hovered or focused, so a flow
  // with many annotations stays readable
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);

  // Dragging the title moves every step in the box, as dragging the steps
  // themselves would (position changes through onNodesChange)
  const storeApi = useStoreApi();
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const moveSteps = useCallback(
    (event: PointerEvent<HTMLDivElement>, done: boolean) => {
      const last = lastPointer.current;
      if (!last) return;
      const { transform, nodeLookup, triggerNodeChanges } = storeApi.getState();
      const zoom = transform[2];
      let dx = (event.clientX - last.x) / zoom;
      let dy = (event.clientY - last.y) / zoom;
      const members = group.nodeIds
        .map((id) => nodeLookup.get(id))
        .filter((node) => !!node && !node.hidden);
      // Steps kept inside their container (an expanded sub-flow's) stay in it, as when they're dragged themselves
      for (const node of members) {
        const parent =
          node!.extent === "parent" && node!.parentId
            ? nodeLookup.get(node!.parentId)
            : undefined;
        if (!parent?.measured.width || !parent.measured.height) continue;
        const { x, y } = node!.position;
        const maxX = parent.measured.width - (node!.measured.width ?? 0);
        const maxY = parent.measured.height - (node!.measured.height ?? 0);
        dx = Math.min(Math.max(dx, -x), Math.max(maxX - x, 0));
        dy = Math.min(Math.max(dy, -y), Math.max(maxY - y, 0));
      }
      if (!done && dx === 0 && dy === 0) return;
      lastPointer.current = { x: event.clientX, y: event.clientY };
      const changes: NodeChange[] = members.map((node) => ({
        id: node!.id,
        type: "position",
        position: { x: node!.position.x + dx, y: node!.position.y + dy },
        dragging: !done,
      }));
      triggerNodeChanges(changes);
    },
    [group.nodeIds, storeApi],
  );
  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      lastPointer.current = { x: event.clientX, y: event.clientY };
      setDragging(true);
      onDragStart?.();
    },
    [onDragStart],
  );
  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => moveSteps(event, false),
    [moveSteps],
  );
  const onPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!lastPointer.current) return;
      moveSteps(event, true);
      lastPointer.current = null;
      setDragging(false);
      onDragEnd?.();
      if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
    },
    [moveSteps, onDragEnd],
  );

  if (!key) return null;
  const active = open || dragging;
  const showDescription = open && !dragging;
  const [x, y, width, height] = key.split(",").map(Number);

  return (
    <div
      className="absolute"
      style={{
        width,
        height,
        transform: `translate(${x}px, ${y}px)`,
        pointerEvents: "none",
        // Over the other boxes while it's hovered or dragged
        zIndex: active ? 1 : undefined,
      }}
      data-annotation-id={group.id}
    >
      {/* A solid hairline and a faint wash of the annotation's colour: enough to see the group, quiet enough to read the steps */}
      <div
        className="absolute inset-0 rounded-2xl border transition-[border-color,background-color,box-shadow] duration-200 ease-out"
        style={{
          borderColor: tint(color, active ? 55 : 22),
          backgroundColor: tint(color, active ? 9 : 5),
          boxShadow: active ? `0 0 0 4px ${tint(color, 8)}` : undefined,
        }}
      />
      {/* The title sits just above the box's top left corner, like a frame's name */}
      <div
        // nopan/nodrag: React Flow leaves the pointer to the drag here, rather than panning
        className={`nopan nodrag select-none absolute left-1 bottom-full mb-1.5 flex h-5 max-w-full items-center gap-1.5 rounded-[5px] px-1 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,rgb(var(--ec-page-text))_35%,transparent)] ${
          active
            ? "text-[rgb(var(--ec-page-text))]"
            : "text-[rgb(var(--ec-page-text-muted))]"
        }`}
        style={{
          pointerEvents: "auto",
          cursor: dragging ? "grabbing" : "grab",
          touchAction: "none",
        }}
        tabIndex={0}
        role="note"
        aria-label={group.title}
        aria-describedby={group.description ? descriptionId : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden
        />
        <span className="truncate text-[12px] font-medium tracking-[-0.01em]">
          {group.title}
        </span>
        {group.description && (
          <Info
            className={`h-3 w-3 shrink-0 transition-opacity duration-150 ${
              active ? "opacity-100" : "opacity-50"
            }`}
            strokeWidth={2}
            aria-hidden
          />
        )}
        {group.description && (
          // Inverted, as a tooltip: the page's text colour as its background
          <div
            id={descriptionId}
            role="tooltip"
            className={`absolute left-0 bottom-full mb-2 rounded-md bg-[rgb(var(--ec-page-text))] px-2.5 py-1.5 text-[12px] leading-[1.45] text-[rgb(var(--ec-page-bg))] shadow-[0_4px_12px_-2px_rgba(0,0,0,0.25)] transition-[opacity,transform] duration-150 ease-out ${
              showDescription
                ? "opacity-100 translate-y-0"
                : "pointer-events-none opacity-0 translate-y-1"
            }`}
            style={{ width: DESCRIPTION_WIDTH }}
          >
            {group.description}
            <span className="absolute left-3 top-full h-2 w-2 -translate-y-1 rotate-45 bg-[rgb(var(--ec-page-text))]" />
          </div>
        )}
      </div>
    </div>
  );
});

/**
 * The annotations an author pinned to a flow's steps: a tinted box around the
 * steps each one covers, with its title above it (and its description when the
 * title is hovered or focused). Dragging the title moves the steps in the box. Drawn over
 * the canvas (in its coordinates), so the boxes follow the steps wherever the
 * layout, a drag, swimlanes or an expanded sub-flow put them.
 */
export default memo(function FlowAnnotations({
  groups,
  onDragStart,
  onDragEnd,
}: {
  groups: FlowAnnotationGroup[];
  /** A group starts and stops being dragged by its title (as onNodeDragStart / onNodeDragStop, which this drag doesn't fire) */
  onDragStart?: () => void;
  onDragEnd?: () => void;
}) {
  if (groups.length === 0) return null;
  return (
    <CanvasPortal>
      {groups.map((group) => (
        <AnnotationBox
          key={group.id}
          group={group}
          color={getFlowAnnotationColor(group.color)}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        />
      ))}
    </CanvasPortal>
  );
});
