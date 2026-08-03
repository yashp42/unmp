import React, { useState, useEffect } from 'react';
import { ConnectionEdge, Artist, Album, Track } from '../types';
import { api } from '../lib/api';

export const VisualGraphEditor: React.FC = () => {
  const [edges, setEdges] = useState<ConnectionEdge[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form State for New Edge
  const [sourceId, setSourceId] = useState<string>('');
  const [relationType, setRelationType] = useState<string>('SAMPLES');
  const [targetId, setTargetId] = useState<string>('');
  const [weight, setWeight] = useState<number>(85);
  const [description, setDescription] = useState<string>('');
  const [citationQuote, setCitationQuote] = useState<string>('');
  const [citationSource, setCitationSource] = useState<string>('');

  useEffect(() => {
    loadGraphData();
  }, []);

  const loadGraphData = async () => {
    setLoading(true);
    try {
      const [graphData, artList, albList, trkList] = await Promise.all([
        api.getGraph(),
        api.getArtists(),
        api.getAlbums(),
        api.getTracks()
      ]);
      setEdges(graphData.edges || []);
      setArtists(artList || []);
      setAlbums(albList || []);
      setTracks(trkList || []);

      if (artList.length > 0) setSourceId(artList[0].id);
      if (trkList.length > 0) setTargetId(trkList[0].id);
    } catch (err) {
      console.error('Failed to load graph data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEdge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceId || !targetId) {
      setMessage({ type: 'error', text: 'Please select both source and target entities.' });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const newEdge = await api.createEdge({
        source: sourceId,
        target: targetId,
        type: relationType,
        label: relationType.toLowerCase(),
        description: description || `Explicit relationship: ${sourceId} -> ${relationType} -> ${targetId}`,
        weight: weight / 100
      });

      // If citation information was supplied, attach citation
      if (citationQuote.trim()) {
        await api.createCitation({
          title: `Evidence for ${relationType} (${sourceId} -> ${targetId})`,
          source_type: 'interview',
          author_or_publisher: citationSource || 'Curator Analysis',
          excerpt_quote: citationQuote,
          verified: true,
          entity_type: 'edge',
          entity_id: newEdge.id
        });
      }

      setMessage({ type: 'success', text: 'Typed relationship edge added to Knowledge Graph!' });
      setDescription('');
      setCitationQuote('');
      setCitationSource('');
      await loadGraphData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to save edge' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEdge = async (id: string) => {
    try {
      await api.deleteEdge(id);
      setEdges((prev) => prev.filter((e) => e.id !== id));
      setMessage({ type: 'success', text: 'Relationship edge removed from graph.' });
    } catch (err) {
      console.error('Delete edge failed:', err);
    }
  };

  // Combine all entities for source/target pickers
  const allEntities = [
    ...artists.map((a) => ({ id: a.id, name: `${a.name} (Artist)`, category: 'Artist' })),
    ...albums.map((al) => ({ id: al.id, name: `${al.title} by ${al.artist_name} (Album)`, category: 'Album' })),
    ...tracks.map((t) => ({ id: t.id, name: `${t.title} by ${t.artist_name} (Track)`, category: 'Track' }))
  ];

  return (
    <div className="space-y-6">
      {/* Title Card */}
      <div className="brutal-card-static p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-[var(--ink)]">
              VISUAL RELATIONSHIP EDGE BUILDER
            </h2>
            <span className="tag-chip">
              NO JSON REQUIRED
            </span>
          </div>
          <p className="font-editorial text-base italic text-[var(--ink-soft)] mt-1">
            Construct explicit typed relationships between artists, albums, tracks, samples, and producers with citations.
          </p>
        </div>
        <button
          onClick={loadGraphData}
          className="brutal-btn sm invert"
        >
          {loading ? 'REFRESHING...' : 'REFRESH GRAPH STATE'}
        </button>
      </div>

      {message && (
        <div
          className={`p-4 border-2 border-[var(--ink)] font-mono text-xs font-bold flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-white text-[var(--ink)]'
              : 'bg-[var(--accent-crimson)] text-white'
          }`}
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="underline uppercase">
            DISMISS
          </button>
        </div>
      )}

      {/* Visual Edge Creation Form */}
      <form onSubmit={handleCreateEdge} className="brutal-card-static p-6 space-y-6">
        <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">
          WIRE NEW TYPED CONNECTION
        </h3>

        {/* Visual Wiring Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 bg-[var(--parchment)] border-2 border-[var(--ink)]">
          {/* Source Select */}
          <div className="space-y-2">
            <label className="meta-ink">1. SOURCE ENTITY</label>
            <select
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className="brutal-input font-mono text-xs"
            >
              {allEntities.map((ent) => (
                <option key={`src-${ent.id}`} value={ent.id}>
                  {ent.name}
                </option>
              ))}
            </select>
          </div>

          {/* Relation Type Select */}
          <div className="space-y-2">
            <label className="meta-ink">2. EXPLICIT RELATION TYPE</label>
            <select
              value={relationType}
              onChange={(e) => setRelationType(e.target.value)}
              className="brutal-input font-mono text-xs font-bold uppercase"
            >
              <option value="SAMPLES">SAMPLES →</option>
              <option value="PRODUCED_BY">PRODUCED_BY →</option>
              <option value="INFLUENCED">INFLUENCED →</option>
              <option value="REFERENCES">REFERENCES →</option>
              <option value="RELEASED_ON">RELEASED_ON →</option>
              <option value="MEMBER_OF">MEMBER_OF →</option>
              <option value="COLLABORATED_WITH">COLLABORATED_WITH →</option>
            </select>
          </div>

          {/* Target Select */}
          <div className="space-y-2">
            <label className="meta-ink">3. TARGET ENTITY</label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="brutal-input font-mono text-xs"
            >
              {allEntities.map((ent) => (
                <option key={`tgt-${ent.id}`} value={ent.id}>
                  {ent.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Details & Confidence Slider */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="meta-ink">RELATIONSHIP SUMMARY / NOTES</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Chopped accordion sample pitched down 2 semitones"
              className="brutal-input font-mono text-xs"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="meta-ink">EDGE CONFIDENCE SCORE</span>
              <span className="font-mono text-xs font-bold text-[var(--ink)]">{weight}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              className="w-full accent-[var(--ink)] cursor-pointer"
            />
          </div>
        </div>

        {/* Citation Attachment Box */}
        <div className="p-4 bg-[var(--parchment)] border-2 border-[var(--ink)] space-y-3">
          <div className="meta-ink">
            ATTACH EVIDENCE CITATION (OPTIONAL)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={citationQuote}
              onChange={(e) => setCitationQuote(e.target.value)}
              placeholder="Direct quote or source quote..."
              className="brutal-input font-editorial text-body-lg italic"
            />
            <input
              type="text"
              value={citationSource}
              onChange={(e) => setCitationSource(e.target.value)}
              placeholder="Publisher / Interview Title (e.g., RBMA Lecture)"
              className="brutal-input font-mono text-xs"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="brutal-btn sm"
          >
            {saving ? 'WIRING EDGE...' : 'SAVE RELATIONSHIP EDGE'}
          </button>
        </div>
      </form>

      {/* Existing Edge List Table */}
      <div className="brutal-card-static p-6 space-y-4">
        <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">
          ACTIVE KNOWLEDGE GRAPH EDGES ({edges.length})
        </h3>

        <div className="overflow-x-auto">
          <table className="editorial-table">
            <thead>
              <tr>
                <th>SOURCE ENTITY</th>
                <th>TYPE</th>
                <th>TARGET ENTITY</th>
                <th>CONFIDENCE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {edges.map((e) => (
                <tr key={e.id}>
                  <td className="font-bold">{e.source}</td>
                  <td>
                    <span className="tag-chip font-bold">
                      {e.type}
                    </span>
                  </td>
                  <td className="font-bold">{e.target}</td>
                  <td className="font-mono text-xs">
                    {Math.round((e.weight || 0.8) * 100)}%
                  </td>
                  <td>
                    <button
                      onClick={() => handleDeleteEdge(e.id)}
                      className="brutal-btn sm danger"
                      title="Delete Edge"
                    >
                      DELETE
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
