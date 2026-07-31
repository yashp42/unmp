import React, { useState, useEffect } from 'react';
import { NoContent } from '../components/NoContent';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';
import {
  Database,
  Sparkles,
  Search,
  RefreshCw,
  GitCommit,
  ShieldCheck,
  Layers,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Plus,
  ArrowRight,
  Sliders,
  Share2,
  Cpu,
  Globe,
  Radio,
  FileText,
  Bookmark,
  SearchX
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import type {
  CIPStatsOverview,
  CIPCanonicalEntity,
  CIPKnowledgeGraphEdge,
  CIPProviderSource,
  CIPEntityType,
  CIPEdgeRelationType
} from '../types';

export function ContentIntelligenceDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<CIPStatsOverview | null>(null);
  const [entities, setEntities] = useState<CIPCanonicalEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'catalog' | 'ingest' | 'graph' | 'jobs'>('catalog');

  // Filters
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [minQuality, setMinQuality] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');

  // Ingestion Form State
  const [ingestQuery, setIngestQuery] = useState('');
  const [ingestProvider, setIngestProvider] = useState<CIPProviderSource>('itunes');
  const [isIngesting, setIsIngesting] = useState(false);

  // Manual Ingestion State
  const [manualTitle, setManualTitle] = useState('');
  const [manualType, setManualType] = useState<CIPEntityType>('album');
  const [manualDesc, setManualDesc] = useState('');
  const [manualImage, setManualImage] = useState('');

  // Graph Traversal State
  const [selectedCanonicalId, setSelectedCanonicalId] = useState<string>('');
  const [graphData, setGraphData] = useState<{ nodes: CIPCanonicalEntity[]; edges: CIPKnowledgeGraphEdge[] } | null>(null);

  // Edge Creation State
  const [edgeSourceId, setEdgeSourceId] = useState('');
  const [edgeTargetId, setEdgeTargetId] = useState('');
  const [edgeRelation, setEdgeRelation] = useState<CIPEdgeRelationType>('INFLUENCED_BY');

  // Job Executing State
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const statsRes = await api.getCIPStats();
      setStats(statsRes);

      const entitiesRes = await api.getCIPEntities({
        entity_type: selectedType !== 'all' ? (selectedType as CIPEntityType) : undefined,
        provider_source: selectedProvider !== 'all' ? (selectedProvider as CIPProviderSource) : undefined,
        min_quality: minQuality > 0 ? minQuality : undefined,
        query: searchQuery || undefined
      });
      setEntities(entitiesRes.entities);
      if (entitiesRes.entities.length > 0 && !selectedCanonicalId) {
        setSelectedCanonicalId(entitiesRes.entities[0].canonical_id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedType, selectedProvider, minQuality]);

  useEffect(() => {
    if (selectedCanonicalId && activeTab === 'graph') {
      api.traverseCIPGraph(selectedCanonicalId, 2).then(setGraphData).catch(console.error);
    }
  }, [selectedCanonicalId, activeTab]);

  const handleProviderIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingestQuery.trim()) return;
    setIsIngesting(true);
    try {
      const res = await api.ingestCIPProvider(ingestQuery, ingestProvider);
      setStatusMessage(`Successfully ingested ${res.count} canonical items from ${ingestProvider.toUpperCase()}!`);
      setIngestQuery('');
      loadData();
    } catch (err) {
      console.error(err);
      setStatusMessage('Ingestion error occurred.');
    } finally {
      setIsIngesting(false);
    }
  };

  const handleManualIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    try {
      await api.ingestCIPCanonical({
        title: manualTitle,
        entity_type: manualType,
        description: manualDesc,
        primary_image_url: manualImage || undefined,
        provider_source: 'editorial'
      });
      setStatusMessage(`Ingested canonical entity "${manualTitle}"!`);
      setManualTitle('');
      setManualDesc('');
      setManualImage('');
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateGraphEdge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edgeSourceId || !edgeTargetId) return;
    try {
      await api.addCIPGraphEdge(edgeSourceId, edgeTargetId, edgeRelation, 92);
      setStatusMessage(`Knowledge Graph edge created: ${edgeRelation}`);
      setEdgeSourceId('');
      setEdgeTargetId('');
      if (selectedCanonicalId) {
        api.traverseCIPGraph(selectedCanonicalId, 2).then(setGraphData).catch(console.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRunJob = async (jobType: 'broken_media_scan' | 'rescore_all' | 'deduplicate_all' | 'rebuild_graph') => {
    try {
      const res = await api.runCIPJob(jobType);
      setStatusMessage(`Job completed! Updated ${res.report.total_deduplicated} items with ${res.report.quality_pass_rate}% quality pass rate.`);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      {/* Header Banner */}
      <div className="border-b-4 border-[var(--ink)] pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-[var(--ink)] text-[var(--acid)] px-2.5 py-1 text-xs font-mono font-bold tracking-widest uppercase flex items-center gap-1.5 border border-[var(--ink)]">
              <Cpu size={14} />
              Platform Single Source of Truth
            </span>
            <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 text-xs font-mono font-bold uppercase flex items-center gap-1">
              <ShieldCheck size={12} />
              CIP Pipeline Operational
            </span>
          </div>
          <h1 className="font-display font-black text-4xl md:text-5xl tracking-tight text-[var(--ink)]">
            Content Intelligence Platform (CIP)
          </h1>
          <p className="font-editorial italic text-lg mt-1 text-[var(--ink-soft)]">
            Canonical data lifecycle, hybrid external providers, quality scoring matrices & knowledge graph.
          </p>
        </div>

        <button
          onClick={loadData}
          className="brutal-btn bg-white hover:bg-[var(--parchment-deep)] text-[var(--ink)] font-bold text-xs flex items-center gap-2 border-2 border-[var(--ink)] py-2 px-3 self-start md:self-auto shadow-[2px_2px_0_0_var(--ink)]"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Sync Canonical Data</span>
        </button>
      </div>

      {statusMessage && (
        <div className="mb-6 p-3 bg-[var(--acid)] text-[var(--ink)] font-mono text-xs font-bold border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] flex items-center justify-between">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="hover:opacity-70 font-bold">✕</button>
        </div>
      )}

      {/* CIP Stats Overview Grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="border-2 border-[var(--ink)] p-4 bg-white brutal-shadow">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-[var(--ink-mute)] mb-1">
              <span>Canonical Entities</span>
              <Database size={15} className="text-[var(--hyperpop)]" />
            </div>
            <div className="text-3xl font-mono font-black text-[var(--ink)]">
              {stats.total_canonical_entities}
            </div>
            <div className="text-[10px] font-mono text-gray-500 mt-1">
              {stats.entity_counts.album} Albums · {stats.entity_counts.artist} Artists
            </div>
          </div>

          <div className="border-2 border-[var(--ink)] p-4 bg-white brutal-shadow">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-[var(--ink-mute)] mb-1">
              <span>Average Quality Score</span>
              <Sparkles size={15} className="text-[var(--hyperpop)]" />
            </div>
            <div className="text-3xl font-mono font-black text-emerald-600">
              {stats.average_quality_score}%
            </div>
            <div className="text-[10px] font-mono text-gray-500 mt-1">
              6-Dimensional Quality Matrix
            </div>
          </div>

          <div className="border-2 border-[var(--ink)] p-4 bg-white brutal-shadow">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-[var(--ink-mute)] mb-1">
              <span>Knowledge Graph Edges</span>
              <GitCommit size={15} className="text-[var(--hyperpop)]" />
            </div>
            <div className="text-3xl font-mono font-black text-[var(--ink)]">
              {stats.graph_edges_count}
            </div>
            <div className="text-[10px] font-mono text-gray-500 mt-1">
              {stats.graph_nodes_count} Connected Graph Nodes
            </div>
          </div>

          <div className="border-2 border-[var(--ink)] p-4 bg-white brutal-shadow">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-[var(--ink-mute)] mb-1">
              <span>Broken Assets SLA</span>
              <AlertTriangle size={15} className="text-amber-600" />
            </div>
            <div className="text-3xl font-mono font-black text-emerald-700">
              {stats.broken_media_count} Defect
            </div>
            <div className="text-[10px] font-mono text-gray-500 mt-1">
              Automatic Image Health Scanner Active
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b-2 border-[var(--ink)] mb-8 overflow-x-auto">
        {[
          { id: 'catalog', label: 'Canonical Registry', icon: Database },
          { id: 'ingest', label: 'Hybrid Ingestion Pipeline', icon: Globe },
          { id: 'graph', label: 'Knowledge Graph Explorer', icon: GitCommit },
          { id: 'jobs', label: 'Operations & Jobs', icon: Activity }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-3 px-6 font-display font-bold text-sm tracking-wider uppercase border-t-2 border-x-2 -mb-0.5 transition-colors ${
                activeTab === tab.id
                  ? 'bg-white border-[var(--ink)] text-[var(--ink)] shadow-[0_-2px_0_0_var(--ink)]'
                  : 'bg-[var(--parchment)] border-transparent text-[var(--ink-mute)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Canonical Registry */}
      {activeTab === 'catalog' && (
        <div>
          {/* Filters Bar */}
          <div className="bg-white border-2 border-[var(--ink)] p-4 mb-6 brutal-shadow flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 border border-[var(--ink)] bg-[var(--parchment)] px-3 py-1.5 font-mono text-xs">
                <Sliders size={14} />
                <span className="font-bold uppercase">Type:</span>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="bg-transparent font-mono text-xs font-bold outline-none cursor-pointer"
                >
                  <option value="all">All Types</option>
                  <option value="album">Album Universes</option>
                  <option value="artist">Artists</option>
                  <option value="lore">Lore Archives</option>
                  <option value="theory">Theories</option>
                </select>
              </div>

              <div className="flex items-center gap-2 border border-[var(--ink)] bg-[var(--parchment)] px-3 py-1.5 font-mono text-xs">
                <Globe size={14} />
                <span className="font-bold uppercase">Source:</span>
                <select
                  value={selectedProvider}
                  onChange={(e) => setSelectedProvider(e.target.value)}
                  className="bg-transparent font-mono text-xs font-bold outline-none cursor-pointer"
                >
                  <option value="all">All Sources</option>
                  <option value="itunes">iTunes Search API</option>
                  <option value="musicbrainz">MusicBrainz</option>
                  <option value="editorial">Editorial Staff</option>
                  <option value="community">Community Submissions</option>
                </select>
              </div>

              <div className="flex items-center gap-2 border border-[var(--ink)] bg-[var(--parchment)] px-3 py-1.5 font-mono text-xs">
                <Sparkles size={14} />
                <span className="font-bold uppercase">Min Quality:</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={minQuality}
                  onChange={(e) => setMinQuality(parseInt(e.target.value, 10))}
                  className="w-20 accent-[var(--ink)] cursor-pointer"
                />
                <span className="font-mono font-bold text-[var(--hyperpop)]">{minQuality}%</span>
              </div>
            </div>

            <div className="flex items-center gap-2 border border-[var(--ink)] px-3 py-1.5 bg-white w-full md:w-64">
              <Search size={14} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search canonical registry..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                className="w-full text-xs font-mono outline-none bg-transparent"
              />
            </div>
          </div>

          {/* Canonical Entities Cards Matrix */}
          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <BrutalSkeleton.Card key={i} mediaAspect="video" lines={2} />
              ))}
            </div>
          ) : entities.length === 0 ? (
            <NoContent
              title="NO CIP CANONICAL ENTITIES"
              description={searchQuery ? `No canonical entities match query "${searchQuery}" in the CIP index.` : "No canonical entities in the CIP graph."}
              tag="GRAPH_UNMAPPED"
              actionLabel="Ingest Provider Entities"
              onAction={() => setActiveTab('ingest')}
              icon={SearchX}
              accentStyle="acid"
            />
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {entities.map((entity) => (
              <div
                key={entity.canonical_id}
                className="border-2 border-[var(--ink)] bg-white p-5 brutal-shadow flex flex-col justify-between hover:-translate-y-1 transition-transform"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-[var(--ink)] text-[var(--acid)] font-mono text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider">
                      {entity.entity_type}
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5">
                      Quality {entity.quality_scores.overall_cip_score}%
                    </span>
                  </div>

                  {entity.primary_image_url && (
                    <div className="aspect-video bg-black mb-3 border border-[var(--ink)] overflow-hidden">
                      <img src={entity.primary_image_url} alt={entity.title} className="w-full h-full object-cover" />
                    </div>
                  )}

                  <h3 className="font-display font-black text-xl text-[var(--ink)] mb-1 leading-tight">
                    {entity.title}
                  </h3>
                  {entity.subtitle && (
                    <p className="font-mono text-xs text-[var(--ink-mute)] mb-2 uppercase tracking-wider">
                      {entity.subtitle}
                    </p>
                  )}
                  {entity.description && (
                    <p className="font-editorial text-xs text-[var(--ink-soft)] mb-3 line-clamp-2">
                      {entity.description}
                    </p>
                  )}

                  {/* 6-Dimensional Quality Breakdown */}
                  <div className="bg-[var(--parchment)] p-3 border border-[var(--ink)]/30 font-mono text-[10px] space-y-1 mb-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Completeness:</span>
                      <span className="font-bold">{entity.quality_scores.metadata_completeness}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Artwork Quality:</span>
                      <span className="font-bold">{entity.quality_scores.artwork_quality}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Relationship Confidence:</span>
                      <span className="font-bold">{entity.quality_scores.relationship_confidence}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Freshness SLA:</span>
                      <span className="font-bold">{entity.quality_scores.freshness_score}%</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--ink)]/20 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[var(--ink-mute)]">Src: {entity.provider_source.toUpperCase()}</span>
                  <button
                    onClick={() => {
                      setSelectedCanonicalId(entity.canonical_id);
                      setActiveTab('graph');
                    }}
                    className="font-bold text-[var(--hyperpop)] hover:underline uppercase flex items-center gap-1"
                  >
                    <span>View Graph</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* Tab 2: Hybrid Ingestion Pipeline */}
      {activeTab === 'ingest' && (
        <div className="grid md:grid-cols-2 gap-8">
          {/* Automated Ingestion Form */}
          <div className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow">
            <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)] mb-2 flex items-center gap-2">
              <Globe size={20} className="text-[var(--hyperpop)]" />
              <span>External Provider Ingest</span>
            </h3>
            <p className="font-editorial italic text-sm text-[var(--ink-soft)] mb-6">
              Search & ingest live metadata from iTunes Search API, MusicBrainz, Discogs, or Last.fm.
            </p>

            <form onSubmit={handleProviderIngest} className="space-y-4">
              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1 text-[var(--ink)]">
                  Select Data Provider Source
                </label>
                <select
                  value={ingestProvider}
                  onChange={(e) => setIngestProvider(e.target.value as CIPProviderSource)}
                  className="w-full p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)] font-mono text-xs font-bold outline-none"
                >
                  <option value="itunes">iTunes Search API (Live Catalog Search)</option>
                  <option value="musicbrainz">MusicBrainz (Open Music Encyclopedia)</option>
                  <option value="discogs">Discogs (Vinyl & Physical Archives)</option>
                  <option value="lastfm">Last.fm (Scrobble & Tag Intelligence)</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1 text-[var(--ink)]">
                  Search Query / Artist / Album Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Frank Ocean, Radiohead, Burial..."
                  value={ingestQuery}
                  onChange={(e) => setIngestQuery(e.target.value)}
                  className="w-full p-2.5 border-2 border-[var(--ink)] font-mono text-xs outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isIngesting}
                className="w-full brutal-btn bg-[var(--ink)] text-[var(--parchment)] py-3 font-bold text-xs uppercase flex items-center justify-center gap-2"
              >
                {isIngesting ? <RefreshCw size={15} className="animate-spin" /> : <Plus size={15} />}
                <span>{isIngesting ? 'Ingesting Metadata...' : 'Run Pipeline Ingestion'}</span>
              </button>
            </form>
          </div>

          {/* Manual / Editorial Ingestion Form */}
          <div className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow">
            <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)] mb-2 flex items-center gap-2">
              <FileText size={20} className="text-[var(--hyperpop)]" />
              <span>Editorial / Community Ingest</span>
            </h3>
            <p className="font-editorial italic text-sm text-[var(--ink-soft)] mb-6">
              Create a verified Unmapped canonical entity manually with custom universe attributes.
            </p>

            <form onSubmit={handleManualIngest} className="space-y-4">
              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1 text-[var(--ink)]">
                  Entity Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Untrue Universe, Blonde Chronology"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  className="w-full p-2.5 border-2 border-[var(--ink)] font-mono text-xs outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1 text-[var(--ink)]">
                  Entity Type
                </label>
                <select
                  value={manualType}
                  onChange={(e) => setManualType(e.target.value as CIPEntityType)}
                  className="w-full p-2.5 bg-[var(--parchment)] border-2 border-[var(--ink)] font-mono text-xs font-bold outline-none"
                >
                  <option value="album">Album Universe</option>
                  <option value="artist">Artist</option>
                  <option value="lore">Lore Entry</option>
                  <option value="theory">Theory</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1 text-[var(--ink)]">
                  Description / Universe Summary
                </label>
                <textarea
                  placeholder="Describe the canonical story, theme, or lore connection..."
                  value={manualDesc}
                  onChange={(e) => setManualDesc(e.target.value)}
                  className="w-full p-2.5 border-2 border-[var(--ink)] font-mono text-xs outline-none h-20"
                />
              </div>

              <button
                type="submit"
                className="w-full brutal-btn bg-[var(--acid)] text-[var(--ink)] py-3 font-bold text-xs uppercase flex items-center justify-center gap-2"
              >
                <Plus size={15} />
                <span>Publish Canonical Entity</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 3: Knowledge Graph Explorer */}
      {activeTab === 'graph' && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-[var(--ink)] p-6 brutal-shadow">
            <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)] mb-2 flex items-center gap-2">
              <GitCommit size={20} className="text-[var(--hyperpop)]" />
              <span>Knowledge Graph Adjacency Explorer</span>
            </h3>
            <p className="font-editorial italic text-sm text-[var(--ink-soft)] mb-4">
              Explore 2-hop connected entities, sonic influence, sampling lineage, and lore relationships.
            </p>

            <div className="flex items-center gap-3 mb-6">
              <label className="font-mono text-xs font-bold uppercase">Select Root Node:</label>
              <select
                value={selectedCanonicalId}
                onChange={(e) => setSelectedCanonicalId(e.target.value)}
                className="p-2 border-2 border-[var(--ink)] font-mono text-xs font-bold bg-[var(--parchment)] outline-none"
              >
                {entities.map((e) => (
                  <option key={e.canonical_id} value={e.canonical_id}>
                    {e.title} ({e.entity_type.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {graphData && (
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-mono text-xs font-bold uppercase text-[var(--ink-mute)] mb-3">
                    Connected Graph Nodes ({graphData.nodes.length})
                  </h4>
                  <div className="space-y-3">
                    {graphData.nodes.map((node) => (
                      <div
                        key={node.canonical_id}
                        className="p-3 border border-[var(--ink)] bg-[var(--parchment)] flex items-center justify-between"
                      >
                        <div>
                          <div className="font-display font-bold text-sm text-[var(--ink)]">{node.title}</div>
                          <div className="font-mono text-[10px] text-gray-500 uppercase">{node.entity_type}</div>
                        </div>
                        <span className="font-mono text-xs font-bold text-emerald-700">
                          {node.quality_scores.overall_cip_score}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-mono text-xs font-bold uppercase text-[var(--ink-mute)] mb-3">
                    Relationship Edges ({graphData.edges.length})
                  </h4>
                  <div className="space-y-3">
                    {graphData.edges.map((edge) => (
                      <div key={edge.id} className="p-3 border border-[var(--ink)] bg-white font-mono text-xs space-y-1">
                        <div className="flex justify-between font-bold text-[var(--hyperpop)] uppercase">
                          <span>{edge.relation_type}</span>
                          <span>{edge.confidence}% Confidence</span>
                        </div>
                        <div className="text-[10px] text-gray-500">
                          {edge.source_id} → {edge.target_id}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Add Edge Form */}
          <div className="bg-white border-2 border-[var(--ink)] p-6 brutal-shadow">
            <h4 className="font-display font-bold text-lg uppercase text-[var(--ink)] mb-4">
              Connect 2 Canonical Entities with Semantic Edge
            </h4>
            <form onSubmit={handleCreateGraphEdge} className="grid md:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1">Source Node</label>
                <select
                  value={edgeSourceId}
                  onChange={(e) => setEdgeSourceId(e.target.value)}
                  className="w-full p-2 border border-[var(--ink)] font-mono text-xs"
                >
                  <option value="">Select Source...</option>
                  {entities.map((e) => (
                    <option key={e.canonical_id} value={e.canonical_id}>{e.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1">Target Node</label>
                <select
                  value={edgeTargetId}
                  onChange={(e) => setEdgeTargetId(e.target.value)}
                  className="w-full p-2 border border-[var(--ink)] font-mono text-xs"
                >
                  <option value="">Select Target...</option>
                  {entities.map((e) => (
                    <option key={e.canonical_id} value={e.canonical_id}>{e.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1">Relation Type</label>
                <select
                  value={edgeRelation}
                  onChange={(e) => setEdgeRelation(e.target.value as CIPEdgeRelationType)}
                  className="w-full p-2 border border-[var(--ink)] font-mono text-xs font-bold"
                >
                  <option value="INFLUENCED_BY">INFLUENCED_BY</option>
                  <option value="SAMPLES">SAMPLES</option>
                  <option value="PRODUCED_BY">PRODUCED_BY</option>
                  <option value="EXPANDS_LORE">EXPANDS_LORE</option>
                  <option value="MOOD_MATCH">MOOD_MATCH</option>
                  <option value="MEMBER_OF">MEMBER_OF</option>
                </select>
              </div>

              <button
                type="submit"
                className="brutal-btn bg-[var(--ink)] text-[var(--parchment)] p-2.5 font-bold text-xs uppercase"
              >
                Create Edge
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 4: Automated Operations & Background Jobs */}
      {activeTab === 'jobs' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow">
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)] mb-2 flex items-center gap-2">
              <Activity size={18} className="text-green-600" />
              <span>Broken Media Scanner</span>
            </h3>
            <p className="font-editorial italic text-xs text-[var(--ink-soft)] mb-4">
              Scans all canonical entity artwork URLs for 404 defects, replaces broken assets, and recalculates quality SLAs.
            </p>
            <button
              onClick={() => handleRunJob('broken_media_scan')}
              className="brutal-btn bg-[var(--ink)] text-white py-2 px-4 font-bold text-xs uppercase"
            >
              Run Broken Media Audit
            </button>
          </div>

          <div className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow">
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)] mb-2 flex items-center gap-2">
              <Sparkles size={18} className="text-[var(--hyperpop)]" />
              <span>Automated Re-Scoring Engine</span>
            </h3>
            <p className="font-editorial italic text-xs text-[var(--ink-soft)] mb-4">
              Re-evaluates completeness, artwork quality, freshness SLAs, and community trust across the entire registry.
            </p>
            <button
              onClick={() => handleRunJob('rescore_all')}
              className="brutal-btn bg-[var(--acid)] text-[var(--ink)] py-2 px-4 font-bold text-xs uppercase"
            >
              Recalculate Quality Matrix
            </button>
          </div>

          <div className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow">
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)] mb-2 flex items-center gap-2">
              <Layers size={18} className="text-blue-600" />
              <span>Deduplication & Entity Merger</span>
            </h3>
            <p className="font-editorial italic text-xs text-[var(--ink-soft)] mb-4">
              Fuzzy matches title, artist, and ISRC identifiers to collapse duplicates into a single canonical entity.
            </p>
            <button
              onClick={() => handleRunJob('deduplicate_all')}
              className="brutal-btn bg-white text-[var(--ink)] border-2 border-[var(--ink)] py-2 px-4 font-bold text-xs uppercase"
            >
              Run Deduplication Pipeline
            </button>
          </div>

          <div className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow">
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)] mb-2 flex items-center gap-2">
              <GitCommit size={18} className="text-[var(--hyperpop)]" />
              <span>Knowledge Graph Rebuilder</span>
            </h3>
            <p className="font-editorial italic text-xs text-[var(--ink-soft)] mb-4">
              Re-generates semantic graph edges between albums, artists, lore entries, and felt states.
            </p>
            <button
              onClick={() => handleRunJob('rebuild_graph')}
              className="brutal-btn bg-[var(--ink)] text-[var(--acid)] py-2 px-4 font-bold text-xs uppercase"
            >
              Rebuild Knowledge Graph
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
