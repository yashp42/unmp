import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import * as d3 from 'd3';
import { api } from '../lib/api';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { ConnectionNode, ConnectionEdge } from '../types';
import { usePlayer } from '../lib/player';
import ScrollGenealogyMap from '../components/ScrollGenealogyMap';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';
import {
  calculateWeightedEuclideanDistance,
  distanceToSimilarityScore,
  TrackAcousticFeatures,
  DEFAULT_WEIGHTS
} from '../lib/similarityEngine';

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

// Node Type Color Coding for Brutalist Map
const NODE_TYPE_COLORS: Record<string, { fill: string; border: string; text: string }> = {
  producer: { fill: '#CCFF00', border: '#111111', text: '#111111' }, // Acid
  artist: { fill: '#FF1493', border: '#111111', text: '#FFFFFF' },   // Hyperpop
  release: { fill: '#0055FF', border: '#111111', text: '#FFFFFF' },  // Chrome
  track: { fill: '#111111', border: '#111111', text: '#CCFF00' },    // Ink / Acid
  sample: { fill: '#F4F0EA', border: '#111111', text: '#111111' },   // Parchment
  vibe: { fill: '#E84C8A', border: '#111111', text: '#FFFFFF' },     // Warm
};

const DEFAULT_CONSTELLATION_POSITIONS: Record<string, { x: number; y: number }> = {
  madlib: { x: 380, y: 320 },
  'mf-doom': { x: 560, y: 220 },
  madvillain: { x: 500, y: 340 },
  'madvillainy-2004': { x: 680, y: 320 },
  ivy: { x: 260, y: 440 },
  alright: { x: 240, y: 200 },
  'sample-lines': { x: 620, y: 450 },
  'production-lineage': { x: 440, y: 500 },
  'scene-overlap': { x: 680, y: 180 },
  tracks: { x: 380, y: 580 },
  crators: { x: 160, y: 320 },
  'spoke-1': { x: 320, y: 160 },
  'spoke-2': { x: 480, y: 120 },
  'spoke-3': { x: 160, y: 480 },
  'spoke-4': { x: 740, y: 420 },
  nights: { x: 120, y: 220 },
  u: { x: 320, y: 260 },
  'weird-fishes': { x: 80, y: 140 },
  accordion: { x: 460, y: 280 },
  archangel: { x: 580, y: 520 }
};

