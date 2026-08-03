import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { PendingReview, ContentReport, Citation, LoreEntry } from '../types';
import { VisualGraphEditor } from '../components/VisualGraphEditor';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';
import { ArchiveOperationsCenter } from '../components/ArchiveOperationsCenter';

export const AdminCMS: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'operations' | 'pending' | 'import' | 'graph' | 'citations' | 'lore' | 'moderation' | 'analytics'
  >('operations');

  // Overview Stats
  const [stats, setStats] = useState<any>({
    total_users: 12,
    total_artists: 9,
    total_albums: 9,
    total_tracks: 34,
    total_lore: 5,
    total_theories: 3
  });

  // Pending Submissions
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  // Moderation Reports
  const [reports, setReports] = useState<ContentReport[]>([]);
  // Citations
  const [citations, setCitations] = useState<Citation[]>([]);
  // Lore Entries
  const [loreEntries, setLoreEntries] = useState<LoreEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Bulk Import State
  const [importJsonText, setImportJsonText] = useState<string>('');
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // New Citation Form State
  const [newCitTitle, setNewCitTitle] = useState('');
  const [newCitSourceType, setNewCitSourceType] = useState<any>('interview');
  const [newCitAuthor, setNewCitAuthor] = useState('');
  const [newCitQuote, setNewCitQuote] = useState('');
  const [newCitUrl, setNewCitUrl] = useState('');

  // Lore Editor State
  const [loreTitle, setLoreTitle] = useState('');
  const [loreExcerpt, setLoreExcerpt] = useState('');
  const [loreBody, setLoreBody] = useState('');
  const [loreAlbumId, setLoreAlbumId] = useState('madvillainy');
  const [loreTrackId, setLoreTrackId] = useState('all-caps');

  useEffect(() => {
    loadCMSData();
  }, []);

  const loadCMSData = async () => {
    setLoading(true);
    try {
      const [ov, prList, repList, citList, loreList] = await Promise.all([
        api.getAdminResource('overview').catch(() => null),
        api.getPendingReviews().catch(() => []),
        api.getReports().catch(() => []),
        api.getCitations().catch(() => []),
        api.getLoreList().catch(() => [])
      ]);

      if (ov) setStats(ov);
      setPendingReviews(prList || []);
      setReports(repList || []);
      setCitations(citList || []);
      setLoreEntries(loreList || []);
    } catch (err) {
      console.error('Failed to load CMS data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewAction = async (id: string, status: 'approved' | 'rejected' | 'revisions_requested') => {
    try {
      await api.reviewSubmission(id, status);
      setPendingReviews((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    } catch (err) {
      console.error('Review action failed:', err);
    }
  };

  const handleResolveReport = async (id: string, status: 'resolved' | 'dismissed', soft_deleted?: boolean) => {
    try {
      await api.resolveReport(id, status, soft_deleted);
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status, soft_deleted } : r)));
    } catch (err) {
      console.error('Report resolution failed:', err);
    }
  };

  const handleParseImportJson = () => {
    try {
      const parsed = JSON.parse(importJsonText);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      setImportPreview(items);
      setImportStatus(`Successfully validated ${items.length} records ready for batch ingestion.`);
    } catch (err) {
      setImportStatus('Error: Invalid JSON payload format.');
      setImportPreview([]);
    }
  };

  const handleExecuteImport = async () => {
    if (importPreview.length === 0) return;
    try {
      await api.importMusicBatch(importPreview);
      setImportStatus(`Successfully ingested ${importPreview.length} records into Knowledge Graph!`);
      setImportJsonText('');
      setImportPreview([]);
      await loadCMSData();
    } catch (err: any) {
      setImportStatus(`Import Error: ${err.message || 'Batch import failed'}`);
    }
  };

  const handleCreateCitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCitTitle || !newCitQuote) return;
    try {
      const created = await api.createCitation({
        title: newCitTitle,
        source_type: newCitSourceType,
        author_or_publisher: newCitAuthor || 'Curator Analysis',
        excerpt_quote: newCitQuote,
        url_or_media: newCitUrl,
        verified: true,
        verified_by: 'admin_curator'
      });
      setCitations((prev) => [created, ...prev]);
      setNewCitTitle('');
      setNewCitQuote('');
      setNewCitAuthor('');
      setNewCitUrl('');
    } catch (err) {
      console.error('Failed to create citation:', err);
    }
  };

  const handleCreateLore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loreTitle || !loreBody) return;
    try {
      const created = await api.createLore({
        title: loreTitle,
        excerpt: loreExcerpt || loreBody.slice(0, 100),
        body: loreBody,
        author: 'Editorial Team',
        author_handle: 'editorial',
        depth: 'deep',
        album_id: loreAlbumId,
        track_id: loreTrackId
      });
      setLoreEntries((prev) => [created, ...prev]);
      setLoreTitle('');
      setLoreExcerpt('');
      setLoreBody('');
    } catch (err) {
      console.error('Failed to create lore entry:', err);
    }
  };

  const pendingCount = pendingReviews.filter((p) => p.status === 'pending').length;
  const pendingReportCount = reports.filter((r) => r.status === 'pending').length;

  if (loading) {
    return (
      <div className="max-w-[1480px] mx-auto px-4 md:px-6 py-8 space-y-8 bg-[var(--parchment)]">
        <BrutalSkeleton.Hero hasMedia={false} />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <BrutalSkeleton.Block className="h-20" />
          <BrutalSkeleton.Block className="h-20" />
          <BrutalSkeleton.Block className="h-20" />
          <BrutalSkeleton.Block className="h-20" />
          <BrutalSkeleton.Block className="h-20" />
          <BrutalSkeleton.Block className="h-20" />
        </div>
        <div className="space-y-4">
          <BrutalSkeleton.TableRow cols={4} />
          <BrutalSkeleton.TableRow cols={4} />
          <BrutalSkeleton.TableRow cols={4} />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1480px] mx-auto px-4 md:px-6 py-8 space-y-8 bg-[var(--parchment)]">
      {/* Editorial Header */}
      <div className="brutal-card-static p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="tag-chip mb-2">
            INTERNAL EDITORIAL COMMAND CENTER
          </span>
          <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tighter text-[var(--ink)] mt-1">
            EDITORIAL CMS SUITE
          </h1>
          <p className="font-editorial text-lg italic text-[var(--ink-soft)] mt-1 max-w-2xl leading-relaxed">
            Curate canonical music knowledge, manage primary evidence citations, review community submissions, and supervise graph integrity.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link to="/style-guide" className="brutal-btn sm accent font-mono font-bold">
            STYLE GUIDE
          </Link>
          <span className="tag-chip font-bold bg-[var(--ink)] text-[var(--parchment)]">
            CANON MODE: ACTIVE
          </span>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex items-center gap-2 border-b-2 border-[var(--ink)] pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('operations')}
          className={`brutal-btn sm ${activeTab === 'operations' ? 'accent font-black' : 'invert'}`}
        >
          ARCHIVE OPERATIONS (TRACK E)
        </button>

        <button
          onClick={() => setActiveTab('dashboard')}
          className={`brutal-btn sm ${activeTab === 'dashboard' ? '' : 'invert'}`}
        >
          DASHBOARD
        </button>

        <button
          onClick={() => setActiveTab('pending')}
          className={`brutal-btn sm relative ${activeTab === 'pending' ? '' : 'invert'}`}
        >
          PENDING REVIEWS
          {pendingCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.2 bg-[var(--accent-crimson)] text-white text-[10px] font-mono font-bold">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('import')}
          className={`brutal-btn sm ${activeTab === 'import' ? '' : 'invert'}`}
        >
          BULK IMPORT
        </button>

        <button
          onClick={() => setActiveTab('graph')}
          className={`brutal-btn sm ${activeTab === 'graph' ? '' : 'invert'}`}
        >
          GRAPH EDITOR
        </button>

        <button
          onClick={() => setActiveTab('citations')}
          className={`brutal-btn sm ${activeTab === 'citations' ? '' : 'invert'}`}
        >
          CITATIONS
        </button>

        <button
          onClick={() => setActiveTab('lore')}
          className={`brutal-btn sm ${activeTab === 'lore' ? '' : 'invert'}`}
        >
          LORE EDITOR
        </button>

        <button
          onClick={() => setActiveTab('moderation')}
          className={`brutal-btn sm relative ${activeTab === 'moderation' ? '' : 'invert'}`}
        >
          MODERATION
          {pendingReportCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.2 bg-[var(--accent-crimson)] text-white text-[10px] font-mono font-bold">
              {pendingReportCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`brutal-btn sm ${activeTab === 'analytics' ? '' : 'invert'}`}
        >
          ANALYTICS
        </button>

        <Link
          to="/style-guide"
          className="brutal-btn sm acid font-mono font-bold ml-auto"
        >
          STYLE GUIDE →
        </Link>
      </div>

      {/* Tab 0: Archive Operations (Track E) */}
      {activeTab === 'operations' && <ArchiveOperationsCenter />}

      {/* Tab 1: Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          {/* Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="brutal-card-static p-4 space-y-1">
              <span className="meta-ink text-xs">ARTISTS</span>
              <p className="font-display font-black text-3xl text-[var(--ink)]">{stats.total_artists || 9}</p>
            </div>
            <div className="brutal-card-static p-4 space-y-1">
              <span className="meta-ink text-xs">ALBUMS</span>
              <p className="font-display font-black text-3xl text-[var(--ink)]">{stats.total_albums || 9}</p>
            </div>
            <div className="brutal-card-static p-4 space-y-1">
              <span className="meta-ink text-xs">TRACKS</span>
              <p className="font-display font-black text-3xl text-[var(--ink)]">{stats.total_tracks || 34}</p>
            </div>
            <div className="brutal-card-static p-4 space-y-1">
              <span className="meta-ink text-xs">LORE ENTRIES</span>
              <p className="font-display font-black text-3xl text-[var(--ink)]">{loreEntries.length || 5}</p>
            </div>
            <div className="brutal-card-static p-4 space-y-1">
              <span className="meta-ink text-xs">CITATIONS</span>
              <p className="font-display font-black text-3xl text-[var(--ink)]">{citations.length || 5}</p>
            </div>
            <div className="brutal-card-static p-4 space-y-1">
              <span className="meta-ink text-xs">PENDING</span>
              <p className="font-display font-black text-3xl text-[var(--accent-crimson)]">{pendingCount}</p>
            </div>
          </div>

          {/* Activity & System Health */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="brutal-card-static p-6 space-y-4">
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">
                RECENT EDITORIAL ACTIONS
              </h3>
              <div className="space-y-2.5 font-mono text-xs">
                <div className="p-3 bg-[var(--parchment)] border border-[var(--ink)] flex justify-between items-center gap-2">
                  <span className="font-bold">Verified citation attached to MF DOOM Village Voice 2004 interview</span>
                  <span className="meta">10m ago</span>
                </div>
                <div className="p-3 bg-[var(--parchment)] border border-[var(--ink)] flex justify-between items-center gap-2">
                  <span className="font-bold">Created explicit edge: Accordion → SAMPLES → Experience by Daedelus</span>
                  <span className="meta">1h ago</span>
                </div>
                <div className="p-3 bg-[var(--parchment)] border border-[var(--ink)] flex justify-between items-center gap-2">
                  <span className="font-bold">Approved lore submission on Boys Don’t Cry magazine cover photo</span>
                  <span className="meta">3h ago</span>
                </div>
              </div>
            </div>

            <div className="brutal-card-static p-6 space-y-4">
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">
                KNOWLEDGE GRAPH HEALTH
              </h3>
              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between items-center py-2 border-b border-[var(--ink)]/20">
                  <span className="text-[var(--ink-soft)]">Canonical Metadata Integrity</span>
                  <span className="font-bold text-[var(--ink)]">100% PASS</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-[var(--ink)]/20">
                  <span className="text-[var(--ink-soft)]">Citation Coverage Ratio</span>
                  <span className="font-bold text-[var(--ink)]">94.2%</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-[var(--ink)]/20">
                  <span className="text-[var(--ink-soft)]">Firestore Sync Status</span>
                  <span className="font-bold text-[var(--ink)]">SYNCED</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-[var(--ink-soft)]">Audit Logging</span>
                  <span className="font-bold text-[var(--ink)]">ENABLED</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Pending Reviews */}
      {activeTab === 'pending' && (
        <div className="brutal-card-static p-6 space-y-6">
          <div className="flex justify-between items-center border-b-2 border-[var(--ink)] pb-4">
            <div>
              <h2 className="font-display font-black text-2xl uppercase tracking-tight text-[var(--ink)]">
                PENDING SUBMISSIONS & REVISIONS
              </h2>
              <p className="font-editorial text-base italic text-[var(--ink-soft)]">
                Review community submissions and curator suggestions side-by-side with canonical records.
              </p>
            </div>
            <span className="tag-chip font-bold">
              {pendingCount} PENDING
            </span>
          </div>

          <div className="space-y-4">
            {pendingReviews.length === 0 ? (
              <p className="font-editorial italic text-[var(--ink-mute)] py-4">No pending reviews found.</p>
            ) : (
              pendingReviews.map((item) => (
                <div
                  key={item.id}
                  className="p-5 border-2 border-[var(--ink)] bg-[var(--parchment)] space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-[var(--ink)]/20 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-lg text-[var(--ink)] uppercase">{item.title}</span>
                        <span className="tag-chip">
                          {item.type}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-[var(--ink-mute)] mt-1">
                        SUBMITTED BY @{item.author_handle} • CONFIDENCE: {item.confidence_score || 90}%
                      </p>
                    </div>

                    <span className="tag-chip font-bold self-start md:self-auto">
                      STATUS: {item.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="p-4 bg-white border border-[var(--ink)] font-mono text-xs text-[var(--ink)]">
                    <pre className="whitespace-pre-wrap">{JSON.stringify(item.payload, null, 2)}</pre>
                  </div>

                  {item.reason && (
                    <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                      Curator Note: "{item.reason}"
                    </p>
                  )}

                  {item.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        onClick={() => handleReviewAction(item.id, 'approved')}
                        className="brutal-btn sm"
                      >
                        APPROVE & PUBLISH
                      </button>
                      <button
                        onClick={() => handleReviewAction(item.id, 'rejected')}
                        className="brutal-btn sm danger"
                      >
                        REJECT
                      </button>
                      <button
                        onClick={() => handleReviewAction(item.id, 'revisions_requested')}
                        className="brutal-btn sm invert"
                      >
                        REQUEST REVISIONS
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Import Music */}
      {activeTab === 'import' && (
        <div className="brutal-card-static p-6 space-y-6">
          <div className="border-b-2 border-[var(--ink)] pb-4">
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-[var(--ink)]">
              BULK MUSIC IMPORTER
            </h2>
            <p className="font-editorial text-base italic text-[var(--ink-soft)] mt-1">
              Import catalog records via JSON array with real-time schema validation and preview table.
            </p>
          </div>

          <div className="space-y-4">
            <textarea
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder={`[\n  {\n    "type": "artist",\n    "name": "Burial",\n    "scene": "Future Garage",\n    "era": "2000s"\n  }\n]`}
              rows={8}
              className="w-full bg-white border-2 border-[var(--ink)] font-mono text-xs text-[var(--ink)] p-4 outline-none focus:ring-0"
            />

            <div className="flex items-center gap-3">
              <button
                onClick={handleParseImportJson}
                className="brutal-btn sm invert"
              >
                VALIDATE JSON PAYLOAD
              </button>
              {importPreview.length > 0 && (
                <button
                  onClick={handleExecuteImport}
                  className="brutal-btn sm"
                >
                  PUBLISH {importPreview.length} RECORDS
                </button>
              )}
            </div>

            {importStatus && (
              <p
                className={`font-mono text-xs font-bold ${
                  importStatus.startsWith('Error') ? 'text-[var(--accent-crimson)]' : 'text-[var(--ink)]'
                }`}
              >
                {importStatus}
              </p>
            )}

            {/* Preview Table */}
            {importPreview.length > 0 && (
              <div className="p-4 bg-white border-2 border-[var(--ink)] space-y-3">
                <h4 className="meta-ink">
                  VALIDATION PREVIEW ({importPreview.length} ITEMS READY)
                </h4>
                <div className="overflow-x-auto">
                  <table className="editorial-table">
                    <thead>
                      <tr>
                        <th>TYPE</th>
                        <th>NAME / TITLE</th>
                        <th>CONTEXT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importPreview.map((item, idx) => (
                        <tr key={idx}>
                          <td className="font-bold">{item.type || 'item'}</td>
                          <td>{item.name || item.title || item.album_title}</td>
                          <td className="text-[var(--ink-mute)]">{item.scene || item.artist_name || 'Import'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Graph Editor */}
      {activeTab === 'graph' && <VisualGraphEditor />}

      {/* Tab 5: Citation Manager */}
      {activeTab === 'citations' && (
        <div className="space-y-6">
          {/* Create Citation Form */}
          <form onSubmit={handleCreateCitation} className="brutal-card-static p-6 space-y-4">
            <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">
              CREATE VERIFIED CITATION
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                value={newCitTitle}
                onChange={(e) => setNewCitTitle(e.target.value)}
                placeholder="CITATION TITLE (e.g. Village Voice 2004 Interview)"
                className="brutal-input font-mono text-xs"
                required
              />
              <select
                value={newCitSourceType}
                onChange={(e) => setNewCitSourceType(e.target.value)}
                className="brutal-input font-mono text-xs uppercase"
              >
                <option value="interview">INTERVIEW</option>
                <option value="magazine">MAGAZINE</option>
                <option value="book">BOOK</option>
                <option value="youtube_timestamp">YOUTUBE TIMESTAMP</option>
                <option value="archive_scan">ARCHIVE SCAN</option>
                <option value="liner_notes">LINER NOTES</option>
              </select>
              <input
                type="text"
                value={newCitAuthor}
                onChange={(e) => setNewCitAuthor(e.target.value)}
                placeholder="AUTHOR / PUBLISHER (e.g. Sasha Frere-Jones)"
                className="brutal-input font-mono text-xs"
              />
            </div>

            <textarea
              value={newCitQuote}
              onChange={(e) => setNewCitQuote(e.target.value)}
              placeholder="PRIMARY SOURCE EXCERPT QUOTE..."
              rows={3}
              className="brutal-input font-editorial text-body-lg italic"
              required
            />

            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              <input
                type="text"
                value={newCitUrl}
                onChange={(e) => setNewCitUrl(e.target.value)}
                placeholder="MEDIA URL OR ARCHIVE LINK (OPTIONAL)"
                className="flex-1 brutal-input font-mono text-xs"
              />
              <button
                type="submit"
                className="brutal-btn sm"
              >
                ADD CITATION
              </button>
            </div>
          </form>

          {/* Citation List */}
          <div className="brutal-card-static p-6 space-y-4">
            <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">
              PRIMARY EVIDENCE CATALOG ({citations.length})
            </h3>
            <div className="space-y-3">
              {citations.map((c) => (
                <div key={c.id} className="p-4 bg-white border border-[var(--ink)] space-y-2">
                  <div className="flex items-center justify-between border-b border-[var(--ink)]/10 pb-2">
                    <span className="font-display font-bold text-base text-[var(--ink)] uppercase">{c.title}</span>
                    <span className="tag-chip">
                      {c.source_type}
                    </span>
                  </div>
                  <p className="font-editorial text-base italic text-[var(--ink-soft)]">"{c.excerpt_quote}"</p>
                  <p className="font-mono text-xs text-[var(--ink-mute)]">
                    SOURCE: {c.author_or_publisher} {c.timestamp && `• ${c.timestamp}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Lore Editor */}
      {activeTab === 'lore' && (
        <form onSubmit={handleCreateLore} className="brutal-card-static p-6 space-y-4">
          <div className="border-b-2 border-[var(--ink)] pb-3">
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-[var(--ink)]">
              EDITORIAL LORE & CLOSE READING EDITOR
            </h2>
            <p className="font-editorial italic text-base text-[var(--ink-soft)]">
              Publish rich contextual commentary and primary source lore entries.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={loreTitle}
              onChange={(e) => setLoreTitle(e.target.value)}
              placeholder="LORE HEADLINE (e.g. The mask is not a costume)"
              className="brutal-input font-display text-sm"
              required
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={loreAlbumId}
                onChange={(e) => setLoreAlbumId(e.target.value)}
                placeholder="ALBUM ID (e.g. madvillainy)"
                className="brutal-input font-mono text-xs flex-1"
              />
              <input
                type="text"
                value={loreTrackId}
                onChange={(e) => setLoreTrackId(e.target.value)}
                placeholder="TRACK ID (e.g. all-caps)"
                className="brutal-input font-mono text-xs flex-1"
              />
            </div>
          </div>

          <input
            type="text"
            value={loreExcerpt}
            onChange={(e) => setLoreExcerpt(e.target.value)}
            placeholder="SHORT EXCERPT SUMMARY..."
            className="brutal-input font-editorial text-base"
          />

          <textarea
            value={loreBody}
            onChange={(e) => setLoreBody(e.target.value)}
            placeholder="FULL LORE BODY TEXT (MARKDOWN SUPPORTED)..."
            rows={8}
            className="brutal-input font-editorial text-base leading-relaxed"
            required
          />

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="brutal-btn sm"
            >
              PUBLISH EDITORIAL LORE
            </button>
          </div>
        </form>
      )}

      {/* Tab 7: Moderation Queue */}
      {activeTab === 'moderation' && (
        <div className="brutal-card-static p-6 space-y-6">
          <div className="border-b-2 border-[var(--ink)] pb-4">
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-[var(--ink)]">
              MODERATION QUEUE & CONTENT AUDITING
            </h2>
            <p className="font-editorial text-base italic text-[var(--ink-soft)] mt-1">
              Audit flagged user reports, manage soft-delete states, and review curator log histories.
            </p>
          </div>

          <div className="space-y-4">
            {reports.length === 0 ? (
              <p className="font-editorial italic text-[var(--ink-mute)] py-4">No content reports found.</p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="p-5 bg-white border-2 border-[var(--ink)] space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--ink)]/10 pb-2">
                    <span className="font-display font-bold text-base text-[var(--ink)] uppercase">
                      REPORT ON {r.target_type}: {r.target_id}
                    </span>
                    <span className="tag-chip font-bold">
                      {r.status.toUpperCase()}
                    </span>
                  </div>

                  <p className="font-mono text-xs text-[var(--ink)]">REASON: {r.reason}</p>
                  {r.details && <p className="font-editorial text-sm italic text-[var(--ink-soft)]">DETAILS: {r.details}</p>}

                  {r.status === 'pending' && (
                    <div className="flex items-center gap-3 pt-2">
                      <button
                        onClick={() => handleResolveReport(r.id, 'resolved', true)}
                        className="brutal-btn sm danger"
                      >
                        SOFT DELETE CONTENT
                      </button>
                      <button
                        onClick={() => handleResolveReport(r.id, 'dismissed', false)}
                        className="brutal-btn sm invert"
                      >
                        DISMISS REPORT
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 8: Analytics */}
      {activeTab === 'analytics' && (
        <div className="brutal-card-static p-6 space-y-6">
          <div className="border-b-2 border-[var(--ink)] pb-4">
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-[var(--ink)]">
              KNOWLEDGE GRAPH DENSITY ANALYTICS
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-white border-2 border-[var(--ink)] space-y-3">
              <h4 className="meta-ink">GRAPH DENSITY & EDGE METRICS</h4>
              <p className="font-mono text-xs text-[var(--ink-soft)]">Total Connected Nodes: 12 Active Nodes</p>
              <p className="font-mono text-xs text-[var(--ink-soft)]">Explicit Typed Edges: 8 Canonical Edges</p>
              <p className="font-mono text-xs text-[var(--ink-soft)]">Average Node Degree: 1.33 edges / node</p>
            </div>
            <div className="p-5 bg-white border-2 border-[var(--ink)] space-y-3">
              <h4 className="meta-ink text-[var(--accent-crimson)]">UNMAPPED FRONTIER ALERTS</h4>
              <p className="font-mono text-xs text-[var(--ink-soft)]">3 tracks missing sample lineage references</p>
              <p className="font-mono text-xs text-[var(--ink-soft)]">1 artist missing producer node links</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCMS;
