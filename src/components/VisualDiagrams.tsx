import { useMemo, useRef, useState } from 'react';
import { Download, Minus, Plus, RotateCcw } from 'lucide-react';

export interface FlowchartNode {
  id: string;
  label: string;
  kind: 'start' | 'step' | 'decision' | 'end';
  level: number;
  detail?: string;
}

export interface FlowchartEdge {
  from: string;
  to: string;
  label?: string;
}

export interface MindMapRoot {
  label: string;
  children: {
    label: string;
    summary?: string;
    children: { label: string }[];
  }[];
}

function wrapLabel(text: string, maxChars = 20): string[] {
  const words = (text || '').trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w.slice(0, maxChars);
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function downloadSvgElement(svgEl: SVGSVGElement | null, filename: string) {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgEl);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function InteractiveFlowchart({
  nodes,
  edges,
  title = 'flowchart',
}: {
  nodes: FlowchartNode[];
  edges: FlowchartEdge[];
  title?: string;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const layout = useMemo(() => {
    const levels = new Map<number, FlowchartNode[]>();
    for (const n of nodes) {
      const lvl = Math.max(0, Math.min(8, Number.isFinite(n.level) ? Math.round(n.level) : 0));
      const arr = levels.get(lvl) || [];
      arr.push(n);
      levels.set(lvl, arr);
    }
    const sortedLevels = Array.from(levels.keys()).sort((a, b) => a - b);
    const maxCols = Math.max(1, ...Array.from(levels.values()).map((a) => a.length));

    const nodeW = 196;
    const nodeH = 66;
    const gapX = 48;
    const gapY = 64;
    const padX = 56;
    const padY = 44;

    const width = Math.max(680, padX * 2 + maxCols * nodeW + (maxCols - 1) * gapX);
    const height = Math.max(360, padY * 2 + sortedLevels.length * nodeH + Math.max(0, sortedLevels.length - 1) * gapY);

    const positioned = new Map<string, { node: FlowchartNode; x: number; y: number; cx: number; cy: number }>();

    sortedLevels.forEach((lvl, rowIdx) => {
      const rowNodes = levels.get(lvl) || [];
      const rowWidth = rowNodes.length * nodeW + (rowNodes.length - 1) * gapX;
      const startX = (width - rowWidth) / 2;
      const y = padY + rowIdx * (nodeH + gapY);
      rowNodes.forEach((node, colIdx) => {
        const x = startX + colIdx * (nodeW + gapX);
        positioned.set(node.id, { node, x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 });
      });
    });

    return { width, height, nodeW, nodeH, positioned };
  }, [nodes]);

  const selectedNode = selectedId ? layout.positioned.get(selectedId)?.node : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[#6B7280] dark:text-slate-400">
          Click any node for details · {nodes.length} steps
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out flowchart"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/15 inline-flex items-center justify-center hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono tabular-nums px-1.5 text-[#4B5563] dark:text-slate-300">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in flowchart"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/15 inline-flex items-center justify-center hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset zoom"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/15 inline-flex items-center justify-center hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => downloadSvgElement(svgRef.current, `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            SVG
          </button>
        </div>
      </div>

      <div className="overflow-auto rounded-xl border border-slate-200 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#0B1021] p-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          style={{ width: `${Math.round(layout.width * zoom)}px`, maxWidth: 'none' }}
          className="mx-auto block"
          role="img"
          aria-label={`Flowchart diagram for ${title}`}
        >
          <defs>
            <marker
              id="gz-arrow"
              markerWidth="10"
              markerHeight="8"
              refX="8"
              refY="4"
              orient="auto"
            >
              <polygon points="0 0, 10 4, 0 8" fill="#64748B" />
            </marker>
          </defs>

          {/* Edges */}
          {edges.map((edge, idx) => {
            const from = layout.positioned.get(edge.from);
            const to = layout.positioned.get(edge.to);
            if (!from || !to) return null;

            const startX = from.cx;
            const startY = from.y + layout.nodeH;
            const endX = to.cx;
            const endY = to.y;
            const sameRow = Math.abs(from.y - to.y) < 10;

            const d = sameRow
              ? `M ${from.x + layout.nodeW} ${from.cy} L ${to.x} ${to.cy}`
              : `M ${startX} ${startY} C ${startX} ${startY + 28}, ${endX} ${endY - 28}, ${endX} ${endY - 2}`;

            const labelX = sameRow ? (from.x + layout.nodeW + to.x) / 2 : (startX + endX) / 2;
            const labelY = sameRow ? from.cy - 8 : (startY + endY) / 2;

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="2"
                  markerEnd="url(#gz-arrow)"
                />
                {edge.label && (
                  <g>
                    <rect
                      x={labelX - Math.max(18, edge.label.length * 4)}
                      y={labelY - 10}
                      width={Math.max(36, edge.label.length * 8)}
                      height="20"
                      rx="6"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text
                      x={labelX}
                      y={labelY + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#334155"
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {Array.from(layout.positioned.values()).map(({ node, x, y, cx, cy }) => {
            const isSelected = selectedId === node.id;
            const lines = wrapLabel(node.label, 22);
            const palette =
              node.kind === 'start'
                ? { fill: '#EFF6FF', stroke: '#2563EB', text: '#1E3A8A' }
                : node.kind === 'end'
                  ? { fill: '#ECFDF5', stroke: '#059669', text: '#065F46' }
                  : node.kind === 'decision'
                    ? { fill: '#FFFBEB', stroke: '#D97706', text: '#78350F' }
                    : { fill: '#FFFFFF', stroke: '#94A3B8', text: '#0F172A' };

            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(isSelected ? null : node.id)}
                className="cursor-pointer"
              >
                {node.kind === 'decision' ? (
                  <polygon
                    points={`${cx},${y - 4} ${x + layout.nodeW + 8},${cy} ${cx},${y + layout.nodeH + 4} ${x - 8},${cy}`}
                    fill={palette.fill}
                    stroke={isSelected ? '#1D4ED8' : palette.stroke}
                    strokeWidth={isSelected ? 3 : 2}
                  />
                ) : (
                  <rect
                    x={x}
                    y={y}
                    width={layout.nodeW}
                    height={layout.nodeH}
                    rx={node.kind === 'start' || node.kind === 'end' ? 30 : 12}
                    fill={palette.fill}
                    stroke={isSelected ? '#1D4ED8' : palette.stroke}
                    strokeWidth={isSelected ? 3 : 1.75}
                  />
                )}
                {lines.map((line, li) => {
                  const totalH = lines.length * 15;
                  const ty = cy - totalH / 2 + li * 15 + 11;
                  return (
                    <text
                      key={li}
                      x={cx}
                      y={ty}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="600"
                      fill={palette.text}
                    >
                      {line}
                    </text>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {selectedNode && (
        <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 text-xs sm:text-sm space-y-1">
          <div className="font-semibold text-[#111827] dark:text-white">{selectedNode.label}</div>
          <div className="text-[#4B5563] dark:text-slate-300">
            {selectedNode.detail || `Step type: ${selectedNode.kind}`}
          </div>
        </div>
      )}
    </div>
  );
}

const BRANCH_COLORS = ['#2563EB', '#059669', '#D97706', '#7C3AED', '#DC2626', '#0891B2'];

export function InteractiveMindMap({
  root,
  title = 'mind-map',
}: {
  root: MindMapRoot;
  title?: string;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const [selectedSummary, setSelectedSummary] = useState<{ label: string; summary?: string } | null>(null);

  const layout = useMemo(() => {
    const branches = Array.isArray(root?.children) ? root.children : [];
    const half = Math.ceil(branches.length / 2);
    const leftBranches = branches.slice(0, half);
    const rightBranches = branches.slice(half);

    const width = 980;
    const maxSideRows = Math.max(
      leftBranches.reduce((sum, b, idx) => sum + (collapsed[idx] ? 1 : Math.max(1, (b.children || []).length)), 0),
      rightBranches.reduce((sum, b, idx) => sum + (collapsed[half + idx] ? 1 : Math.max(1, (b.children || []).length)), 0),
      4,
    );
    const height = Math.max(420, 120 + maxSideRows * 52);
    const cx = width / 2;
    const cy = height / 2;

    return { width, height, cx, cy, leftBranches, rightBranches, half };
  }, [root, collapsed]);

  const toggleBranch = (branchIndex: number, branch: { label: string; summary?: string }) => {
    setSelectedSummary(branch);
    setCollapsed((prev) => ({ ...prev, [branchIndex]: !prev[branchIndex] }));
  };

  const renderSide = (
    list: MindMapRoot['children'],
    side: 'left' | 'right',
    indexOffset: number,
  ) => {
    const totalSlots = list.reduce(
      (sum, b, idx) => sum + (collapsed[indexOffset + idx] ? 1 : Math.max(1, (b.children || []).length)),
      0,
    );
    const usableH = layout.height - 96;
    const slotH = usableH / Math.max(1, totalSlots);
    let cursorY = 48;

    return list.map((branch, idx) => {
      const globalIdx = indexOffset + idx;
      const color = BRANCH_COLORS[globalIdx % BRANCH_COLORS.length];
      const isCollapsed = Boolean(collapsed[globalIdx]);
      const leaves = isCollapsed ? [] : branch.children || [];
      const slots = Math.max(1, leaves.length);
      const branchCenterY = cursorY + (slots * slotH) / 2;
      const branchX = side === 'left' ? layout.cx - 210 : layout.cx + 210;
      const rootEdgeX = side === 'left' ? layout.cx - 86 : layout.cx + 86;
      const branchInnerX = side === 'left' ? branchX + 76 : branchX - 76;
      const branchOuterX = side === 'left' ? branchX - 76 : branchX + 76;

      const leafElements = leaves.map((leaf, li) => {
        const ly = cursorY + (li + 0.5) * slotH;
        const leafX = side === 'left' ? branchX - 180 : branchX + 180;
        const leafAnchorX = side === 'left' ? leafX + 72 : leafX - 72;
        const leafLines = wrapLabel(leaf.label, 18);
        return (
          <g key={`leaf-${globalIdx}-${li}`}>
            <path
              d={`M ${branchOuterX} ${branchCenterY} C ${(branchOuterX + leafAnchorX) / 2} ${branchCenterY}, ${(branchOuterX + leafAnchorX) / 2} ${ly}, ${leafAnchorX} ${ly}`}
              fill="none"
              stroke={color}
              strokeOpacity="0.45"
              strokeWidth="1.75"
            />
            <rect
              x={leafX - 72}
              y={ly - 17}
              width={144}
              height={34}
              rx={8}
              fill="#FFFFFF"
              stroke={color}
              strokeOpacity="0.5"
              strokeWidth="1.25"
            />
            <text
              x={leafX}
              y={ly + (leafLines.length > 1 ? -1 : 4)}
              textAnchor="middle"
              fontSize="11"
              fontWeight="500"
              fill="#1E293B"
            >
              {leafLines[0]}
            </text>
            {leafLines[1] && (
              <text x={leafX} y={ly + 11} textAnchor="middle" fontSize="10.5" fill="#475569">
                {leafLines[1]}
              </text>
            )}
          </g>
        );
      });

      cursorY += slots * slotH;
      const branchLines = wrapLabel(branch.label, 17);

      return (
        <g key={`branch-${globalIdx}`}>
          <path
            d={`M ${rootEdgeX} ${layout.cy} C ${(rootEdgeX + branchInnerX) / 2} ${layout.cy}, ${(rootEdgeX + branchInnerX) / 2} ${branchCenterY}, ${branchInnerX} ${branchCenterY}`}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
          />
          {leafElements}
          <g onClick={() => toggleBranch(globalIdx, branch)} className="cursor-pointer">
            <rect
              x={branchX - 76}
              y={branchCenterY - 24}
              width={152}
              height={48}
              rx={12}
              fill={color}
            />
            <text
              x={branchX}
              y={branchCenterY + (branchLines.length > 1 ? -2 : 4)}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {branchLines[0]}
            </text>
            {branchLines[1] && (
              <text
                x={branchX}
                y={branchCenterY + 12}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="600"
                fill="#FFFFFF"
                fillOpacity="0.92"
              >
                {branchLines[1]}
              </text>
            )}
          </g>
        </g>
      );
    });
  };

  const rootLines = wrapLabel(root?.label || title, 16);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[#6B7280] dark:text-slate-400">
          Click any colored branch to expand/collapse sub-topics
        </span>
        <button
          type="button"
          onClick={() => downloadSvgElement(svgRef.current, `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`)}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export SVG
        </button>
      </div>

      <div className="overflow-auto rounded-xl border border-slate-200 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#0B1021] p-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="w-full min-w-[780px] h-auto block mx-auto"
          role="img"
          aria-label={`Mind map for ${title}`}
        >
          {renderSide(layout.leftBranches, 'left', 0)}
          {renderSide(layout.rightBranches, 'right', layout.half)}

          {/* Root topic node */}
          <g>
            <rect
              x={layout.cx - 86}
              y={layout.cy - 34}
              width={172}
              height={68}
              rx={16}
              fill="#0F172A"
              stroke="#2563EB"
              strokeWidth="3"
            />
            {rootLines.map((line, idx) => (
              <text
                key={idx}
                x={layout.cx}
                y={layout.cy - (rootLines.length - 1) * 8 + idx * 17 + 5}
                textAnchor="middle"
                fontSize="13.5"
                fontWeight="800"
                fill="#FFFFFF"
              >
                {line}
              </text>
            ))}
          </g>
        </svg>
      </div>

      {selectedSummary?.summary && (
        <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 text-xs sm:text-sm">
          <strong className="text-[#111827] dark:text-white">{selectedSummary.label}:</strong>{' '}
          <span className="text-[#4B5563] dark:text-slate-300">{selectedSummary.summary}</span>
        </div>
      )}
    </div>
  );
}