function getBezierPath(p1: { x: number; y: number }, p2: { x: number; y: number }, curvatureOffset = 0) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return { path: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`, midX: p1.x, midY: p1.y, cx: p1.x, cy: p1.y };

  // Perpendicular vector for curvature
  const nx = -dy / dist;
  const ny = dx / dist;

  // Curvature height scaled by distance
  const curveMagnitude = Math.min(50, Math.max(18, dist * 0.18)) + curvatureOffset;
  const cx = (p1.x + p2.x) / 2 + nx * curveMagnitude;
  const cy = (p1.y + p2.y) / 2 + ny * curveMagnitude;

  return {
    path: `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`,
    midX: (p1.x + 2 * cx + p2.x) / 4,
    midY: (p1.y + 2 * cy + p2.y) / 4,
    cx,
    cy
  };
}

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
  const [selectedNode, setSelectedNode] = useState<ConnectionNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<ConnectionEdge | null>(null);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedNodeTypeFilter, setSelectedNodeTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Canvas zoom & pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingCanvas, setIsDraggingCanvas] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchDistRef = useRef<number | null>(null);

  // Main View Navigation State
  const [activeTab, setActiveTab] = useState<'constellation' | 'similarity_radar'>('constellation');

  // Track Similarity Radar & Distance Matrix States
  const [similarityQuery, setSimilarityQuery] = useState<string>('Timeless by The Weeknd');
  const [similarityData, setSimilarityData] = useState<any>(null);
  const [loadingSimilarity, setLoadingSimilarity] = useState<boolean>(false);
  const [selectedRadarTrack, setSelectedRadarTrack] = useState<any>(null);

  // Multi-Vector Vibe & Likeness Weight Factors
  const [wVibe, setWVibe] = useState<number>(1.0);
  const [wEnergy, setWEnergy] = useState<number>(1.0);
  const [wProducer, setWProducer] = useState<number>(1.0);
  const [wVocal, setWVocal] = useState<number>(1.0);
  const [wEra, setWEra] = useState<number>(1.0);
  const [isTuningOpen, setIsTuningOpen] = useState<boolean>(false);

  // Node Dragging State
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [nodeDragOffset, setNodeDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // AI Expansion & Ego View States
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [isAiExpanding, setIsAiExpanding] = useState<boolean>(false);
  const [isEgoView, setIsEgoView] = useState<boolean>(false);

  // Add Node Modal State
  const [isAddNodeModalOpen, setIsAddNodeModalOpen] = useState<boolean>(false);
  const [newNodeLabel, setNewNodeLabel] = useState<string>('');
  const [newNodeType, setNewNodeType] = useState<string>('artist');
  const [submittingNode, setSubmittingNode] = useState<boolean>(false);

  // Add Edge Modal state
  const [isAddEdgeModalOpen, setIsAddEdgeModalOpen] = useState<boolean>(false);
  const [sourceNodeId, setSourceNodeId] = useState<string>('');
  const [targetNodeId, setTargetNodeId] = useState<string>('');
  const [edgeType, setEdgeType] = useState<string>('production-lineage');
  const [edgeDesc, setEdgeDesc] = useState<string>('');
  const [submittingEdge, setSubmittingEdge] = useState<boolean>(false);
  const [activeCuratedSearch, setActiveCuratedSearch] = useState<string | null>(null);
  const [showKeyGuide, setShowKeyGuide] = useState<boolean>(false);

  const handleSearchToMap = async (queryStr: string, autoSwitchTab: boolean = false) => {
    if (!queryStr.trim()) return;
    const cleanQuery = queryStr.trim();
    setLoadingSimilarity(true);
    setIsAiExpanding(true);
    setSelectedRadarTrack(null);
    setSimilarityQuery(cleanQuery);
    setAiPrompt(cleanQuery);

    try {
      // 1. Fetch similarity radar data
      const simRes = await api.getTrackSimilarityRadar(cleanQuery);
      setSimilarityData(simRes);
      if (simRes.similarTracks && simRes.similarTracks.length > 0) {
        setSelectedRadarTrack(simRes.similarTracks[0]);
      }

      // 2. Synthesize network connections & nodes
      const graphRes = await api.aiExpandConnections(cleanQuery, selectedNode?.id);
      if (graphRes.nodes && graphRes.edges) {
        setGraph({ nodes: graphRes.nodes, edges: graphRes.edges });
        setActiveCuratedSearch(cleanQuery);

        applyD3ForceLayout(graphRes.nodes, graphRes.edges);
        showSuccess(`Generated visual network map for "${cleanQuery}" (${graphRes.nodes.length} nodes)!`);

        if (autoSwitchTab) {
          setActiveTab('constellation');
        }
      }
    } catch (err: any) {
      console.error(err);
      showError(err?.message || 'Failed to generate network map');
    } finally {
      setLoadingSimilarity(false);
      setIsAiExpanding(false);
    }
  };

  const handleFetchSimilarity = (queryStr: string) => {
    handleSearchToMap(queryStr, false);
  };

  useEffect(() => {
    if (activeTab === 'similarity_radar' && !similarityData) {
      handleSearchToMap(similarityQuery, false);
    }
  }, [activeTab]);

  const handleAiExpand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) {
      showToast('Enter an artist, track, or record to generate network.', 'warning');
      return;
    }
    handleSearchToMap(aiPrompt.trim(), false);
  };

  const handleAddNodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeLabel.trim()) return;
    setSubmittingNode(true);
    try {
      const newNode = await api.createNode({
        label: newNodeLabel.trim(),
        type: newNodeType
      });
      showSuccess(`Added custom node "${newNode.label}".`);
      setIsAddNodeModalOpen(false);
      setNewNodeLabel('');
      loadGraph();
    } catch (err: any) {
      console.error(err);
      showError(err?.message || 'Failed to create node');
    } finally {
      setSubmittingNode(false);
    }
  };

  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<any>(null);
  const [isSimulatingD3, setIsSimulatingD3] = useState<boolean>(false);
  const [layoutMode, setLayoutMode] = useState<'force' | 'radial' | 'community'>('force');

  const applyD3ForceLayout = (
    nodesToLayout: ConnectionNode[] = graph.nodes,
    edgesToLayout: ConnectionEdge[] = displayEdges,
    mode: 'force' | 'radial' | 'community' = layoutMode
  ) => {
    if (!nodesToLayout || nodesToLayout.length === 0) return;

    setIsSimulatingD3(true);
    setLayoutMode(mode);
    const width = 840;
    const height = 660;
    const centerX = width / 2;
    const centerY = height / 2;

    if (mode === 'radial') {
      const radius = 170;
      const angleStep = (2 * Math.PI) / nodesToLayout.length;
      const posMap: Record<string, { x: number; y: number }> = {};
      nodesToLayout.forEach((node, i) => {
        posMap[node.id] = {
          x: Math.round(centerX + radius * Math.cos(i * angleStep)),
          y: Math.round(centerY + radius * Math.sin(i * angleStep))
        };
      });
      setNodePositions(posMap);
      setIsSimulatingD3(false);
      setTimeout(() => handleFitToView(), 50);
      return;
    }

    // Community clusters grouping center coordinates based on song/artist metadata categories
    const getClusterKey = (n: ConnectionNode) => {
      if (n.community_cluster && n.community_cluster !== 'default') return n.community_cluster;
      if (n.metadata?.genre) return `genre-${n.metadata.genre}`;
      if (n.metadata?.mood) return `mood-${n.metadata.mood}`;
      if (n.type) return `type-${n.type}`;
      return 'general';
    };

    const clusters = Array.from(new Set(nodesToLayout.map(getClusterKey)));
    const clusterCenters: Record<string, { x: number; y: number }> = {};
    const clusterRadius = Math.min(220, 70 + clusters.length * 25);
    clusters.forEach((cls, i) => {
      const angle = (2 * Math.PI * i) / Math.max(1, clusters.length);
      clusterCenters[cls] = {
        x: centerX + clusterRadius * Math.cos(angle),
        y: centerY + clusterRadius * Math.sin(angle)
      };
    });

    const d3Nodes = nodesToLayout.map((node) => {
      const existingPos = nodePositions[node.id] || DEFAULT_CONSTELLATION_POSITIONS[node.id];
      const cls = getClusterKey(node);
      const targetCenter = clusterCenters[cls] || { x: centerX, y: centerY };

      return {
        id: node.id,
        label: node.label,
        type: node.type,
        community_cluster: cls,
        x: existingPos ? existingPos.x : targetCenter.x + (Math.random() - 0.5) * 60,
        y: existingPos ? existingPos.y : targetCenter.y + (Math.random() - 0.5) * 60
      };
    });

    const nodeIds = new Set(d3Nodes.map((n) => n.id));
    const d3Links = edgesToLayout
      .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target))
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        weight: typeof e.weight === 'number' ? e.weight : 0.85,
        type: e.type
      }));

    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const simulation = d3
      .forceSimulation(d3Nodes as any)
      .force(
        'link',
        d3
          .forceLink(d3Links as any)
          .id((d: any) => d.id)
          .distance((link: any) => {
            const w = typeof link.weight === 'number' ? link.weight : 0.85;
            return Math.max(30, Math.min(70, (1 - w) * 40 + 30));
          })
          .strength(0.8)
      )
      .force('charge', d3.forceManyBody().strength(-140))
      .force('center', d3.forceCenter(centerX, centerY).strength(0.8))
      .force('collide', d3.forceCollide().radius(42).iterations(3))
      .force(
        'clusterX',
        d3.forceX((d: any) => clusterCenters[d.community_cluster]?.x || centerX).strength(0.45)
      )
      .force(
        'clusterY',
        d3.forceY((d: any) => clusterCenters[d.community_cluster]?.y || centerY).strength(0.45)
      )
      .velocityDecay(0.4);

    simulationRef.current = simulation;

    simulation.on('tick', () => {
      const posMap: Record<string, { x: number; y: number }> = {};
      d3Nodes.forEach((n: any) => {
        if (n.id && typeof n.x === 'number' && typeof n.y === 'number') {
          posMap[n.id] = {
            x: Math.round(n.x),
            y: Math.round(n.y)
          };
        }
      });
      setNodePositions((prev) => ({ ...prev, ...posMap }));
    });

    simulation.on('end', () => {
      setIsSimulatingD3(false);
      setTimeout(() => handleFitToView(), 50);
    });
  };

  // Wheel Zoom Listener on SVG Canvas Container with Smooth Cursor Focus
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
      setZoom((prevZoom) => {
        const newZoom = Math.min(3.5, Math.max(0.35, Number((prevZoom * zoomFactor).toFixed(2))));
        if (newZoom === prevZoom) return prevZoom;

        setPan((prevPan) => {
          const scaleChange = newZoom / prevZoom;
          const newPanX = mouseX - (mouseX - prevPan.x) * scaleChange;
          const newPanY = mouseY - (mouseY - prevPan.y) * scaleChange;
          return { x: Math.round(newPanX), y: Math.round(newPanY) };
        });

        return newZoom;
      });
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Keyboard Shortcuts Listener for Canvas Navigation & Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }

      if (e.key === 'Escape') {
        setSelectedNode(null);
        setSelectedEdge(null);
        setHoveredNode(null);
        setShowKeyGuide(false);
      } else if (e.key === 'f' || e.key === 'F') {
        handleFitToView();
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(3.5, Number((z + 0.25).toFixed(2))));
      } else if (e.key === '-' || e.key === '_') {
        setZoom((z) => Math.max(0.35, Number((z - 0.25).toFixed(2))));
      } else if (e.key === 'r' || e.key === 'R') {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setSelectedNode(null);
        setSelectedEdge(null);
      } else if (e.key === '?') {
        setShowKeyGuide((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Double Click Focus on Node
  const handleNodeDoubleClick = (e: React.MouseEvent, node: ConnectionNode) => {
    e.stopPropagation();
    const pos = nodePositions[node.id];
    if (!pos || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 840;
    const height = containerRef.current.clientHeight || 660;

    const newZoom = 1.6;
    const newPanX = width / 2 - pos.x * newZoom;
    const newPanY = height / 2 - pos.y * newZoom;

    setZoom(newZoom);
    setPan({ x: Math.round(newPanX), y: Math.round(newPanY) });
    setSelectedNode(node);
  };

  // Fit Entire Graph to View
  const handleFitToView = () => {
    const activePositions = Object.values(nodePositions);
    if (!activePositions.length || !containerRef.current) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    activePositions.forEach((pos) => {
      if (pos.x < minX) minX = pos.x;
      if (pos.x > maxX) maxX = pos.x;
      if (pos.y < minY) minY = pos.y;
      if (pos.y > maxY) maxY = pos.y;
    });

    const graphWidth = Math.max(200, maxX - minX);
    const graphHeight = Math.max(200, maxY - minY);
    const graphCenterX = (minX + maxX) / 2;
    const graphCenterY = (minY + maxY) / 2;

    const containerWidth = containerRef.current.clientWidth || 840;
    const containerHeight = containerRef.current.clientHeight || 660;

    const padding = 120;
    const scaleX = (containerWidth - padding) / graphWidth;
    const scaleY = (containerHeight - padding) / graphHeight;
    const fitScale = Math.min(2.0, Math.max(0.4, Math.min(scaleX, scaleY)));

    const newPanX = containerWidth / 2 - graphCenterX * fitScale;
    const newPanY = containerHeight / 2 - graphCenterY * fitScale;

    setZoom(Number(fitScale.toFixed(2)));
    setPan({ x: Math.round(newPanX), y: Math.round(newPanY) });
  };

  const loadGraph = () => {
    setLoading(true);
    setActiveCuratedSearch(null);
    api
      .getGraph(trackIdFilter || undefined, selectedTypeFilter !== 'all' ? selectedTypeFilter : undefined)
      .then((data) => {
        setGraph(data);

        const posMap: Record<string, { x: number; y: number }> = {};
        data.nodes.forEach((node: ConnectionNode) => {
          if (DEFAULT_CONSTELLATION_POSITIONS[node.id]) {
            posMap[node.id] = { ...DEFAULT_CONSTELLATION_POSITIONS[node.id] };
          }
        });
        setNodePositions(posMap);
        applyD3ForceLayout(data.nodes, data.edges);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGraph();
  }, [trackIdFilter, selectedTypeFilter]);

  // Handle Canvas Drag & Node Drag
  const handleMouseDownCanvas = (e: React.MouseEvent) => {
    if (draggedNodeId) return; // Node drag active
    if (e.target instanceof SVGElement && (e.target.tagName === 'svg' || e.target.tagName === 'rect')) {
      setIsDraggingCanvas(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMoveCanvas = (e: React.MouseEvent) => {
    if (draggedNodeId) {
      // Calculate mouse position scaled by zoom
      const svgRect = containerRef.current?.getBoundingClientRect();
      if (!svgRect) return;

      const clientX = e.clientX - svgRect.left;
      const clientY = e.clientY - svgRect.top;

      const scaledX = (clientX - pan.x) / zoom;
      const scaledY = (clientY - pan.y) / zoom;

      setNodePositions((prev) => ({
        ...prev,
        [draggedNodeId]: {
          x: Math.round(scaledX - nodeDragOffset.x),
          y: Math.round(scaledY - nodeDragOffset.y)
        }
      }));
      return;
    }

    if (isDraggingCanvas) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  const handleMouseUpCanvas = () => {
    setIsDraggingCanvas(false);
    setDraggedNodeId(null);
  };

  const handleTouchStartCanvas = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && !draggedNodeId) {
      setIsDraggingCanvas(true);
      setDragStart({ x: e.touches[0].clientX - pan.x, y: e.touches[0].clientY - pan.y });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchDistRef.current = dist;
    }
  };

  const handleTouchMoveCanvas = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDraggingCanvas) {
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

  const handleTouchEndCanvas = () => {
    setIsDraggingCanvas(false);
    setDraggedNodeId(null);
    touchDistRef.current = null;
  };

  const handleNodeMouseDown = (e: React.MouseEvent, node: ConnectionNode) => {
    e.stopPropagation();
    const pos = nodePositions[node.id];
    if (!pos || !containerRef.current) return;

    const svgRect = containerRef.current.getBoundingClientRect();
    const clientX = e.clientX - svgRect.left;
    const clientY = e.clientY - svgRect.top;

    const scaledX = (clientX - pan.x) / zoom;
    const scaledY = (clientY - pan.y) / zoom;

    setDraggedNodeId(node.id);
    setNodeDragOffset({
      x: scaledX - pos.x,
      y: scaledY - pos.y
    });

    setSelectedNode(node);
    setSelectedEdge(null);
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
      showSuccess('Connection edge published.');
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

  // Active focused node or hovered node
  const activeInspectorNode = selectedNode || hoveredNode;

  // Focal / Ego Subgraph Filtering
  let displayNodes = graph.nodes;
  let displayEdges = graph.edges;

  if (isEgoView && activeInspectorNode) {
    const focalId = activeInspectorNode.id;
    const egoConnectedIds = new Set<string>([focalId]);

    graph.edges.forEach((e) => {
      if (e.source === focalId) egoConnectedIds.add(e.target);
      if (e.target === focalId) egoConnectedIds.add(e.source);
    });

    displayNodes = graph.nodes.filter((n) => egoConnectedIds.has(n.id));
    displayEdges = graph.edges.filter((e) => e.source === focalId || e.target === focalId);
  }

  // Find connected node IDs for neighbor highlighting
  const connectedNodeIds = new Set<string>();
  if (activeInspectorNode) {
    connectedNodeIds.add(activeInspectorNode.id);
    graph.edges.forEach((edge) => {
      if (edge.source === activeInspectorNode.id) connectedNodeIds.add(edge.target);
      if (edge.target === activeInspectorNode.id) connectedNodeIds.add(edge.source);
    });
  }

  // Calculate Cluster Header Centers for SVG background rendering
  const clusterHeaderPositions = React.useMemo(() => {
    if (displayNodes.length === 0) return [];
    const clustersMap: Record<string, { sumX: number; sumY: number; count: number; label: string }> = {};

    displayNodes.forEach((node) => {
      const pos = nodePositions[node.id];
      if (!pos) return;
      const key = node.community_cluster || node.type || 'general';
      let cleanLabel = key.replace(/^(genre-|type-|mood-)/, '').toUpperCase();
      if (cleanLabel === 'PRODUCER') cleanLabel = 'PRODUCER DNA';
      if (cleanLabel === 'ARTIST') cleanLabel = 'ARTIST NEIGHBORHOOD';
      if (cleanLabel === 'RELEASE') cleanLabel = 'ALBUM UNIVERSE';
      if (cleanLabel === 'SAMPLE') cleanLabel = 'SAMPLE LINEAGE';
      if (cleanLabel === 'TRACK') cleanLabel = 'TRACK CONSTELLATION';

      if (!clustersMap[key]) {
        clustersMap[key] = { sumX: 0, sumY: 0, count: 0, label: cleanLabel };
      }
      clustersMap[key].sumX += pos.x;
      clustersMap[key].sumY += pos.y;
      clustersMap[key].count += 1;
    });

    return Object.entries(clustersMap).map(([key, data]) => ({
      key,
      label: data.label,
      count: data.count,
      x: Math.round(data.sumX / data.count),
      y: Math.round(data.sumY / data.count) - 38
    }));
  }, [displayNodes, nodePositions]);

  return (
    <div id="connections-page-container" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-8 pb-32 space-y-8">
      {/* Top Header & Context Bar */}
      <div id="connections-header" className="flex items-end justify-between flex-wrap gap-4 border-b-2 border-[var(--ink)] pb-6">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-mute)] mb-2 uppercase">
            <span>MUSICOLOGY ARCHIVAL SUITE</span>
            <span>/</span>
            <span className="text-[var(--hyperpop)] font-bold">
              {activeTab === 'similarity_radar' ? 'SONG SIMILARITY RADAR' : 'CONSTELLATION MAP'}
            </span>
          </div>
          <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl tracking-tighter uppercase text-[var(--ink)]">
            {activeTab === 'similarity_radar' ? 'SIMILARITY RADAR.' : 'CONSTELLATION MAP.'}
          </h1>
          <p className="font-editorial italic text-lg sm:text-2xl max-w-2xl text-[var(--ink-soft)] mt-1">
            {activeTab === 'similarity_radar'
              ? 'Discover musical soundalikes, harmonic matches, and sonic cousins for any song in the archive.'
              : 'Explore verified sample genealogy, producer networks, and scene connections across music history.'}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {activeTab === 'constellation' && (
            <>
              <button
                onClick={() => setIsAddNodeModalOpen(true)}
                className="brutal-btn invert text-xs font-mono font-bold uppercase"
              >
                <span>+ ADD NODE</span>
              </button>

              <button
                onClick={() => setIsAddEdgeModalOpen(true)}
                className="brutal-btn acid text-xs font-mono font-bold uppercase"
              >
                <span>+ CONNECT TWO TRACKS</span>
              </button>
            </>
          )}

          {trackIdFilter && (
            <button
              onClick={() => navigate('/connections')}
              className="brutal-btn invert text-xs font-mono font-bold uppercase"
            >
              <span>SHOW ENTIRE MAP</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Mode Switcher Bar */}
      <div id="connections-mode-switcher" className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b-2 border-[var(--ink)] pb-6">
        <button
          onClick={() => setActiveTab('similarity_radar')}
          className={`p-4 border-2 border-[var(--ink)] transition-all flex items-center justify-between text-left ${
            activeTab === 'similarity_radar'
              ? 'bg-[var(--acid)] text-black shadow-[4px_4px_0_0_var(--ink)]'
              : 'bg-white text-[var(--ink)] hover:bg-[var(--parchment-deep)] shadow-[2px_2px_0_0_var(--ink)]'
          }`}
        >
          <div>
            <div className="font-mono text-[10px] uppercase font-bold tracking-wider opacity-80">
              EXPLORE SOUNDALIKES & VIBES
            </div>
            <div className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight">
              SONG SIMILARITY RADAR
            </div>
          </div>
          <span className={`px-2.5 py-1 text-xs font-mono font-bold uppercase border border-[var(--ink)] ${
            activeTab === 'similarity_radar' ? 'bg-black text-[var(--acid)]' : 'bg-[var(--parchment)] text-[var(--ink)]'
          }`}>
            SONG RADAR
          </span>
        </button>

        <button
          onClick={() => setActiveTab('constellation')}
          className={`p-4 border-2 border-[var(--ink)] transition-all flex items-center justify-between text-left ${
            activeTab === 'constellation'
              ? 'bg-[var(--hyperpop)] text-white shadow-[4px_4px_0_0_var(--ink)]'
              : 'bg-white text-[var(--ink)] hover:bg-[var(--parchment-deep)] shadow-[2px_2px_0_0_var(--ink)]'
          }`}
        >
          <div>
            <div className="font-mono text-[10px] uppercase font-bold tracking-wider opacity-80">
              ARCHIVAL SAMPLES & GENEALOGY
            </div>
            <div className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight">
              CONSTELLATION MAP
            </div>
          </div>
          <span className={`px-2.5 py-1 text-xs font-mono font-bold uppercase border border-[var(--ink)] ${
            activeTab === 'constellation' ? 'bg-black text-[var(--acid)]' : 'bg-[var(--parchment)] text-[var(--ink)]'
          }`}>
            NETWORK MAP
          </span>
        </button>
      </div>

      {activeTab === 'similarity_radar' ? (
        /* TRACK SIMILARITY RADAR VIEW */
        <div id="track-similarity-radar-view" className="space-y-6">
          {/* Search Box & Popular Presets */}
          <div className="p-6 bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[var(--ink)] pb-3">
              <div>
                <span className="tag-chip bg-[var(--ink)] text-[var(--acid)] font-bold text-[10px] uppercase mr-2">
                  VIBE & LIKENESS MATCH ENGINE
                </span>
                <span className="font-mono text-xs font-bold text-[var(--ink)] uppercase">
                  SEARCH ANY SONG TO MATCH VIBES, MOOD & PRODUCER DNA
                </span>
              </div>
              <span className="meta-ink text-[11px]">
                ATMOSPHERE, PRODUCER SIGNATURE, VOCAL FLOW & CULTURAL ERA
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearchToMap(similarityQuery, false);
              }}
              className="flex items-center gap-3 flex-wrap sm:flex-nowrap"
            >
              <input
                type="text"
                value={similarityQuery}
                onChange={(e) => setSimilarityQuery(e.target.value)}
                placeholder="Enter song title or artist (e.g. 'Timeless by The Weeknd', 'Nights', 'FE!N', 'Accordion')..."
                className="w-full p-3.5 border-2 border-[var(--ink)] bg-[var(--parchment)] font-mono text-xs focus:outline-none focus:bg-white focus:ring-2 focus:ring-[var(--hyperpop)]"
                disabled={loadingSimilarity}
              />
              <button
                type="submit"
                disabled={loadingSimilarity}
                className="brutal-btn hyperpop shrink-0 text-xs font-mono font-bold uppercase py-3.5 px-5"
              >
                {loadingSimilarity ? <span>SEARCHING VIBES...</span> : <span>MATCH VIBE RADAR →</span>}
              </button>
              <button
                type="button"
                onClick={() => handleSearchToMap(similarityQuery, true)}
                disabled={loadingSimilarity}
                className="brutal-btn acid shrink-0 text-xs font-mono font-bold uppercase py-3.5 px-5"
                title="Generate visual network map on canvas"
              >
                <span>GENERATE NETWORK MAP →</span>
              </button>
            </form>

            {/* Quick Presets */}
            <div className="flex items-center gap-2 flex-wrap pt-1 font-mono text-xs">
              <span className="meta-ink font-bold text-[11px] uppercase">POPULAR SEARCH-TO-MAP VIBES:</span>
              {[
                'Timeless by The Weeknd',
                'Nights by Frank Ocean',
                'FE!N by Travis Scott',
                'Accordion by MF DOOM',
                'Alright by Kendrick Lamar'
              ].map((preset) => (
                <button
                  key={preset}
                  onClick={() => handleSearchToMap(preset, false)}
                  className="px-2.5 py-1 bg-[var(--parchment-deep)] border border-[var(--ink)] hover:bg-[var(--acid)] hover:text-black font-bold text-[11px] uppercase transition-colors"
                >
                  {preset.split(' by ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Sonic Profile Tuning Drawer */}
          <div className="bg-[var(--parchment-deep)] border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] overflow-hidden font-mono text-xs">
            <button
              onClick={() => setIsTuningOpen(!isTuningOpen)}
              className="w-full p-3.5 flex items-center justify-between font-bold text-[var(--ink)] uppercase hover:bg-[var(--parchment)] transition-colors text-left"
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[var(--hyperpop)] rounded-full inline-block"></span>
                <span>FINE-TUNE VIBE MATCH WEIGHTS (ATMOSPHERE, ENERGY, PRODUCER DNA, VOCAL FLOW, ERA)</span>
              </div>
              <span className="text-[11px] text-[var(--hyperpop)] underline">
                {isTuningOpen ? 'HIDE FILTERS ▲' : 'ADJUST VIBE FILTERS ▼'}
              </span>
            </button>

            {isTuningOpen && (
              <div className="p-4 border-t border-[var(--ink)] space-y-4 bg-white">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <span className="meta-ink font-bold">SLIDE TO WEIGHT SPECIFIC VIBE CHARACTERISTICS:</span>
                  <button
                    onClick={() => {
                      setWVibe(1.0);
                      setWEnergy(1.0);
                      setWProducer(1.0);
                      setWVocal(1.0);
                      setWEra(1.0);
                    }}
                    className="text-[10px] underline font-bold text-[var(--hyperpop)] uppercase"
                  >
                    RESET WEIGHTS
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <div>
                    <div className="flex justify-between font-bold mb-1 text-[11px]">
                      <span>VIBE & ATMOSPHERE</span>
                      <span className="text-[var(--hyperpop)]">{wVibe.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={wVibe}
                      onChange={(e) => setWVibe(parseFloat(e.target.value))}
                      className="w-full accent-[var(--hyperpop)]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-bold mb-1 text-[11px]">
                      <span>ENERGY & MOOD</span>
                      <span className="text-[var(--hyperpop)]">{wEnergy.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={wEnergy}
                      onChange={(e) => setWEnergy(parseFloat(e.target.value))}
                      className="w-full accent-[var(--hyperpop)]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-bold mb-1 text-[11px]">
                      <span>PRODUCER & SAMPLE DNA</span>
                      <span className="text-[var(--hyperpop)]">{wProducer.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={wProducer}
                      onChange={(e) => setWProducer(parseFloat(e.target.value))}
                      className="w-full accent-[var(--hyperpop)]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-bold mb-1 text-[11px]">
                      <span>VOCAL & LYRIC FLOW</span>
                      <span className="text-[var(--hyperpop)]">{wVocal.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={wVocal}
                      onChange={(e) => setWVocal(parseFloat(e.target.value))}
                      className="w-full accent-[var(--hyperpop)]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-bold mb-1 text-[11px]">
                      <span>CULTURAL & ERA OVERLAP</span>
                      <span className="text-[var(--hyperpop)]">{wEra.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={wEra}
                      onChange={(e) => setWEra(parseFloat(e.target.value))}
                      className="w-full accent-[var(--hyperpop)]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Radar Visualization + Side Dossier Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Concentric Target Canvas */}
            <div className="lg:col-span-8 bg-white border-2 border-[var(--ink)] shadow-[5px_5px_0_0_var(--ink)] p-4 relative min-h-[560px] flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between font-mono text-xs border-b border-[var(--ink)] pb-2 mb-2">
                <span className="font-bold uppercase text-[var(--ink)]">
                  VIBE SIMILARITY RADAR
                </span>
                {similarityData?.targetTrack && (
                  <span className="tag-chip bg-[var(--acid)] text-black font-bold uppercase">
                    TARGET: {similarityData.targetTrack.title} — {similarityData.targetTrack.artist}
                  </span>
                )}
              </div>

              {loadingSimilarity ? (
                <div className="py-28 text-center space-y-3 font-mono">
                  <div className="inline-block w-8 h-8 border-4 border-[var(--hyperpop)] border-t-transparent animate-spin"></div>
                  <p className="font-bold text-xs uppercase">CALCULATING VIBE COMPATIBILITY & MOOD VECTORS...</p>
                </div>
              ) : similarityData ? (
                <div className="relative w-full h-[480px] flex items-center justify-center">
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="-360 -260 720 520">
                    {/* Concentric Similarity Distance Rings */}
                    <circle cx="0" cy="0" r="130" fill="none" stroke="#d0d0d0" strokeWidth="1.5" strokeDasharray="4 4" />
                    <text x="0" y="-135" textAnchor="middle" fill="#777" fontSize="10" fontFamily="monospace" fontWeight="bold">
                      90%+ VIBE MATCH
                    </text>

                    <circle cx="0" cy="0" r="200" fill="none" stroke="#e0e0e0" strokeWidth="1.5" strokeDasharray="4 4" />
                    <text x="0" y="-205" textAnchor="middle" fill="#888" fontSize="10" fontFamily="monospace" fontWeight="bold">
                      80%+ MOOD ALIGNMENT
                    </text>

                    <circle cx="0" cy="0" r="260" fill="none" stroke="#ececec" strokeWidth="1.5" strokeDasharray="4 4" />
                    <text x="0" y="-265" textAnchor="middle" fill="#aaa" fontSize="10" fontFamily="monospace" fontWeight="bold">
                      70%+ STYLE NEIGHBORS
                    </text>

                    {/* Radial Connecting Lines */}
                    {similarityData.similarTracks?.map((st: any, idx: number) => {
                      const total = similarityData.similarTracks.length;
                      const baseAngle = (idx / total) * 2 * Math.PI - Math.PI / 2 + 0.2;

                      const mf = st.matchFactors || {};
                      const weightedSum =
                        (1 - (mf.vibeAtmosphere || mf.harmonicKey || 0.9)) * wVibe +
                        (1 - (mf.energyMood || mf.tempoCadence || 0.9)) * wEnergy +
                        (1 - (mf.producerDna || mf.productionLineage || 0.9)) * wProducer +
                        (1 - (mf.vocalStyle || mf.timbreTexture || 0.9)) * wVocal +
                        (1 - (mf.culturalEra || mf.moodValence || 0.9)) * wEra;
                      const weightNorm = wVibe + wEnergy + wProducer + wVocal + wEra;
                      const effectiveDist = Math.max(0.05, (st.distance || 0.15) * (weightedSum / Math.max(0.1, weightNorm / 1.5)));

                      // Radial bounds: 160px to 255px so NO overlap with target center
                      const radius = Math.min(255, Math.max(160, 160 + (idx % 2 === 0 ? 0 : 30) + effectiveDist * 300));
                      const cx = Math.cos(baseAngle) * radius;
                      const cy = Math.sin(baseAngle) * radius;

                      const isSelected = selectedRadarTrack?.id === st.id;

                      return (
                        <g key={st.id || idx}>
                          <line
                            x1="0"
                            y1="0"
                            x2={cx}
                            y2={cy}
                            stroke={isSelected ? 'var(--hyperpop)' : '#111111'}
                            strokeWidth={isSelected ? '2.5' : '1'}
                            strokeDasharray={isSelected ? undefined : '3 3'}
                            opacity={isSelected ? 1 : 0.4}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* HTML Overlay for Nodes */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {/* CENTER TARGET TRACK NODE */}
                    <div className="pointer-events-auto flex flex-col items-center z-20">
                      <div className="w-16 h-16 bg-[var(--hyperpop)] border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] rounded-full flex items-center justify-center animate-pulse">
                        <span className="font-mono text-white font-black text-[11px] uppercase tracking-wider">TARGET</span>
                      </div>
                      <div className="mt-2 bg-black text-white px-3 py-1.5 font-mono text-xs font-bold uppercase shadow-[2px_2px_0_0_var(--acid)] text-center max-w-[170px] border border-[var(--ink)]">
                        <div className="truncate">{similarityData.targetTrack?.title}</div>
                        <div className="text-[10px] text-[var(--acid)] truncate">{similarityData.targetTrack?.artist}</div>
                      </div>
                    </div>

                    {/* SIMILAR TRACK NODES RADIALLY SPACED WITHOUT OVERLAP */}
                    {similarityData.similarTracks?.map((st: any, idx: number) => {
                      const total = similarityData.similarTracks.length;
                      const baseAngle = (idx / total) * 2 * Math.PI - Math.PI / 2 + 0.2;

                      const mf = st.matchFactors || {};
                      const weightedSum =
                        (1 - (mf.vibeAtmosphere || mf.harmonicKey || 0.9)) * wVibe +
                        (1 - (mf.energyMood || mf.tempoCadence || 0.9)) * wEnergy +
                        (1 - (mf.producerDna || mf.productionLineage || 0.9)) * wProducer +
                        (1 - (mf.vocalStyle || mf.timbreTexture || 0.9)) * wVocal +
                        (1 - (mf.culturalEra || mf.moodValence || 0.9)) * wEra;
                      const weightNorm = wVibe + wEnergy + wProducer + wVocal + wEra;
                      const effectiveDist = Math.max(0.05, (st.distance || 0.15) * (weightedSum / Math.max(0.1, weightNorm / 1.5)));

                      const radius = Math.min(255, Math.max(160, 160 + (idx % 2 === 0 ? 0 : 30) + effectiveDist * 300));
                      const cx = Math.cos(baseAngle) * radius;
                      const cy = Math.sin(baseAngle) * radius;

                      const isSelected = selectedRadarTrack?.id === st.id;
                      const scorePct = st.similarityScore || Math.round(Math.max(60, (1 - effectiveDist) * 100));

                      return (
                        <div
                          key={st.id || idx}
                          style={{
                            transform: `translate(${cx}px, ${cy}px)`
                          }}
                          className="absolute pointer-events-auto z-10 transition-transform duration-300"
                        >
                          <button
                            onClick={() => setSelectedRadarTrack(st)}
                            className={`p-2.5 bg-white border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] flex flex-col items-center text-center w-[135px] hover:scale-105 transition-all ${
                              isSelected ? 'ring-4 ring-[var(--hyperpop)] bg-[var(--parchment)] shadow-[5px_5px_0_0_var(--ink)]' : ''
                            }`}
                          >
                            <span className="tag-chip bg-[var(--acid)] text-black font-bold text-[9px] uppercase mb-1">
                              {scorePct}% VIBE MATCH
                            </span>
                            <span className="font-mono font-bold text-xs uppercase leading-tight truncate w-full">
                              {st.title}
                            </span>
                            <span className="meta-ink text-[10px] truncate w-full text-[var(--ink-mute)]">{st.artist}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="font-mono text-[11px] text-[var(--ink-mute)] border-t border-[var(--ink)] pt-2 flex justify-between items-center">
                <span>CLICK ANY SONG NODE TO VIEW VIBE DOSSIER & PRODUCER LINEAGE</span>
                <span className="tag-chip bg-[var(--parchment-deep)] border border-[var(--ink)] text-black font-bold">INTERACTIVE MAP</span>
              </div>
            </div>

            {/* Detailed Vibe Dossier Side Panel */}
            <div className="lg:col-span-4 space-y-4">
              {selectedRadarTrack ? (
                <div className="p-5 bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] space-y-4 font-mono text-xs">
                  <div className="border-b-2 border-[var(--ink)] pb-3 space-y-1">
                    <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold text-[10px] uppercase">
                      VIBE MATCH DOSSIER
                    </span>
                    <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)] leading-tight pt-1">
                      {selectedRadarTrack.title}
                    </h3>
                    <p className="meta-ink font-bold text-xs text-[var(--ink-soft)]">
                      {selectedRadarTrack.artist} — {selectedRadarTrack.album || 'Single'} ({selectedRadarTrack.year || '2024'})
                    </p>
                    {/* Vibe Tags Chips */}
                    {selectedRadarTrack.vibeTags && selectedRadarTrack.vibeTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {selectedRadarTrack.vibeTags.map((tag: string, i: number) => (
                          <span key={i} className="px-2 py-0.5 bg-[var(--acid)] border border-[var(--ink)] text-black font-mono font-bold text-[9px] uppercase">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Main Metric Cards */}
                  <div className="p-4 bg-[var(--parchment)] border-2 border-[var(--ink)] text-center space-y-1">
                    <span className="meta text-[10px] font-bold uppercase text-[var(--ink-mute)]">OVERALL VIBE COMPATIBILITY</span>
                    <div className="font-display font-black text-4xl text-[var(--hyperpop)]">
                      {selectedRadarTrack.similarityScore || 90}% MATCH
                    </div>
                  </div>

                  {/* Multi-Parameter Vibe & Likeness Breakdown */}
                  <div className="space-y-3 pt-1">
                    <span className="font-bold uppercase text-[var(--ink)] block text-[11px] border-b border-[var(--ink)] pb-1">
                      VIBE & LIKENESS COMPATIBILITY
                    </span>

                    <div className="space-y-2.5 text-[11px]">
                      <div>
                        <div className="flex justify-between font-bold mb-0.5">
                          <span>VIBE & ATMOSPHERE</span>
                          <span>{Math.round((selectedRadarTrack.matchFactors?.vibeAtmosphere || selectedRadarTrack.matchFactors?.harmonicKey || 0.94) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 h-2 border border-[var(--ink)]">
                          <div
                            className="bg-[var(--hyperpop)] h-full"
                            style={{ width: `${(selectedRadarTrack.matchFactors?.vibeAtmosphere || selectedRadarTrack.matchFactors?.harmonicKey || 0.94) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between font-bold mb-0.5">
                          <span>ENERGY & MOOD ALIGNMENT</span>
                          <span>{Math.round((selectedRadarTrack.matchFactors?.energyMood || selectedRadarTrack.matchFactors?.tempoCadence || 0.90) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 h-2 border border-[var(--ink)]">
                          <div
                            className="bg-[var(--acid)] h-full"
                            style={{ width: `${(selectedRadarTrack.matchFactors?.energyMood || selectedRadarTrack.matchFactors?.tempoCadence || 0.90) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between font-bold mb-0.5">
                          <span>PRODUCER & SAMPLE DNA</span>
                          <span>{Math.round((selectedRadarTrack.matchFactors?.producerDna || selectedRadarTrack.matchFactors?.productionLineage || 0.92) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 h-2 border border-[var(--ink)]">
                          <div
                            className="bg-[var(--chrome)] h-full"
                            style={{ width: `${(selectedRadarTrack.matchFactors?.producerDna || selectedRadarTrack.matchFactors?.productionLineage || 0.92) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between font-bold mb-0.5">
                          <span>VOCAL & LYRIC FLOW</span>
                          <span>{Math.round((selectedRadarTrack.matchFactors?.vocalStyle || selectedRadarTrack.matchFactors?.timbreTexture || 0.88) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 h-2 border border-[var(--ink)]">
                          <div
                            className="bg-[var(--ink)] h-full"
                            style={{ width: `${(selectedRadarTrack.matchFactors?.vocalStyle || selectedRadarTrack.matchFactors?.timbreTexture || 0.88) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between font-bold mb-0.5">
                          <span>CULTURAL & ERA OVERLAP</span>
                          <span>{Math.round((selectedRadarTrack.matchFactors?.culturalEra || selectedRadarTrack.matchFactors?.moodValence || 0.91) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 h-2 border border-[var(--ink)]">
                          <div
                            className="bg-[var(--warm)] h-full"
                            style={{ width: `${(selectedRadarTrack.matchFactors?.culturalEra || selectedRadarTrack.matchFactors?.moodValence || 0.91) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Editorial Reason Note */}
                  <div className="p-3.5 bg-[var(--parchment-deep)] border border-[var(--ink)] space-y-1">
                    <span className="meta-ink font-bold text-[10px] uppercase text-[var(--hyperpop)]">
                      WHY IT MATCHES THIS VIBE:
                    </span>
                    <p className="font-editorial italic text-sm text-[var(--ink)] leading-snug">
                      "{selectedRadarTrack.reasoning || 'Shares a lush nocturnal atmosphere, hypnotic rhythmic cadence, and rich analog synth layering.'}"
                    </p>
                  </div>

                  {/* Technical Specs Drawer */}
                  {selectedRadarTrack.technicalSpecs && (
                    <div className="p-3 bg-gray-50 border border-gray-300 space-y-1 font-mono text-[10px]">
                      <span className="font-bold text-gray-600 uppercase">TECHNICAL SPECS (BACKEND)</span>
                      <div className="flex justify-between text-gray-800 font-bold">
                        <span>KEY: {selectedRadarTrack.technicalSpecs.key || 'F Minor'}</span>
                        <span>BPM: {selectedRadarTrack.technicalSpecs.bpm || 120}</span>
                        <span>DUR: {selectedRadarTrack.technicalSpecs.duration || '3:30'}</span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-2 space-y-2">
                    <button
                      onClick={() => {
                        const newQuery = `${selectedRadarTrack.title} by ${selectedRadarTrack.artist}`;
                        setSimilarityQuery(newQuery);
                        handleFetchSimilarity(newQuery);
                      }}
                      className="w-full brutal-btn acid text-xs font-mono font-bold uppercase py-2.5 text-center block"
                    >
                      SEARCH SONGS SIMILAR TO THIS →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] text-center space-y-2 font-mono text-xs">
                  <span className="font-bold uppercase text-[var(--ink-mute)]">NO SONG SELECTED</span>
                  <p className="text-[11px] text-[var(--ink-soft)]">
                    Click any song node on the concentric radar to inspect its detailed similarity breakdown and acoustic profile.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* CONSTELLATION NETWORK GRAPH VIEW */
        <>
          {/* Search-to-Map Visual Network Synthesizer Banner */}
          <div id="ai-lineage-banner" className="p-5 bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold text-[10px] uppercase">
                  SEARCH-TO-MAP NETWORK ENGINE
                </span>
                <span className="font-mono text-xs font-bold text-[var(--ink)] uppercase">
                  SEARCH ANY TRACK OR ARTIST TO GENERATE A DYNAMIC VISUAL GRAPH NETWORK
                </span>
              </div>
              <span className="meta-ink text-[11px]">
                SYNTHESIZES VIBES, SAMPLE LINEAGE, PRODUCER DNA & SCENE NEIGHBORS
              </span>
            </div>

            <form onSubmit={handleAiExpand} className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Type any song, artist, or record (e.g., 'Kanye West', 'Nights by Frank Ocean', 'Playboi Carti', 'D'Angelo')..."
                className="w-full p-3 border-2 border-[var(--ink)] bg-[var(--parchment)] font-mono text-xs focus:outline-none focus:bg-white focus:ring-2 focus:ring-[var(--hyperpop)]"
                disabled={isAiExpanding || loadingSimilarity}
              />
              <button
                type="submit"
                disabled={isAiExpanding || loadingSimilarity}
                className="brutal-btn hyperpop shrink-0 text-xs font-mono font-bold uppercase py-3 px-6"
              >
                {isAiExpanding ? <span>GENERATING NETWORK MAP...</span> : <span>GENERATE NETWORK MAP →</span>}
              </button>
            </form>

          </div>

          {/* Active Curated Search Indicator Banner */}
          {activeCuratedSearch && (
            <div className="p-3.5 bg-[var(--acid)] border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] flex items-center justify-between flex-wrap gap-2 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-black rounded-full animate-pulse"></span>
                <span className="font-bold text-black uppercase">
                  CURATED SEARCH NETWORK: <span className="underline">{activeCuratedSearch}</span> ({graph.nodes.length} DYNAMIC NODES GENERATED)
                </span>
              </div>
              <button
                onClick={() => loadGraph()}
                className="px-3 py-1 bg-black text-[var(--acid)] font-bold uppercase hover:bg-[var(--ink-soft)] transition-colors border border-black text-[11px]"
              >
                RESET TO ENTIRE ARCHIVE MAP ↺
              </button>
            </div>
          )}

      {/* View Mode Switcher */}
      <div className="flex items-center gap-3 overflow-x-auto pb-2 border-b-2 border-[var(--ink)]">
        <button
          onClick={() => setViewMode('network')}
          className={`brutal-btn ${viewMode === 'network' ? 'acid' : 'invert'} text-xs font-mono font-bold uppercase`}
        >
          <span>CONNECTION MAP WEB</span>
        </button>

        <button
          onClick={() => setViewMode('genealogy')}
          className={`brutal-btn ${viewMode === 'genealogy' ? 'hyperpop' : 'invert'} text-xs font-mono font-bold uppercase`}
        >
          <span>SAMPLE LINEAGE CHRONOLOGY</span>
        </button>
      </div>

      {/* Render Selected View */}
      {viewMode === 'genealogy' ? (
        <ScrollGenealogyMap />
      ) : (
        <div className="space-y-6">
          {/* Streamlined Canvas Control Center */}
          <div className="bg-white border-2 border-[var(--ink)] p-3.5 shadow-[4px_4px_0_0_var(--ink)] space-y-3 font-mono text-xs">
            {/* Top Row: Category Filters & Relationship Dropdown */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Node Categories */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                <span className="meta-ink font-bold text-[11px] uppercase mr-1 shrink-0">NODES:</span>
                {[
                  { id: 'all', label: 'ALL' },
                  { id: 'producer', label: 'PRODUCERS' },
                  { id: 'artist', label: 'ARTISTS' },
                  { id: 'release', label: 'RELEASES' },
                  { id: 'track', label: 'TRACKS' },
                  { id: 'sample', label: 'SAMPLES' }
                ].map((nt) => (
                  <button
                    key={nt.id}
                    onClick={() => setSelectedNodeTypeFilter(nt.id)}
                    className={`px-2.5 py-1 text-[11px] font-bold border-2 shrink-0 transition-colors ${
                      selectedNodeTypeFilter === nt.id
                        ? 'bg-[var(--hyperpop)] text-white border-[var(--ink)]'
                        : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                    }`}
                  >
                    {nt.label}
                  </button>
                ))}
              </div>

              {/* Relationship Filter Dropdown */}
              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="rel-filter-select" className="meta-ink font-bold text-[11px] uppercase shrink-0">
                  RELATIONSHIPS:
                </label>
                <select
                  id="rel-filter-select"
                  value={selectedTypeFilter}
                  onChange={(e) => setSelectedTypeFilter(e.target.value)}
                  className="px-3 py-1 bg-white border-2 border-[var(--ink)] font-bold text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[var(--hyperpop)] cursor-pointer"
                >
                  <option value="all">ALL RELATIONSHIPS</option>
                  <option value="production-lineage">PRODUCTION LINEAGE</option>
                  <option value="album-sibling">ALBUM SIBLING</option>
                  <option value="mood-cousin">MOOD COUSIN</option>
                  <option value="lyrical-twin">LYRICAL TWIN</option>
                  <option value="scene-overlap">SCENE OVERLAP</option>
                </select>
              </div>
            </div>

            {/* Bottom Row: Search & Canvas Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2.5 border-t-2 border-[var(--ink)]/15">
              {/* Node Search Bar */}
              <div className="relative flex-1 max-w-xs">
                <input
                  type="text"
                  placeholder="SEARCH GRAPH NODE..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono border-2 border-[var(--ink)] focus:outline-none bg-white uppercase placeholder:text-[var(--ink-mute)]"
                />
              </div>

              {/* Layout & Canvas Tools */}
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {/* Layout Mode Segmented Control */}
                <div className="flex items-center border-2 border-[var(--ink)] bg-white">
                  <button
                    onClick={() => applyD3ForceLayout(graph.nodes, displayEdges, 'community')}
                    className={`px-3 py-1 font-bold text-[11px] uppercase transition-colors ${
                      layoutMode === 'community' || layoutMode === 'force'
                        ? 'bg-[var(--acid)] text-black'
                        : 'bg-white text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                    }`}
                    title="Editorial Metadata Clusters Layout"
                  >
                    {isSimulatingD3 ? 'SIMULATING...' : 'CLUSTERS'}
                  </button>
                  <button
                    onClick={() => applyD3ForceLayout(graph.nodes, displayEdges, 'radial')}
                    className={`px-3 py-1 border-l-2 border-[var(--ink)] font-bold text-[11px] uppercase transition-colors ${
                      layoutMode === 'radial'
                        ? 'bg-[var(--hyperpop)] text-white'
                        : 'bg-white text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                    }`}
                    title="Radial Ring Layout"
                  >
                    RADIAL
                  </button>
                </div>

                {/* View Zoom & Reset Actions */}
                <div className="flex items-center border-2 border-[var(--ink)] bg-white font-bold text-xs">
                  <button
                    onClick={handleFitToView}
                    className="px-2.5 py-1 hover:bg-[var(--parchment-deep)] border-r-2 border-[var(--ink)] uppercase text-[11px]"
                    title="Fit Entire Graph to Canvas (Hotkey: F)"
                  >
                    FIT
                  </button>
                  <button
                    onClick={() => setZoom((z) => Math.min(3.5, z + 0.2))}
                    className="px-2.5 py-1 hover:bg-[var(--parchment-deep)] border-r-2 border-[var(--ink)] text-[12px]"
                    title="Zoom In (Hotkey: +)"
                  >
                    +
                  </button>
                  <button
                    onClick={() => setZoom((z) => Math.max(0.35, z - 0.2))}
                    className="px-2.5 py-1 hover:bg-[var(--parchment-deep)] border-r-2 border-[var(--ink)] text-[12px]"
                    title="Zoom Out (Hotkey: -)"
                  >
                    -
                  </button>
                  <button
                    onClick={() => {
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                      setSelectedNode(null);
                      setSelectedEdge(null);
                    }}
                    className="px-2.5 py-1 hover:bg-[var(--parchment-deep)] border-r-2 border-[var(--ink)] uppercase text-[11px]"
                    title="Reset View (Hotkey: R)"
                  >
                    RESET
                  </button>
                  <button
                    onClick={() => setShowKeyGuide((prev) => !prev)}
                    className="px-2.5 py-1 hover:bg-[var(--hyperpop)] hover:text-white transition-colors uppercase bg-[var(--parchment-deep)] text-[var(--ink)] font-bold text-[11px]"
                    title="View Canvas Keyboard Shortcuts (Hotkey: ?)"
                  >
                    KEYS ?
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Canvas & Inspector Layout */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Interactive SVG Canvas */}
            <div
              ref={containerRef}
              onMouseDown={handleMouseDownCanvas}
              onMouseMove={handleMouseMoveCanvas}
              onMouseUp={handleMouseUpCanvas}
              onTouchStart={handleTouchStartCanvas}
              onTouchMove={handleTouchMoveCanvas}
              onTouchEnd={handleTouchEndCanvas}
              className={`brutal-card-static bg-[var(--parchment)] min-h-[660px] flex items-center justify-center select-none touch-none relative overflow-hidden ${
                activeInspectorNode || selectedEdge ? 'lg:col-span-8' : 'lg:col-span-12'
              }`}
              data-testid="connection-graph"
            >
              <div className="absolute top-4 left-4 z-10 bg-[var(--ink)] text-[var(--acid)] px-3 py-1.5 font-mono text-[10px] font-bold uppercase border-2 border-[var(--ink)] backdrop-blur-sm pointer-events-none">
                CLICK & DRAG NODES TO REPOSITION · SINGLE CLICK FOR DOSSIER
              </div>

              {/* Floating Map Legend in Bottom Right */}
              <div className="absolute bottom-4 right-4 z-10 bg-white border-2 border-[var(--ink)] p-3 shadow-[3px_3px_0_0_var(--ink)] font-mono text-[10px] space-y-2 pointer-events-auto max-w-[210px]">
                <div className="font-bold border-b border-[var(--ink)] pb-1 uppercase flex justify-between items-center text-[var(--ink)]">
                  <span>MAP LEGEND</span>
                  <span className="text-[var(--hyperpop)]">{Math.round(zoom * 100)}%</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF1493] border border-black inline-block" />
                    <span>Artist</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CCFF00] border border-black inline-block" />
                    <span>Producer</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0055FF] border border-black inline-block" />
                    <span>Release</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--parchment)] border border-black inline-block" />
                    <span>Sample</span>
                  </div>
                </div>
                <div className="border-t border-[var(--ink)]/20 pt-1.5 space-y-1 text-[9px] text-[var(--ink-mute)]">
                  <div className="flex items-center gap-1">
                    <span className="w-4 h-[2px] bg-[var(--ink)] inline-block" />
                    <span>Core Relationship</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-4 h-[1px] bg-[var(--ink)] border-b border-dashed border-[var(--ink)] inline-block" />
                    <span>Distant Lineage</span>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="w-full h-[660px] p-8 flex flex-col justify-between">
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
                  <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold">GRAPH EMPTY</span>
                  <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)]">
                    No Nodes Match Current Filters
                  </h3>
                  <p className="font-editorial text-base text-[var(--ink-soft)]">
                    Reset filters or connect two tracks to expand the knowledge map.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={() => {
                        setSelectedNodeTypeFilter('all');
                        setSelectedTypeFilter('all');
                        setSearchTerm('');
                      }}
                      className="brutal-btn acid text-xs font-bold font-mono uppercase"
                    >
                      <span>RESET FILTERS</span>
                    </button>
                    <button
                      onClick={() => setIsAddEdgeModalOpen(true)}
                      className="brutal-btn invert text-xs font-bold font-mono uppercase"
                    >
                      <span>+ CONNECT TRACKS</span>
                    </button>
                  </div>
                </div>
              ) : (
                <svg className="w-full h-[660px] cursor-grab active:cursor-grabbing">
                  {/* Subtle Grid Pattern */}
                  <defs>
                    <pattern id="brutal-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#111111" strokeWidth="0.5" strokeOpacity="0.08" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#brutal-grid)" />

                  <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                    {/* Render Cluster Group Header Callout Badges on SVG Canvas Background */}
                    {clusterHeaderPositions.map((cls) => (
                      <g key={`cluster-hdr-${cls.key}`} transform={`translate(${cls.x}, ${cls.y})`} className="select-none pointer-events-none">
                        <rect
                          x={-(cls.label.length * 3.8 + 14)}
                          y="-10"
                          width={cls.label.length * 7.6 + 28}
                          height="20"
                          fill="#FFFFFF"
                          fillOpacity="0.88"
                          stroke="#111111"
                          strokeWidth="1.5"
                          strokeDasharray="2,2"
                          rx="3"
                        />
                        <text
                          y="3.5"
                          fill="#555555"
                          fontSize="9.5"
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight="bold"
                          textAnchor="middle"
                          className="uppercase tracking-wider"
                        >
                          {cls.label} ({cls.count})
                        </text>
                      </g>
                    ))}

                    {/* Render Edges as Organic Bezier Splines */}
                    {displayEdges.map((edge, edgeIdx) => {
                      const sourcePos = nodePositions[edge.source];
                      const targetPos = nodePositions[edge.target];
                      if (!sourcePos || !targetPos) return null;

                      const isSelected = selectedEdge?.id === edge.id;
                      const isConnectedToActive =
                        activeInspectorNode &&
                        (activeInspectorNode.id === edge.source || activeInspectorNode.id === edge.target);

                      // Curvature offset & staggered tag placement to prevent label overlap
                      const curveOffset = (edgeIdx % 2 === 0 ? 1 : -1) * ((edgeIdx % 3) * 10);
                      const { path, cx, cy } = getBezierPath(sourcePos, targetPos, curveOffset);

                      // Stagger tag t position along Bezier curve
                      const t = 0.35 + ((edgeIdx * 3) % 4) * 0.10;
                      const tagX = (1 - t) * (1 - t) * sourcePos.x + 2 * (1 - t) * t * cx + t * t * targetPos.x;
                      const tagY = (1 - t) * (1 - t) * sourcePos.y + 2 * (1 - t) * t * cy + t * t * targetPos.y;

                      // Stroke dash patterns per relationship
                      let dashArray: string | undefined = undefined;
                      if (edge.type === 'lyrical-twin') dashArray = '6,4';
                      if (edge.type === 'mood-cousin') dashArray = '3,3';
                      if (edge.type === 'scene-overlap') dashArray = '8,4,2,4';

                      // Multi-line bundled arcs for strong core connections
                      const isStrongBundle = edge.weight >= 0.95 || (edge.source === 'madlib' && edge.target === 'madvillain');

                      return (
                        <g
                          key={edge.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEdge(edge);
                            setSelectedNode(null);
                          }}
                          className="cursor-pointer group"
                        >
                          {/* Main Bezier Line */}
                          <path
                            d={path}
                            fill="none"
                            stroke={isSelected ? '#FF1493' : isConnectedToActive ? '#111111' : '#111111'}
                            strokeWidth={isSelected ? 4 : isConnectedToActive ? 3 : 1.8}
                            strokeDasharray={dashArray}
                            className={`transition-all ${
                              activeInspectorNode && !isConnectedToActive ? 'opacity-20' : 'opacity-85 group-hover:opacity-100'
                            }`}
                          />

                          {/* Parallel Arc for Bundled Core Connections */}
                          {isStrongBundle && (
                            <path
                              d={getBezierPath(sourcePos, targetPos, curveOffset + 6).path}
                              fill="none"
                              stroke="#111111"
                              strokeWidth={1}
                              strokeDasharray="2,2"
                              className="opacity-60"
                            />
                          )}

                          {/* Rectangular Tag Callout on Path */}
                          {edge.label && (zoom >= 0.5 || isSelected || isConnectedToActive) && (
                            <g transform={`translate(${tagX}, ${tagY})`}>
                              <rect
                                x={- (edge.label.length * 3.2 + 6)}
                                y="-8"
                                width={edge.label.length * 6.4 + 12}
                                height="16"
                                fill={isSelected ? '#FF1493' : '#FFFFFF'}
                                stroke="#111111"
                                strokeWidth="1.5"
                                rx="2"
                                className="shadow-sm"
                              />
                              <text
                                y="3"
                                fill={isSelected ? '#FFFFFF' : '#111111'}
                                fontSize="8.5"
                                fontFamily="IBM Plex Mono, monospace"
                                fontWeight="bold"
                                textAnchor="middle"
                                className="select-none pointer-events-none uppercase"
                              >
                                {edge.label}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}

                    {/* Render Double-Circle Target Nodes */}
                    {displayNodes
                      .filter((node) => {
                        if (selectedNodeTypeFilter === 'all') return true;
                        if (selectedNodeTypeFilter === 'producer') return node.type === 'producer' || node.label.toLowerCase().includes('madlib') || node.label.toLowerCase().includes('prod');
                        if (selectedNodeTypeFilter === 'artist') return node.type === 'artist' || node.label.toLowerCase().includes('doom');
                        if (selectedNodeTypeFilter === 'release') return node.type === 'release' || node.label.toLowerCase().includes('2004') || node.label.toLowerCase().includes('album');
                        if (selectedNodeTypeFilter === 'track') return node.type === 'track';
                        if (selectedNodeTypeFilter === 'sample') return node.type === 'sample' || node.label.toLowerCase().includes('sample') || node.label.toLowerCase().includes('spoke');
                        return true;
                      })
                      .map((node) => {
                        const pos = nodePositions[node.id];
                        if (!pos) return null;

                        const isSelected = selectedNode?.id === node.id;
                        const isHovered = hoveredNode?.id === node.id;
                        const isConnected = connectedNodeIds.has(node.id);
                        const isMatchedSearch =
                          searchTerm.length > 0 && node.label.toLowerCase().includes(searchTerm.toLowerCase());

                        // Target Node Colors
                        const nodeType = node.type || (node.label.toLowerCase().includes('madlib') ? 'producer' : node.label.toLowerCase().includes('doom') ? 'artist' : 'track');
                        const styleCfg = NODE_TYPE_COLORS[nodeType] || { fill: '#111111', border: '#111111', text: '#CCFF00' };

                        const radius = isSelected ? 16 : isHovered ? 14 : isMatchedSearch ? 13 : 11;

                        return (
                          <g
                            key={node.id}
                            transform={`translate(${pos.x}, ${pos.y})`}
                            className="cursor-grab active:cursor-grabbing"
                            onMouseEnter={() => setHoveredNode(node)}
                            onMouseLeave={() => setHoveredNode(null)}
                            onMouseDown={(e) => handleNodeMouseDown(e, node)}
                            onDoubleClick={(e) => handleNodeDoubleClick(e, node)}
                          >
                            {/* Search ring indicator */}
                            {isMatchedSearch && (
                              <circle
                                r={radius + 8}
                                fill="none"
                                stroke="#FF1493"
                                strokeWidth="3"
                                strokeDasharray="3,3"
                              />
                            )}

                            {/* Outer Ring for Target Motif */}
                            <circle
                              r={radius + 4}
                              fill="#F4F0EA"
                              stroke="#111111"
                              strokeWidth={isSelected ? '3' : '2'}
                              className={`transition-all ${
                                activeInspectorNode && !isConnected ? 'opacity-30' : 'opacity-100'
                              }`}
                            />

                            {/* Inner Filled Circle */}
                            <circle
                              r={radius}
                              fill={isSelected ? '#FF1493' : styleCfg.fill}
                              stroke="#111111"
                              strokeWidth="2"
                              className={`transition-all ${
                                activeInspectorNode && !isConnected ? 'opacity-30' : 'opacity-100'
                              }`}
                            />

                            {/* Center Target Dot */}
                            <circle
                              r={3}
                              fill={isSelected ? '#FFFFFF' : '#111111'}
                            />

                            {/* Node Label Badge */}
                            <g transform="translate(20, -10)">
                              <rect
                                x="-4"
                                y="-2"
                                width={node.label.length * 8 + 12}
                                height="18"
                                fill="#FFFFFF"
                                stroke="#111111"
                                strokeWidth="1.5"
                                rx="2"
                                className={`transition-all ${
                                  activeInspectorNode && !isConnected ? 'opacity-30' : 'opacity-100'
                                }`}
                              />
                              <text
                                x="2"
                                y="11"
                                fill="#111111"
                                fontSize="11"
                                fontFamily="IBM Plex Mono, monospace"
                                fontWeight="800"
                                className={`select-none uppercase ${
                                  activeInspectorNode && !isConnected ? 'opacity-30' : 'opacity-100'
                                }`}
                              >
                                {node.label}
                              </text>
                            </g>
                          </g>
                        );
                      })}
                  </g>
                </svg>
              )}
            </div>

            {/* Persistent Right Inspector Panel */}
            {(activeInspectorNode || selectedEdge) && (
              <div className="lg:col-span-4 brutal-card-static p-6 bg-white space-y-6">
                {/* Node Inspector */}
                {activeInspectorNode && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
                      <span className="tag-chip bg-[var(--acid)] text-black font-bold uppercase text-[10px]">
                        NODE INSPECTOR · {activeInspectorNode.type || 'TRACK'}
                      </span>
                      <button
                        onClick={() => setSelectedNode(null)}
                        className="meta-ink font-bold hover:underline text-xs"
                      >
                        [CLOSE]
                      </button>
                    </div>

                    <div>
                      <div className="meta-ink text-xs mb-1 font-bold">ALBUM / SOURCE: {activeInspectorNode.album_id || 'CATALOG'}</div>
                      <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)] leading-tight">
                        {activeInspectorNode.label}
                      </h3>
                    </div>

                    <div className="p-4 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-2">
                      <span className="meta-ink text-xs font-bold block">ARCHIVAL CONTEXT:</span>
                      <p className="font-editorial italic text-base text-[var(--ink-soft)] leading-relaxed">
                        Verified node in Unmapped's network graph. Interconnected with sample chops, production lineage, and stylistic influence networks.
                      </p>
                    </div>

                    {/* Direct Exploration Actions */}
                    <div className="space-y-2 pt-2 border-t-2 border-[var(--ink)]/15">
                      <span className="meta-ink font-bold text-xs block">STORY PATH NAVIGATION:</span>
                      <div className="grid grid-cols-1 gap-2">
                        <button
                          onClick={async () => {
                            try {
                              showSuccess('Tracing multi-hop lore lineage...');
                              const mh = await api.getMultiHopGraph(activeInspectorNode.id, 3, 0.50);
                              if (mh.nodes && mh.nodes.length > 0) {
                                // Expand graph with multi-hop nodes and edges
                                const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
                                mh.nodes.forEach((n) => nodeMap.set(n.id, n));

                                const edgeMap = new Map(graph.edges.map((e) => [e.id, e]));
                                mh.edges.forEach((e) => edgeMap.set(e.id, e));

                                setGraph({
                                  nodes: Array.from(nodeMap.values()),
                                  edges: Array.from(edgeMap.values())
                                });

                                applyD3ForceLayout(Array.from(nodeMap.values()), Array.from(edgeMap.values()), 'community');
                                showSuccess(`Multi-hop lineage traced: ${mh.totalVisitedNodes} nodes, ${mh.paths.length} paths.`);
                              }
                            } catch (err: any) {
                              showError('Failed to trace multi-hop graph: ' + err.message);
                            }
                          }}
                          className="brutal-btn accent text-xs font-mono font-bold uppercase w-full py-2"
                        >
                          <span>TRACE 3-HOP LORE LINEAGE (SUBGRAPH)</span>
                        </button>
                        <button
                          onClick={() => handlePlayNodeTrack(activeInspectorNode)}
                          className="brutal-btn acid text-xs font-mono font-bold uppercase w-full py-2"
                        >
                          <span>PLAY AUDIO NODE</span>
                        </button>
                        <button
                          onClick={() => navigate(`/track/${activeInspectorNode.id}`)}
                          className="brutal-btn invert text-xs font-mono font-bold uppercase w-full py-2"
                        >
                          <span>OPEN TRACK DOSSIER →</span>
                        </button>
                        {activeInspectorNode.album_id && (
                          <button
                            onClick={() => navigate(`/album/${activeInspectorNode.album_id}`)}
                            className="brutal-btn hyperpop text-xs font-mono font-bold uppercase w-full py-2"
                          >
                            <span>OPEN ALBUM UNIVERSE →</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Edge Inspector */}
                {selectedEdge && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
                      <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold uppercase text-[10px]">
                        EDGE INSPECTOR · {selectedEdge.type}
                      </span>
                      <button
                        onClick={() => setSelectedEdge(null)}
                        className="meta-ink font-bold hover:underline text-xs"
                      >
                        [CLOSE]
                      </button>
                    </div>

                    <div className="p-4 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-3">
                      <div className="flex items-center justify-between border-b border-[var(--ink)]/20 pb-2">
                        <span className="meta-ink text-[10px] font-bold uppercase">CONFIDENCE SCORE</span>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 bg-[var(--acid)] text-black border border-[var(--ink)]">
                          {Math.round((selectedEdge.confidence_score || selectedEdge.weight || 0.85) * 100)}%
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between border-b border-[var(--ink)]/20 pb-2">
                        <span className="meta-ink text-[10px] font-bold uppercase">VERIFICATION</span>
                        <span className="font-mono text-[10px] font-bold uppercase text-[var(--ink-soft)]">
                          {selectedEdge.verification_status || 'CANON VERIFIED'}
                        </span>
                      </div>

                      <span className="meta-ink text-xs font-bold block">RELATIONSHIP EVIDENCE & JUSTIFICATION:</span>
                      <p className="font-editorial italic text-lg text-[var(--ink)] leading-relaxed">
                        "{selectedEdge.description}"
                      </p>
                      {selectedEdge.provenance && (
                        <p className="font-mono text-[10px] text-[var(--ink-mute)]">
                          PROVENANCE: {selectedEdge.provenance}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 flex justify-between items-center gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={async () => {
                            try {
                              const res = await api.voteConnectionEdge(selectedEdge.id, true);
                              setSelectedEdge(res.edge);
                              showSuccess('Edge cosigned.');
                              loadGraph();
                            } catch (err: any) {
                              showError(err.message || 'Failed to cosign edge.');
                            }
                          }}
                          className="px-3 py-1.5 bg-[var(--acid)] text-black border-2 border-[var(--ink)] font-mono text-xs font-bold uppercase hover:bg-[var(--ink)] hover:text-[var(--acid)]"
                          title="Cosign & Upvote Relationship Confidence"
                        >
                          <span>COSIGN (+1)</span>
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const res = await api.voteConnectionEdge(selectedEdge.id, false);
                              setSelectedEdge(res.edge);
                              showSuccess('Dispute logged.');
                              loadGraph();
                            } catch (err: any) {
                              showError(err.message || 'Failed to dispute edge.');
                            }
                          }}
                          className="px-3 py-1.5 bg-white text-[var(--ink)] border-2 border-[var(--ink)] font-mono text-xs font-bold uppercase hover:bg-[var(--parchment-deep)]"
                          title="Dispute Relationship Confidence"
                        >
                          <span>DISPUTE (-1)</span>
                        </button>
                      </div>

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
                        className="brutal-btn sm danger text-xs font-mono font-bold uppercase"
                      >
                        <span>DELETE EDGE</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Add Custom Node Modal */}
          {isAddNodeModalOpen && (
            <div className="editorial-modal-backdrop">
              <div className="editorial-modal max-w-md w-full space-y-4">
                <button
                  onClick={() => setIsAddNodeModalOpen(false)}
                  className="brutal-btn icon-only sm absolute top-4 right-4 font-mono font-bold"
                >
                  [CLOSE]
                </button>

                <div className="meta text-[var(--hyperpop)] font-bold">
                  ARCHIVAL NODE CURATOR
                </div>
                <h2 className="font-display font-black text-2xl text-[var(--ink)] uppercase">
                  ADD NEW NODE
                </h2>
                <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                  Add an artist, producer, track, sample, or record entity to the graph.
                </p>

                <form onSubmit={handleAddNodeSubmit} className="mt-5 space-y-4 font-mono text-xs">
                  <div>
                    <label className="block font-bold mb-1 uppercase">Node Title / Label</label>
                    <input
                      type="text"
                      value={newNodeLabel}
                      onChange={(e) => setNewNodeLabel(e.target.value)}
                      placeholder="e.g. Flying Lotus, J Dilla, 'A Tribe Called Quest'"
                      required
                      className="w-full p-2.5 border-2 border-[var(--ink)] bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1 uppercase">Node Category</label>
                    <select
                      value={newNodeType}
                      onChange={(e) => setNewNodeType(e.target.value)}
                      className="w-full p-2.5 border-2 border-[var(--ink)] bg-white focus:outline-none"
                    >
                      <option value="artist">Artist</option>
                      <option value="producer">Producer</option>
                      <option value="track">Track</option>
                      <option value="release">Release / Album</option>
                      <option value="sample">Sample Source</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddNodeModalOpen(false)}
                      className="px-4 py-2 border-2 border-[var(--ink)] hover:bg-[var(--parchment-deep)] uppercase font-bold"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      disabled={submittingNode}
                      className="brutal-btn acid uppercase font-bold"
                    >
                      {submittingNode ? <span>CREATING...</span> : <span>CREATE NODE</span>}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Propose Connection Modal */}
          {isAddEdgeModalOpen && (
            <div className="editorial-modal-backdrop">
              <div className="editorial-modal max-w-lg w-full space-y-4">
                <button
                  onClick={() => setIsAddEdgeModalOpen(false)}
                  className="brutal-btn icon-only sm absolute top-4 right-4 font-mono font-bold"
                >
                  [CLOSE]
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
                      className="w-full p-2 border-2 border-[var(--ink)] bg-white focus:outline-none"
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
                      className="w-full p-2 border-2 border-[var(--ink)] bg-white focus:outline-none"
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
                      className="w-full p-2 border-2 border-[var(--ink)] bg-white focus:outline-none"
                    >
                      <option value="production-lineage">production-lineage (sample or synth chop DNA)</option>
                      <option value="album-sibling">album-sibling (same record)</option>
                      <option value="mood-cousin">mood-cousin (shared emotional texture)</option>
                      <option value="lyrical-twin">lyrical-twin (rhyming or thematic twin)</option>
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
                      className="w-full p-2 border-2 border-[var(--ink)] bg-white focus:outline-none font-editorial text-body-lg"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddEdgeModalOpen(false)}
                      className="px-4 py-2 border-2 border-[var(--ink)] hover:bg-[var(--parchment-deep)] uppercase font-bold"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      disabled={submittingEdge}
                      className="brutal-btn acid uppercase font-bold"
                    >
                      {submittingEdge ? <span>PUBLISHING...</span> : <span>PUBLISH EDGE</span>}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Keyboard Shortcuts Guide Modal */}
          {showKeyGuide && (
            <div className="editorial-modal-backdrop">
              <div className="editorial-modal max-w-md w-full space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
                  <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold text-xs uppercase">
                    CANVAS KEYBOARD SHORTCUTS
                  </span>
                  <button
                    onClick={() => setShowKeyGuide(false)}
                    className="meta-ink font-bold hover:underline text-xs"
                  >
                    [CLOSE ESC]
                  </button>
                </div>

                <div className="space-y-2 font-mono text-xs">
                  <div className="flex justify-between items-center p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)]">
                    <span className="font-bold bg-[var(--ink)] text-[var(--acid)] px-2 py-0.5">ESC</span>
                    <span className="text-[var(--ink-soft)] font-bold">Clear selection & close modals</span>
                  </div>
                  <div className="flex justify-between items-center p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)]">
                    <span className="font-bold bg-[var(--ink)] text-[var(--acid)] px-2 py-0.5">F</span>
                    <span className="text-[var(--ink-soft)] font-bold">Fit entire graph canvas to view</span>
                  </div>
                  <div className="flex justify-between items-center p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)]">
                    <span className="font-bold bg-[var(--ink)] text-[var(--acid)] px-2 py-0.5">+ / -</span>
                    <span className="text-[var(--ink-soft)] font-bold">Zoom in / Zoom out canvas</span>
                  </div>
                  <div className="flex justify-between items-center p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)]">
                    <span className="font-bold bg-[var(--ink)] text-[var(--acid)] px-2 py-0.5">R</span>
                    <span className="text-[var(--ink-soft)] font-bold">Reset canvas zoom & pan position</span>
                  </div>
                  <div className="flex justify-between items-center p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)]">
                    <span className="font-bold bg-[var(--ink)] text-[var(--acid)] px-2 py-0.5">?</span>
                    <span className="text-[var(--ink-soft)] font-bold">Toggle this keyboard guide</span>
                  </div>
                  <div className="flex justify-between items-center p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)]">
                    <span className="font-bold bg-[var(--hyperpop)] text-white px-2 py-0.5">DBL-CLICK</span>
                    <span className="text-[var(--ink-soft)] font-bold">Center camera focus on node</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowKeyGuide(false)}
                  className="brutal-btn acid w-full py-2.5 text-xs font-mono font-bold uppercase mt-2"
                >
                  <span>GOT IT</span>
                </button>
              </div>
            </div>
          )}

          {/* Relationship Legend */}
          <div className="pt-6 border-t-2 border-[var(--ink)] flex flex-wrap items-center gap-3">
            <div className="meta-ink mr-2 font-bold">EDGE RELATIONSHIP LEGEND:</div>
            {[
              ['production-lineage', 'Solid line · Sample or chop DNA'],
              ['album-sibling', 'Solid line · Same canonical record'],
              ['lyrical-twin', 'Dashed line · Rhymes same motif'],
              ['mood-cousin', 'Dotted line · Shared emotional texture'],
              ['scene-overlap', 'Chain-dashed line · Same room, different night']
            ].map(([type, desc]) => (
              <span key={type} className="tag-chip uppercase bg-white border border-[var(--ink)]">
                <strong>{type}</strong> · {desc}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  )}
    </div>
  );
};

export default ConnectionMap;

