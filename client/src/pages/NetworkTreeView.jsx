import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Maximize2, Move, Search, User, ZoomIn, ZoomOut } from 'lucide-react';
import './NetworkTreeView.css';

const NODE_W = 140;
const NODE_H = 68;
const H_GAP = 28;
const V_GAP = 72;

function layoutTree(root, collapsedMap) {
  if (!root) return { nodes: [], edges: [], width: 400, height: 300 };

  const nodes = [];
  const edges = [];

  function measure(node) {
    const isExpanded = !collapsedMap[node.username];
    const children = isExpanded && Array.isArray(node.children) ? node.children : [];
    if (children.length === 0) {
      node._subW = NODE_W;
      return NODE_W;
    }
    const total = children.reduce((sum, c) => sum + measure(c), 0) + H_GAP * (children.length - 1);
    node._subW = Math.max(NODE_W, total);
    return node._subW;
  }

  measure(root);

  let maxX = 0;
  let maxY = 0;

  function place(node, leftX, depth) {
    const isExpanded = !collapsedMap[node.username];
    const children = isExpanded && Array.isArray(node.children) ? node.children : [];
    const x = leftX + node._subW / 2;
    const y = 40 + depth * (NODE_H + V_GAP);
    maxX = Math.max(maxX, x + NODE_W / 2 + 40);
    maxY = Math.max(maxY, y + NODE_H + 40);

    nodes.push({ ...node, x, y, hasChildren: Array.isArray(node.children) && node.children.length > 0, isExpanded });

    let cursorX = leftX;
    for (const child of children) {
      const childX = cursorX + child._subW / 2;
      const childY = 40 + (depth + 1) * (NODE_H + V_GAP);
      edges.push({
        id: `${node.username}->${child.username}`,
        x1: x,
        y1: y + NODE_H,
        x2: childX,
        y2: childY,
      });
      place(child, cursorX, depth + 1);
      cursorX += child._subW + H_GAP;
    }
  }

  place(root, 40, 0);
  return { nodes, edges, width: Math.max(600, maxX), height: Math.max(360, maxY) };
}

export default function NetworkTreeView() {
  const [tree, setTree] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const canvasRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [collapsedMap, setCollapsedMap] = useState({});
  const [selectedNode, setSelectedNode] = useState(null);

  const username = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('vaultx_user') || 'null')?.username || '';
    } catch {
      return '';
    }
  }, []);

  const loadTree = useCallback(async () => {
    if (!username) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/referrals/tree?username=${encodeURIComponent(username)}`);
      const data = await res.json();
      const rootNode = data?.tree || (data?.username ? data : null);
      if (res.ok && rootNode) {
        setTree(rootNode);
        setSelectedNode(rootNode);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  const { nodes, edges, width, height } = useMemo(
    () => layoutTree(tree, collapsedMap),
    [tree, collapsedMap]
  );

  const toggleCollapse = (uname) => {
    setCollapsedMap((prev) => ({ ...prev, [uname]: !prev[uname] }));
  };

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handlePointerUp = () => setDragging(false);

  const fitToScreen = useCallback((treeWidth) => {
    const cw = canvasRef.current?.clientWidth || window.innerWidth;
    if (!cw || !treeWidth) return;
    const nextZoom = cw < 768 ? Math.min(1, Math.max(0.28, Number(((cw - 16) / treeWidth).toFixed(2)))) : 1;
    setZoom(nextZoom);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (tree && width) {
      fitToScreen(width);
    }
  }, [tree, width, fitToScreen]);

  const resetView = () => fitToScreen(width);

  const q = query.trim().toLowerCase();

  return (
    <div className="vx-ov-page" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Toolbar */}
      <div
        className="vx-glass-card"
        style={{
          padding: '14px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 220px', maxWidth: 320 }}>
          <Search size={15} style={{ color: 'var(--vx-text-muted)' }} />
          <input
            type="text"
            className="vx-input no-icon"
            placeholder="Search downline @username..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ height: 34, fontSize: '0.8rem' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Move size={13} /> Drag to pan
          </span>
          <button type="button" className="vx-icon-action" onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))} title="Zoom Out">
            <ZoomOut size={15} />
          </button>
          <span style={{ fontSize: '0.76rem', fontWeight: 700, minWidth: 42, textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" className="vx-icon-action" onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))} title="Zoom In">
            <ZoomIn size={15} />
          </button>
          <button type="button" className="vx-icon-action" onClick={resetView} title="Reset View">
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      {/* Draggable SVG-Connected Canvas */}
      <div
        ref={canvasRef}
        className="vx-glass-card"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{
          position: 'relative',
          height: 'min(520px, 68vh)',
          overflow: 'hidden',
          cursor: dragging ? 'grabbing' : 'grab',
          userSelect: 'none',
          touchAction: 'none',
          background: 'radial-gradient(circle at top, rgba(212, 175, 55, 0.05), rgba(10, 13, 10, 0.96) 70%)',
        }}
      >
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--vx-text-muted)' }}>
            Loading network tree...
          </div>
        ) : !tree ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--vx-text-muted)' }}>
            No network data available yet.
          </div>
        ) : (
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'top left',
              width,
              height,
              position: 'relative',
            }}
          >
            {/* Connected Curved SVG Lines */}
            <svg
              width={width}
              height={height}
              style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
            >
              {edges.map((e) => {
                const midY = (e.y1 + e.y2) / 2;
                return (
                  <path
                    key={e.id}
                    d={`M ${e.x1} ${e.y1} C ${e.x1} ${midY}, ${e.x2} ${midY}, ${e.x2} ${e.y2}`}
                    fill="none"
                    stroke="rgba(212, 175, 55, 0.45)"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>

            {/* Nodes */}
            {nodes.map((n) => {
              const isMatched = q.length > 0 && n.username.toLowerCase().includes(q);
              const isDimmed = q.length > 0 && !isMatched;
              const isSelected = selectedNode?.username === n.username;
              return (
                <button
                  key={n.username}
                  type="button"
                  onClick={() => {
                    setSelectedNode(n);
                    if (n.hasChildren) toggleCollapse(n.username);
                  }}
                  style={{
                    position: 'absolute',
                    left: n.x - NODE_W / 2,
                    top: n.y,
                    width: NODE_W,
                    height: NODE_H,
                    borderRadius: 14,
                    padding: '8px 10px',
                    background: n.level === 0 ? 'rgba(212, 175, 55, 0.14)' : 'rgba(20, 24, 20, 0.95)',
                    border: isSelected || isMatched
                      ? '1.5px solid #d4af37'
                      : '1px solid rgba(255,255,255,0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    cursor: 'pointer',
                    opacity: isDimmed ? 0.35 : 1,
                    boxShadow: isMatched ? '0 0 18px rgba(212, 175, 55, 0.35)' : '0 6px 18px rgba(0,0,0,0.35)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {n.level === 0 ? (
                      <Crown size={15} style={{ color: '#d4af37' }} />
                    ) : (
                      <User size={14} style={{ color: '#c0c6d0' }} />
                    )}
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fff', maxWidth: 96, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      @{n.username}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.66rem', color: 'var(--vx-text-muted)' }}>
                    {n.level === 0 ? 'You (Root)' : `Level ${n.level}`}
                    {n.hasChildren ? ` • ${n.children.length} ${n.isExpanded ? '▾' : '▸'}` : ''}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
