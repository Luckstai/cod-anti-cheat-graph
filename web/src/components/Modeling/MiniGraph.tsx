import { memo, useMemo } from "react";
import type { GraphPreviewEdge, GraphPreviewNode } from "@/data/ontology";
import { cn } from "@/lib/utils";

type MiniGraphProps = {
  nodes: GraphPreviewNode[];
  edges: GraphPreviewEdge[];
};

const groupColors: Record<string, string> = {
  core: "#a855f7",
  event: "#0ea5e9",
  infrastructure: "#22c55e",
};

const MiniGraph = ({ nodes, edges }: MiniGraphProps) => {
  const layerSpacing = 100;
  const rowSpacing = 60;
  const margin = 40;

  const positionedNodes = useMemo(() => {
    const maxLayer = Math.max(...nodes.map((node) => node.layer));
    const maxOrder = Math.max(...nodes.map((node) => node.order));

    const width = margin * 2 + maxLayer * layerSpacing;
    const height = margin * 2 + maxOrder * rowSpacing;

    const coords = nodes.map((node) => ({
      ...node,
      x: margin + node.layer * layerSpacing,
      y: margin + node.order * rowSpacing,
    }));

    return {
      width: Math.max(width, 360),
      height: Math.max(height, 320),
      nodes: coords,
    };
  }, [nodes]);

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4">
      <svg
        viewBox={`0 0 ${positionedNodes.width} ${positionedNodes.height}`}
        className="h-80 w-full text-foreground/80"
      >
        <defs>
          <marker
            id="arrow"
            markerWidth="8"
            markerHeight="8"
            refX="8"
            refY="4"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
          </marker>
        </defs>

        {edges.map((edge) => {
          const source = positionedNodes.nodes.find((node) => node.id === edge.source);
          const target = positionedNodes.nodes.find((node) => node.id === edge.target);
          if (!source || !target) return null;

          return (
            <g key={edge.id}>
              <line
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke="currentColor"
                strokeWidth={1.5}
                markerEnd="url(#arrow)"
                className="opacity-60"
              />
              <text
                x={(source.x + target.x) / 2}
                y={(source.y + target.y) / 2 - 6}
                className="fill-foreground text-[8px]"
                textAnchor="middle"
              >
                {edge.label}
              </text>
            </g>
          );
        })}

        {positionedNodes.nodes.map((node) => (
          <g key={node.id}>
            <circle cx={node.x} cy={node.y} r={18} fill={groupColors[node.group]} className="opacity-80" />
            <text
              x={node.x}
              y={node.y + 3}
              className="fill-background text-[10px] font-semibold"
              textAnchor="middle"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
        {Object.entries(groupColors).map(([group, color]) => (
          <div key={group} className="flex items-center gap-2">
            <span className={cn("h-3 w-3 rounded-full")} style={{ backgroundColor: color }} />
            <span className="capitalize">{group}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default memo(MiniGraph);
