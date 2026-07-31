import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { ConnectionNode, ConnectionEdge, Track } from '../types';
import { usePlayer } from '../lib/player';
import ScrollGenealogyMap from '../components/ScrollGenealogyMap';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

const COLOR_MAP: Record<string, string> = {
  blonde: '#F5E6B3',
  'to-pimp-a-butterfly': '#3B2E1F',
  'in-rainbows': '#C45B2E',
  igor: '#E84C8A',
  ctrl: '#8FB89C',
  madvillainy: '#717568',
  punisher: '#2A3D45',
  melodrama: '#2B3A67',
  untrue: '#1A1D20'
};

export const ConnectionMap: React.FC = () => {
  const [searchParams] = useSearchParams();
  const trackIdFilter = searchParams.get('track');
  const navigate = useNavigate();
  const { showToast, showError, showSuccess } = useToast();
  const confirm = useConfirm();

  const [viewMode, setViewMode] = useState<'network' | 'genealogy'>('network');
  const [graph, setGraph] = useState<{ nodes: ConnectionNode[]; edges: ConnectionEdge[] }>({
    nodes: [],
    edges: []
  });
  const [loading, setLoading] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<ConnectionNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<ConnectionEdge | null>(null);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedNodeTypeFilter, setSelectedNodeTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Canvas zoom & pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchDistRef = useRef<number | null>(null);

  // Add Edge Modal state
  const [isAddEdgeModalOpen, setIsAddEdgeModalOpen] = useState<boolean>(false);
  const [sourceNodeId, setSourceNodeId] = useState<string>('');
  const [targetNodeId, setTargetNodeId] = useState<string>('');
  const [edgeType, setEdgeType] = useState<string>('mood-cousin');
  const [edgeDesc, setEdgeDesc] = useState<string>('');
  const [submittingEdge, setSubmittingEdge] = useState<boolean>(false);

  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  const loadGraph = () => {
    setLoading(true);
    api
      .getGraph(trackIdFilter || undefined, selectedTypeFilter !== 'all' ? selectedTypeFilter : undefined)
      .then((data) => {
        setGraph(data);

        // Position nodes in radial or grid layout
        const posMap: Record<string, { x: number; y: number }> = {};
        const count = data.nodes.length;
        const radius = Math.min(300, Math.max(180, count * 24));
        const centerX = 400;
        const centerY = 320;

        data.nodes.forEach((node: ConnectionNode, index: number) => {
          const angle = (index / count) * 2 * Math.PI;
          posMap[node.id] = {
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle)
          };
        });

        setNodePositions(posMap);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGraph();
  }, [trackIdFilter, selectedTypeFilter]);

  // Pan & Touch canvas handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target instanceof SVGElement && e.target.tagName === 'svg') {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch controls for mobile pan & pinch-zoom
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX - pan.x, y: e.touches[0].clientY - pan.y });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchDistRef.current = dist;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      setPan({ x: e.touches[0].clientX - dragStart.x, y: e.touches[0].clientY - dragStart.y });
    } else if (e.touches.length === 2 && touchDistRef.current) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchDistRef.current;
      setZoom((z) => Math.min(2.5, Math.max(0.5, z * factor)));
      touchDistRef.current = dist;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    touchDistRef.current = null;
  };

  const handleAddEdgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceNodeId || !targetNodeId || sourceNodeId === targetNodeId) {
      showToast('Please select two distinct nodes to connect.', 'warning');
      return;
    }
    setSubmittingEdge(true);
    try {
      await api.createEdge({
        source: sourceNodeId,
        target: targetNodeId,
        type: edgeType as any,
        description: edgeDesc || 'Community curated connection',
        label: edgeType
      });
      setIsAddEdgeModalOpen(false);
      setSourceNodeId('');
      setTargetNodeId('');
      setEdgeDesc('');
      showSuccess('Connection created.');
      loadGraph();
    } catch (err: any) {
      console.error(err);
      showError(err?.message || 'Failed to connect nodes.');
    } finally {
      setSubmittingEdge(false);
    }
  };

  const { playTrack } = usePlayer();

  const handlePlayNodeTrack = (node: ConnectionNode) => {
    api.getTrack(node.id).then((res) => {
      if (res.track) {
        playTrack(res.track);
      }
    }).catch(console.error);
  };

  return (
    <div className="max-w-[1480px] mx-auto px-6 py-12 pb-32">
      <div className="meta-ink mb-2">GRAPH · THE CONNECTION MAP</div>
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display font-black text-5xl md:text-7xl tracking-tighter uppercase">
            THE MAP.
          </h1>
          <p className="font-editorial italic text-xl max-w-xl mt-2 text-[var(--ink-soft)]">
            every line is a reason to listen to another song. connect tracks, map sample genealogy, and explore the felt network.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setIsAddEdgeModalOpen(true)}
            className="brutal-btn flex items-center gap-2 text-xs uppercase"
          >
            <span>+ CONNECT TWO TRACKS</span>
          </button>

          {trackIdFilter && (
            <button
              onClick={() => navigate('/connections')}
              className="brutal-btn invert text-xs uppercase"
            >
              <span>SHOW ENTIRE NETWORK</span>
            </button>
          )}
        </div>
      </div>

      {/* View Mode Switcher Tabs (Knowledge Tree removed) */}
      <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2 border-b-2 border-[var(--ink)]">
        <button
          onClick={() => setViewMode('network')}
          className={`brutal-btn ${viewMode === 'network' ? 'acid' : 'invert'} text-xs font-bold uppercase`}
        >
          <span>CONNECTION WEB</span>
        </button>

        <button
          onClick={() => setViewMode('genealogy')}
          className={`brutal-btn ${viewMode === 'genealogy' ? 'accent' : 'invert'} text-xs font-bold uppercase`}
        >
          <span>SAMPLE LINEAGE</span>
        </button>
      </div>

      {/* Render Selected View */}
      {viewMode === 'genealogy' ? (
        <ScrollGenealogyMap />
      ) : (
        <>
          {/* Control Bar: Filter by Type, Search, Zoom Controls */}
          <div className="mt-6 flex flex-col space-y-3 bg-[#fffdf6] border-2 border-[#111111] p-3 shadow-md">
            {/* Node Type Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-xs font-mono font-bold uppercase mr-1 text-[var(--ink-soft)] shrink-0">Nodes:</span>
              {[
                { id: 'all', label: 'All Nodes' },
                { id: 'track', label: 'Tracks' },
                { id: 'producer', label: 'Producers' },
                { id: 'sample', label: 'Sample Lines' },
                { id: 'mentor', label: 'Mentors' },
                { id: 'cowriter', label: 'Co-Writers' }
              ].map((nt) => (
                <button
                  key={nt.id}
                  onClick={() => setSelectedNodeTypeFilter(nt.id)}
                  className={`px-2.5 py-1 text-xs font-mono uppercase font-bold border shrink-0 transition-colors ${
                    selectedNodeTypeFilter === nt.id
                      ? 'bg-[#ff1493] text-white border-black shadow-[1px_1px_0px_#000]'
                      : 'bg-white text-black border-neutral-300 hover:border-black'
                  }`}
                >
                  {nt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2 border-t border-neutral-200">
              {/* Connection Edge Filters */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                <span className="text-xs font-mono font-bold uppercase mr-1 text-[var(--ink-soft)] shrink-0">Edge:</span>
                {['all', 'album-sibling', 'mood-cousin', 'lyrical-twin', 'production-lineage', 'scene-overlap'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedTypeFilter(type)}
                    className={`px-2.5 py-1 text-xs font-mono uppercase font-bold border shrink-0 transition-colors ${
                      selectedTypeFilter === type
                        ? 'bg-[var(--ink)] text-[var(--acid)] border-[var(--ink)]'
                        : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {/* Search & Zoom Canvas Controls */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1 md:w-56">
                  <input
                    type="text"
                    placeholder="HIGHLIGHT NODE..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-1 text-xs font-mono border border-neutral-300 focus:outline-none focus:border-black bg-white uppercase"
                  />
                </div>

                <div className="flex items-center border border-black bg-white shrink-0">
                  <button
                    onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))}
                    className="px-2.5 py-1 hover:bg-neutral-100 border-r border-neutral-300 font-mono text-xs font-bold"
                    title="Zoom In"
                  >
                    +
                  </button>
                  <button
                    onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
                    className="px-2.5 py-1 hover:bg-neutral-100 border-r border-neutral-300 font-mono text-xs font-bold"
                    title="Zoom Out"
                  >
                    -
                  </button>
                  <button
                    onClick={() => {
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                    className="px-2 py-1 hover:bg-neutral-100 font-mono text-xs font-bold uppercase"
                    title="Reset View"
                  >
                    RESET
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Map Canvas Container */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="brutal-card-static mt-4 relative overflow-hidden bg-[#fffdf6] min-h-[620px] flex items-center justify-center select-none touch-none"
            data-testid="connection-graph"
          >
            <div className="absolute top-3 left-3 z-10 bg-black/80 text-[#e2f952] px-2.5 py-1 font-mono text-[10px] font-bold uppercase border border-black backdrop-blur-sm pointer-events-none">
              TIP: SINGLE-CLICK TO INSPECT · DOUBLE-CLICK TO OPEN PAGE
            </div>

            {loading ? (
              <div className="w-full h-[620px] p-8 flex flex-col justify-between space-y-4">
                <BrutalSkeleton.Block className="h-10 w-48" />
                <div className="grid grid-cols-3 gap-6 my-auto">
                  <BrutalSkeleton.Block className="h-28 rounded-full" />
                  <BrutalSkeleton.Block className="h-28 rounded-full" />
                  <BrutalSkeleton.Block className="h-28 rounded-full" />
                </div>
                <BrutalSkeleton.Block className="h-8 w-64 self-end" />
              </div>
            ) : graph.nodes.length === 0 ? (
              <div className="p-10 text-center space-y-4 max-w-md mx-auto my-auto bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)]">
                <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold">GRAPH NODES UNFILTERED</span>
                <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)]">No Network Nodes Match Selected Filters</h3>
                <p className="font-editorial text-base text-[var(--ink-soft)]">
                  Try clearing your node/edge filters or connect two tracks to expand the map.
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      setSelectedNodeTypeFilter('all');
                      setSelectedTypeFilter('all');
                      setSearchTerm('');
                    }}
                    className="brutal-btn acid text-xs font-bold"
                  >
                    <span>Reset All Filters</span>
                  </button>
                  <button
                    onClick={() => setIsAddEdgeModalOpen(true)}
                    className="brutal-btn accent text-xs font-bold"
                  >
                    <span>+ Connect Tracks</span>
                  </button>
                </div>
              </div>
            ) : (

              <svg className="w-full h-[620px] cursor-grab active:cursor-grabbing">
                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {/* SVG Edges */}
                  {graph.edges.map((edge) => {
                    const sourcePos = nodePositions[edge.source];
                    const targetPos = nodePositions[edge.target];
                    if (!sourcePos || !targetPos) return null;

                    const isHighlighted =
                      hoveredNode && (hoveredNode.id === edge.source || hoveredNode.id === edge.target);

                    return (
                      <g key={edge.id} onClick={() => setSelectedEdge(edge)} className="cursor-pointer group">
                        <line
                          x1={sourcePos.x}
                          y1={sourcePos.y}
                          x2={targetPos.x}
                          y2={targetPos.y}
                          stroke={isHighlighted ? '#FF1493' : '#111111'}
                          strokeWidth={isHighlighted ? 3.5 : 1.5 + (edge.weight || 0.5)}
                          strokeDasharray={edge.type === 'lyrical-twin' ? '4,4' : undefined}
                          className="transition-all opacity-80 group-hover:opacity-100"
                        />
                        {/* Edge Label */}
                        <text
                          x={(sourcePos.x + targetPos.x) / 2}
                          y={(sourcePos.y + targetPos.y) / 2 - 6}
                          fill="#111111"
                          fontSize="10"
                          fontFamily="IBM Plex Mono, monospace"
                          textAnchor="middle"
                          className="select-none pointer-events-none fill-[var(--ink)] font-semibold bg-white uppercase"
                        >
                          {edge.type}
                        </text>
                      </g>
                    );
                  })}

                  {/* SVG Nodes */}
                  {graph.nodes
                    .filter((node) => {
                      if (selectedNodeTypeFilter === 'all') return true;
                      if (selectedNodeTypeFilter === 'track') return node.type === 'track' || !node.type;
                      if (selectedNodeTypeFilter === 'producer') return node.type === 'producer' || node.label.toLowerCase().includes('prod');
                      if (selectedNodeTypeFilter === 'sample') return node.type === 'sample' || node.label.toLowerCase().includes('sample');
                      if (selectedNodeTypeFilter === 'mentor') return node.type === 'mentor';
                      if (selectedNodeTypeFilter === 'cowriter') return node.type === 'cowriter';
                      return true;
                    })
                    .map((node) => {
                      const pos = nodePositions[node.id];
                      if (!pos) return null;

                      const isHovered = hoveredNode?.id === node.id;
                      const isMatchedSearch =
                        searchTerm.length > 0 && node.label.toLowerCase().includes(searchTerm.toLowerCase());
                      const nodeBg = COLOR_MAP[node.album_id] || '#FF1493';

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${pos.x}, ${pos.y})`}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredNode(node)}
                          onMouseLeave={() => setHoveredNode(null)}
                          onClick={() => setHoveredNode(node)}
                          onDoubleClick={() => {
                            if (node.album_id) {
                              navigate(`/album/${node.album_id}`);
                            } else {
                              navigate(`/track/${node.id}`);
                            }
                          }}
                        >
                          {isMatchedSearch && (
                            <circle
                              r={22}
                              fill="none"
                              stroke="#FF1493"
                              strokeWidth="3"
                              className="animate-ping opacity-75"
                            />
                          )}
                          <circle
                            r={isHovered ? 14 : isMatchedSearch ? 12 : 9}
                            fill={nodeBg}
                            stroke="#111111"
                            strokeWidth="2.5"
                            className="transition-all shadow-md hover:scale-110"
                          />
                          <text
                            x="16"
                            y="5"
                            fill="#111111"
                            fontSize="13"
                            fontFamily="Cabinet Grotesk, sans-serif"
                            fontWeight="700"
                            className="select-none uppercase"
                          >
                            {node.label}
                          </text>
                        </g>
                      );
                    })}
                </g>
              </svg>
            )}

            {/* Hover Inspector Tooltip */}
            {hoveredNode && (
              <div className="absolute top-4 right-4 brutal-card-static p-4 bg-white max-w-xs z-10 space-y-2">
                <div className="meta-ink">{hoveredNode.album_id}</div>
                <div className="font-display font-bold text-xl uppercase text-[var(--ink)]">{hoveredNode.label}</div>
                <p className="meta text-[var(--ink-mute)]">
                  TYPE: {hoveredNode.type}
                </p>

                <div className="flex items-center gap-2 pt-2 border-t border-[var(--ink)]/20">
                  <button
                    onClick={() => handlePlayNodeTrack(hoveredNode)}
                    className="brutal-btn sm acid"
                  >
                    <span>► AUDIO PREVIEW</span>
                  </button>

                  <button
                    onClick={() => navigate(`/track/${hoveredNode.id}`)}
                    className="meta-ink hover:underline text-[var(--hyperpop)]"
                  >
                    EXPLORE LORE →
                  </button>
                </div>
              </div>
            )}

            {/* Edge Detail Modal / Overlay */}
            {selectedEdge && (
              <div className="absolute bottom-4 left-4 right-4 md:right-auto brutal-card-static p-4 bg-white max-w-md z-10 space-y-3">
                <div className="flex justify-between items-start">
                  <span className="tag-chip font-bold bg-[var(--ink)] text-[var(--acid)]">{selectedEdge.type}</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Delete Connection Edge?',
                          message: 'Are you sure you want to remove this connection graph edge?',
                          confirmText: 'Delete Edge',
                          isDangerous: true
                        });
                        if (!ok) return;

                        try {
                          await api.deleteEdge(selectedEdge.id);
                          setSelectedEdge(null);
                          showSuccess('Connection deleted.');
                          loadGraph();
                        } catch (err: any) {
                          console.error(err);
                          showError(err.message || 'Failed to delete connection.');
                        }
                      }}
                      className="brutal-btn sm danger !py-0.5 !px-2"
                    >
                      <span>DELETE EDGE</span>
                    </button>
                    <button
                      onClick={() => setSelectedEdge(null)}
                      className="meta-ink hover:underline"
                    >
                      CLOSE
                    </button>
                  </div>
                </div>
                <p className="font-editorial italic text-lg leading-snug text-[var(--ink)]">
                  {selectedEdge.description}
                </p>
              </div>
            )}
          </div>

          {/* Propose Connection Modal */}
          {isAddEdgeModalOpen && (
            <div className="editorial-modal-backdrop">
              <div className="editorial-modal max-w-lg w-full space-y-4">
                <button
                  onClick={() => setIsAddEdgeModalOpen(false)}
                  className="brutal-btn icon-only sm absolute top-4 right-4"
                >
                  ✕
                </button>

                <div className="meta text-[var(--hyperpop)] font-bold">
                  NETWORK GRAPH CURATOR
                </div>
                <h2 className="font-display font-black text-2xl text-[var(--ink)] uppercase">
                  CONNECT TWO TRACKS
                </h2>
                <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                  Add a new relationship edge to Unmapped’s connection map.
                </p>

                <form onSubmit={handleAddEdgeSubmit} className="mt-5 space-y-4 font-mono text-xs">
                  <div>
                    <label className="block font-bold mb-1 uppercase">Source Track / Node</label>
                    <select
                      value={sourceNodeId}
                      onChange={(e) => setSourceNodeId(e.target.value)}
                      required
                      className="w-full p-2 border border-black bg-white focus:outline-none"
                    >
                      <option value="">Select source track...</option>
                      {graph.nodes.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label} ({n.album_id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold mb-1 uppercase">Target Track / Node</label>
                    <select
                      value={targetNodeId}
                      onChange={(e) => setTargetNodeId(e.target.value)}
                      required
                      className="w-full p-2 border border-black bg-white focus:outline-none"
                    >
                      <option value="">Select target track...</option>
                      {graph.nodes.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label} ({n.album_id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold mb-1 uppercase">Relationship Edge Type</label>
                    <select
                      value={edgeType}
                      onChange={(e) => setEdgeType(e.target.value)}
                      className="w-full p-2 border border-black bg-white focus:outline-none"
                    >
                      <option value="album-sibling">album-sibling (same record)</option>
                      <option value="mood-cousin">mood-cousin (shared emotional texture)</option>
                      <option value="lyrical-twin">lyrical-twin (rhyming or thematic twin)</option>
                      <option value="production-lineage">production-lineage (sample or synth chop DNA)</option>
                      <option value="scene-overlap">scene-overlap (shared cultural era/room)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold mb-1 uppercase">Justification / Connection Note</label>
                    <textarea
                      value={edgeDesc}
                      onChange={(e) => setEdgeDesc(e.target.value)}
                      placeholder="Explain why these two tracks are connected..."
                      rows={3}
                      required
                      className="w-full p-2 border border-black bg-white focus:outline-none font-editorial text-body-lg"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddEdgeModalOpen(false)}
                      className="px-4 py-2 border border-black hover:bg-neutral-200 uppercase font-bold"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      disabled={submittingEdge}
                      className="brutal-btn uppercase font-bold"
                    >
                      {submittingEdge ? <span>PUBLISHING...</span> : <span>PUBLISH EDGE</span>}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="meta-ink mr-2">EDGE TYPES →</div>
            {[
              ['album-sibling', 'track lives in same record'],
              ['mood-cousin', 'shares an emotional texture'],
              ['lyrical-twin', 'rhymes the same idea'],
              ['production-lineage', 'shares producer DNA'],
              ['scene-overlap', 'same room, different night']
            ].map(([type, desc]) => (
              <span key={type} className="tag-chip uppercase">
                <strong>{type}</strong> · {desc}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ConnectionMap;
