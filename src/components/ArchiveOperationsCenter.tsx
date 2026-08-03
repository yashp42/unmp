import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { ShieldCheck, Database, Layers, CheckCircle2, AlertTriangle, AlertCircle, RefreshCw, Zap, BookOpen, GitFork, Compass, Award, BarChart3, Users, Link2 } from 'lucide-react';

export const ArchiveOperationsCenter: React.FC = () => {
  const [auditData, setAuditData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [executingProgram, setExecutingProgram] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);

  useEffect(() => {
    fetchAuditData();
  }, []);

  const fetchAuditData = async () => {
    setLoading(true);
    try {
      const data = await api.getArchiveAudit();
      if (data) {
        setAuditData(data);
        if (data.entityCompletenessList?.length > 0 && !selectedEntityId) {
          setSelectedEntityId(data.entityCompletenessList[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load archive audit:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunProgram = async (programId: string) => {
    setExecutingProgram(programId);
    setStatusMessage(`Running systematic acquisition pipeline for ${programId}…`);
    try {
      const res = await api.executeAcquisitionJob(programId);
      setStatusMessage(res.message || 'Acquisition batch successfully ingested!');
      await fetchAuditData();
    } catch (err: any) {
      setStatusMessage(`Acquisition Error: ${err.message || 'Job execution failed'}`);
    } finally {
      setExecutingProgram(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center font-mono text-sm text-[var(--ink-soft)] bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0px_0px_var(--ink)]">
        <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-[#1DB954]" />
        Auditing Archive Across 6 Operating Boards & Knowledge Domains…
      </div>
    );
  }

  const {
    summary,
    relationshipQualityMetrics,
    domainCoverage,
    archivePrograms,
    entityCompletenessList,
    trustBreakdown,
    discoveryMetrics,
    operatingBoards
  } = auditData || {};

  const selectedEntity = entityCompletenessList?.find((e: any) => e.id === selectedEntityId) || entityCompletenessList?.[0];

  return (
    <div className="space-y-8 font-mono">
      {/* Header Banner */}
      <div className="brutal-card bg-[var(--ink)] text-[var(--parchment)] p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <span className="tag-chip bg-[#1DB954] text-black font-black mb-2 inline-block uppercase">
            TRACK E — OPERATIONAL REVIEW BOARD
          </span>
          <h2 className="font-display font-black text-2xl md:text-4xl uppercase tracking-tight text-white mt-1">
            Archive Institutional Dashboard
          </h2>
          <p className="font-editorial text-base italic text-gray-300 mt-1 max-w-3xl leading-relaxed">
            Measuring cultural archive depth, relationship quality, domain coverage, primary source evidence, and user exploration curiosity across 6 permanent operational boards.
          </p>
        </div>

        <button
          onClick={fetchAuditData}
          className="brutal-btn accent font-bold text-xs uppercase shrink-0 min-h-[40px]"
        >
          <span>Execute Archive Audit</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-4 bg-[#CCFF00] border-2 border-[var(--ink)] font-bold text-xs text-black shadow-[4px_4px_0px_0px_var(--ink)] flex items-center justify-between">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="underline text-xs">Dismiss</button>
        </div>
      )}

      {/* 6 Operating Boards Overview */}
      <div className="brutal-card p-6 bg-white space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <span className="tag-chip font-bold uppercase">INSTITUTIONAL OPERATING BOARDS</span>
          <span className="meta text-xs uppercase">Overall Archive Score: <strong className="text-[#1DB954] font-black">{summary?.overallCompletenessScore}%</strong></span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {operatingBoards?.map((board: any) => (
            <div key={board.code} className="border-2 border-[var(--ink)] p-4 bg-[var(--parchment)] space-y-2 shadow-[3px_3px_0px_0px_var(--ink)]">
              <div className="flex items-center justify-between">
                <span className="font-display font-black text-xs uppercase text-[var(--ink)] flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 bg-[var(--ink)] text-white text-[10px]">{board.code}</span>
                  <span>{board.boardName}</span>
                </span>
                <span className="font-mono font-bold text-xs text-[#1DB954]">{board.healthScore}%</span>
              </div>
              <p className="font-editorial text-xs italic text-[var(--ink-soft)] leading-snug">
                {board.focus}
              </p>
              <div className="pt-2 border-t border-[var(--ink)]/20 text-[10px] text-[var(--ink-mute)]">
                <strong className="text-[var(--ink)] uppercase">Priority:</strong> {board.priorityDirective}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Knowledge Domain Coverage */}
      <div className="brutal-card p-6 bg-white space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <span className="tag-chip bg-blue-600 text-white font-bold mb-1 inline-block uppercase">KNOWLEDGE DOMAINS</span>
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)]">
              Structured Domain Audit
            </h3>
          </div>
          <span className="meta text-xs text-[var(--ink-soft)] font-editorial italic">
            Organized around permanent cultural knowledge domains rather than superficial genres.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {domainCoverage?.map((dom: any) => (
            <div key={dom.domain} className="border-2 border-[var(--ink)] p-4 bg-white space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-display font-black text-base uppercase text-[var(--ink)]">{dom.domain}</h4>
                  <span className="text-[10px] text-[var(--ink-mute)] uppercase">{dom.totalEntitiesCount} Entities Cataloged</span>
                </div>
                <span className="font-display font-black text-xl text-[#0055FF]">{dom.completenessPercentage}%</span>
              </div>

              <div className="w-full bg-gray-200 h-2 border border-[var(--ink)] overflow-hidden">
                <div className="bg-[#0055FF] h-full" style={{ width: `${dom.completenessPercentage}%` }} />
              </div>

              <div className="flex flex-wrap gap-1 pt-1">
                {dom.subdomains?.map((sub: string) => (
                  <span key={sub} className="text-[10px] px-1.5 py-0.5 border border-[var(--ink)] bg-[var(--parchment)]">
                    {sub}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Relationship Quality Weighting (Replacing Raw Density) */}
      <div className="brutal-card p-6 bg-white space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <span className="tag-chip bg-purple-600 text-white font-bold mb-1 inline-block uppercase">GRAPH CONNECTIVITY</span>
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)]">
              Weighted Relationship Quality Index
            </h3>
          </div>
          <span className="meta text-xs text-[var(--ink-soft)] font-editorial italic">
            Weighted by semantic depth (Sample lineage=10, Influence=9, Producer=7) rather than gameable raw edge counts.
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {relationshipQualityMetrics?.map((rq: any) => (
            <div key={rq.relationshipType} className="border-2 border-[var(--ink)] p-3 bg-[var(--parchment)] space-y-1">
              <span className="text-[10px] font-bold uppercase text-[var(--ink-mute)] block truncate">{rq.relationshipType}</span>
              <div className="font-display font-black text-xl text-[var(--ink)]">{rq.count} <span className="text-xs text-[var(--hyperpop)]">Edges</span></div>
              <div className="text-[10px] text-[var(--ink-soft)] font-mono">
                Weight: <strong>{rq.weight}x</strong> | Score: <strong>{rq.weightedScore}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Archive Programs with ROI */}
      <div className="brutal-card p-6 bg-white space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <span className="tag-chip bg-[#FF1493] text-white font-bold mb-1 inline-block uppercase">ACQUISITION BOARD</span>
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)]">
              Historical Archive Programs & Acquisition ROI
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {archivePrograms?.map((prog: any) => (
            <div key={prog.programId} className="border-2 border-[var(--ink)] p-4 bg-[var(--parchment)] space-y-3 shadow-[3px_3px_0px_0px_var(--ink)]">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-black text-sm uppercase text-[var(--ink)]">{prog.name}</h4>
                <span className={`text-[10px] font-bold px-2 py-0.5 border border-[var(--ink)] uppercase ${
                  prog.status === 'active' ? 'bg-[#CCFF00] text-black' : 'bg-gray-200 text-gray-700'
                }`}>
                  {prog.status}
                </span>
              </div>

              <p className="font-editorial text-xs italic text-[var(--ink-soft)] leading-snug">
                {prog.ecosystemFocus}
              </p>

              <div className="grid grid-cols-3 gap-2 text-[10px] bg-white p-2 border border-[var(--ink)] font-mono">
                <div>Archive Val: <strong className="text-[var(--hyperpop)]">{prog.archiveValue}</strong></div>
                <div>User Val: <strong className="text-[#0055FF]">{prog.userExplorationValue}</strong></div>
                <div>Editorial Val: <strong className="text-[#1DB954]">{prog.editorialValue}</strong></div>
              </div>

              <button
                onClick={() => handleRunProgram(prog.programId)}
                disabled={executingProgram === prog.programId}
                className="brutal-btn brutal-btn-sm acid w-full justify-center text-xs font-bold uppercase mt-2 min-h-[36px]"
              >
                {executingProgram === prog.programId ? (
                  <span>Ingesting Ecosystem…</span>
                ) : (
                  <span>Execute Acquisition Program</span>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Immediate Addition: Entity-Level Archive Completeness Dashboard */}
      <div className="brutal-card p-6 bg-white space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <span className="tag-chip bg-[#1DB954] text-black font-bold mb-1 inline-block uppercase">ENTITY SCORECARD</span>
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)]">
              Entity Archive Completeness Dashboard
            </h3>
          </div>
          <span className="meta text-xs text-[var(--ink-soft)] font-editorial italic">
            Granular breakdown of attribute depth for every cataloged record.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Entity List Selector */}
          <div className="space-y-2 max-h-[360px] overflow-y-auto border-2 border-[var(--ink)] p-2 bg-[var(--parchment)]">
            <span className="text-[10px] uppercase font-bold text-[var(--ink-mute)] px-2 block">Catalog Entities</span>
            {entityCompletenessList?.map((ent: any) => (
              <button
                key={ent.id}
                onClick={() => setSelectedEntityId(ent.id)}
                className={`w-full text-left p-2.5 border border-[var(--ink)] text-xs font-bold flex items-center justify-between transition-colors ${
                  selectedEntityId === ent.id ? 'bg-[var(--ink)] text-white' : 'bg-white text-[var(--ink)] hover:bg-gray-100'
                }`}
              >
                <span className="truncate">{ent.nameOrTitle}</span>
                <span className={`px-1.5 py-0.5 text-[10px] border ${
                  selectedEntityId === ent.id ? 'border-white text-white' : 'border-[var(--ink)] text-black bg-[#CCFF00]'
                }`}>
                  {ent.overallScore}%
                </span>
              </button>
            ))}
          </div>

          {/* Granular Breakdown Panel */}
          {selectedEntity && (
            <div className="lg:col-span-2 border-2 border-[var(--ink)] p-5 bg-white space-y-4">
              <div className="flex justify-between items-start border-b border-[var(--ink)] pb-3">
                <div>
                  <h4 className="font-display font-black text-xl uppercase text-[var(--ink)]">{selectedEntity.nameOrTitle}</h4>
                  <span className="text-xs text-[var(--ink-mute)] uppercase">Type: {selectedEntity.type}</span>
                </div>
                <div className="text-right">
                  <div className="font-display font-black text-3xl text-[#1DB954]">{selectedEntity.overallScore}%</div>
                  <span className="text-[10px] uppercase text-[var(--ink-mute)]">Completeness Score</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                {Object.entries(selectedEntity.breakdown || {}).map(([attr, val]: [string, any]) => (
                  <div key={attr} className="p-2.5 border border-[var(--ink)] bg-[var(--parchment)] space-y-1">
                    <div className="flex justify-between text-[11px] capitalize">
                      <span className="font-bold">{attr.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="font-mono font-bold">{val}%</span>
                    </div>
                    <div className="w-full bg-gray-200 h-1.5 border border-[var(--ink)] overflow-hidden">
                      <div className="bg-[var(--hyperpop)] h-full" style={{ width: `${val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Discovery Review Board Metrics */}
      <div className="brutal-card p-6 bg-white space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <span className="tag-chip bg-emerald-600 text-white font-bold mb-1 inline-block uppercase">BOARD F — DISCOVERY REVIEW</span>
            <h3 className="font-display font-black text-xl uppercase text-[var(--ink)]">
              Curiosity & Exploration Behavior Audit
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 border-2 border-[var(--ink)] bg-[var(--parchment)] space-y-1">
            <span className="text-[10px] text-[var(--ink-mute)] uppercase block">Story Path Explorations</span>
            <div className="font-display font-black text-3xl text-[var(--ink)]">{discoveryMetrics?.totalStoryPathExplorations}</div>
            <p className="text-[10px] text-[var(--ink-soft)]">Total guided curiosity paths traversed.</p>
          </div>

          <div className="p-4 border-2 border-[var(--ink)] bg-[var(--parchment)] space-y-1">
            <span className="text-[10px] text-[var(--ink-mute)] uppercase block">Average Session Exploration Depth</span>
            <div className="font-display font-black text-3xl text-[#0055FF]">{discoveryMetrics?.averageExplorationDepth} <span className="text-sm text-black font-normal">Steps</span></div>
            <p className="text-[10px] text-[var(--ink-soft)]">Deep exploration chain step average.</p>
          </div>

          <div className="p-4 border-2 border-[var(--ink)] bg-[var(--parchment)] space-y-1">
            <span className="text-[10px] text-[var(--ink-mute)] uppercase block">Relationship Curiosity Conversion</span>
            <div className="font-display font-black text-3xl text-[#1DB954]">{discoveryMetrics?.relationshipCuriosityConversion}%</div>
            <p className="text-[10px] text-[var(--ink-soft)]">Visitors expanding graph edges.</p>
          </div>
        </div>

        <div className="p-4 border-2 border-[var(--ink)] bg-white space-y-2">
          <span className="font-display font-bold text-xs uppercase text-[var(--ink)] block">Most Explored Guided Knowledge Paths</span>
          <div className="space-y-1.5 text-xs font-editorial italic">
            {discoveryMetrics?.mostExploredPaths?.map((path: string, i: number) => (
              <div key={i} className="p-2 border border-[var(--ink)] bg-[var(--parchment)] flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold bg-[var(--ink)] text-[var(--parchment)] px-1.5 py-0.5">
                  PATH {String(i + 1).padStart(2, '0')}
                </span>
                <span>{path}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
