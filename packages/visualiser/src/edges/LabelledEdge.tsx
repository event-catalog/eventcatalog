import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";
import { memo, type CSSProperties } from "react";
import EdgeLabel from "./EdgeLabel";
import { getStepPath, useRoute } from "./route";
import DomainEdgeEnds from "./DomainEdgeEnds";
import { CROSS_DOMAIN_CLASS, isCrossDomain } from "./use-cross-domain";

type PathType = "bezier" | "smoothstep" | "step";

function LabelledEdge({
  pathType,
  ...props
}: EdgeProps & { pathType: PathType }) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    source,
    target,
    sourceHandleId,
    targetHandleId,
    markerStart,
    markerEnd,
    style,
    label,
    labelStyle,
    data,
  } = props;

  const pathProps = {
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  };
  const [edgePath, labelX, labelY, zIndex, domainEnds] = useRoute(
    {
      data,
      source,
      target,
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourceHandleId,
      targetHandleId,
    },
    pathType === "bezier"
      ? getBezierPath(pathProps)
      : getStepPath({
          ...pathProps,
          ...(pathType === "step" ? { borderRadius: 0 } : {}),
        }),
  );

  const crossDomain = isCrossDomain(data);

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerStart={markerStart}
        markerEnd={markerEnd}
        style={style}
        className={crossDomain ? CROSS_DOMAIN_CLASS : undefined}
      />
      <DomainEdgeEnds ends={domainEnds} />
      <EdgeLabel
        zIndex={zIndex}
        crossDomain={crossDomain}
        label={label}
        description={data?.description}
        edgeId={id}
        labelX={labelX}
        labelY={labelY}
        style={labelStyle as CSSProperties}
      />
    </>
  );
}

// Memoized like every edge (these draw every message edge when messages aren't simulated)
export const LabelledDefaultEdge = memo(function LabelledDefaultEdge(
  props: EdgeProps,
) {
  return <LabelledEdge {...props} pathType="bezier" />;
});

export const LabelledSmoothStepEdge = memo(function LabelledSmoothStepEdge(
  props: EdgeProps,
) {
  return <LabelledEdge {...props} pathType="smoothstep" />;
});

export const LabelledStepEdge = memo(function LabelledStepEdge(
  props: EdgeProps,
) {
  return <LabelledEdge {...props} pathType="step" />;
});
