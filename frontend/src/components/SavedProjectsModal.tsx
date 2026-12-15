import { useEffect, useState } from 'react';
import { Database, FileUp, FolderOpen, Save, Trash2, X } from 'lucide-react';
import {
  deleteDatasheet,
  deleteSavedProjectFromDb,
  fetchDatasheets,
  fetchSavedProjects,
  loadSavedProjectFromDb,
  saveProjectToDb,
  uploadDatasheetPdf,
} from '../services/api';
import { DatasheetDocMeta, GenerateBuildResponse, SavedProjectSummary } from '../types/hardware';

interface SavedProjectsModalProps {
  open: boolean;
  onClose: () => void;
  currentBuild: GenerateBuildResponse;
  selectedModel: string;
  onLoadBuild: (build: GenerateBuildResponse) => void;
}

export function SavedProjectsModal({
  open,
  onClose,
  currentBuild,
  selectedModel,
  onLoadBuild,
}: SavedProjectsModalProps) {
  const [projects, setProjects] = useState<SavedProjectSummary[]>([]);
  const [datasheets, setDatasheets] = useState<DatasheetDocMeta[]>([]);
  const [saveTitle, setSaveTitle] = useState(currentBuild.blueprint.title);
  const [partNumber, setPartNumber] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshLists = async () => {
    setErrorMsg(null);
    try {
      const [prj, docs] = await Promise.all([fetchSavedProjects(), fetchDatasheets()]);
      setProjects(prj);
      setDatasheets(docs);
    } catch {
      setErrorMsg('Could not reach backend API — verify backend server is live and CORS allows this site origin.');
    }
  };

  useEffect(() => {
    if (open) {
      setSaveTitle(currentBuild.blueprint.title);
      refreshLists();
    }
  }, [open, currentBuild.blueprint.title]);

  if (!open) return null;

  const handleSaveCurrent = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const saved = await saveProjectToDb({
        title: saveTitle.trim() || currentBuild.blueprint.title,
        build: currentBuild,
        modelUsed: selectedModel,
      });
      setStatusMsg(`Saved "${saved.title}" (${saved.id}) to database.`);
      await refreshLists();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadProject = async (id: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const full = await loadSavedProjectFromDb(id);
      onLoadBuild({
        blueprint: full.blueprint,
        analyses: full.analyses,
        firmware_audit: full.firmware_audit,
        rag_context: full.rag_context,
        loop_history: full.loop_history,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load project.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setBusy(true);
    try {
      await deleteSavedProjectFromDb(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partNumber.trim() || !pdfFile) {
      setErrorMsg('Enter part number and pick a .pdf datasheet first.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const doc = await uploadDatasheetPdf(partNumber.trim(), pdfFile);
      setStatusMsg(
        `Indexed "${doc.filename}" (${doc.page_count} pages, ${doc.chunk_count} chunks${
          doc.embeddings_generated ? ', NVIDIA embeddings generated' : ', lexical RAG'
        }).`,
      );
      setPartNumber('');
      setPdfFile(null);
      await refreshLists();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDatasheet = async (docId: string) => {
    setBusy(true);
    try {
      await deleteDatasheet(docId);
      setDatasheets((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete datasheet failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Projects & PDF Datasheets"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(17, 16, 15, 0.56)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: '1.25rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 'min(100%, 740px)',
          background: 'var(--bp-paper, #fbfbf9)',
          border: '1px solid var(--bp-border, rgba(28,28,28,0.14))',
          borderRadius: '26px',
          padding: '1.7rem',
          boxShadow: '0 30px 90px rgba(0,0,0,0.28)',
          maxHeight: '88vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Database size={20} color="#0b5fff" />
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
              Saved Projects &amp; PDF Datasheet RAG
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="circle-nav-btn"
            style={{ width: 34, height: 34 }}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {statusMsg && (
          <div
            style={{
              background: '#e5f5ec',
              color: '#0d4f32',
              borderRadius: 10,
              padding: '0.65rem 0.9rem',
              fontSize: '0.84rem',
              marginBottom: '0.9rem',
            }}
          >
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div
            style={{
              background: '#fce9e6',
              color: '#8f2419',
              borderRadius: 10,
              padding: '0.65rem 0.9rem',
              fontSize: '0.84rem',
              marginBottom: '0.9rem',
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Save current workbench snapshot */}
        <div
          style={{
            border: '1px solid var(--bp-border-light)',
            borderRadius: 12,
            padding: '0.9rem',
            marginBottom: '1.15rem',
            background: '#fafaf7',
          }}
        >
          <div className="mono" style={{ fontSize: '0.7rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            SAVE CURRENT WORKBENCH TO DATABASE
          </div>
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={saveTitle}
              onChange={(e) => setSaveTitle(e.target.value)}
              placeholder="Project title..."
              style={{
                flex: 1,
                minWidth: 220,
                padding: '0.58rem 0.8rem',
                borderRadius: 9,
                border: '1px solid var(--bp-border-light)',
                fontSize: '0.88rem',
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveCurrent}
              className="btn-primary-pill"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 38 }}
            >
              <Save size={15} /> Save Project
            </button>
          </div>
        </div>

        {/* Saved Projects List */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            SAVED PROJECTS ({projects.length})
          </div>
          {projects.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--bp-text-muted)' }}>
              No saved builds in database yet. Save your active workbench above.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.5rem', maxHeight: 200, overflowY: 'auto' }}>
              {projects.map((prj) => (
                <div
                  key={prj.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.65rem 0.8rem',
                    borderRadius: 10,
                    border: '1px solid var(--bp-border-light)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{prj.title}</div>
                    <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--bp-text-muted)' }}>
                      {prj.board} • {prj.model_used || 'SLM'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleLoadProject(prj.id)}
                      className="btn-outline-pill"
                      style={{ padding: '0.35rem 0.7rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      <FolderOpen size={13} /> Load
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteProject(prj.id)}
                      className="btn-outline-pill"
                      style={{ padding: '0.35rem 0.55rem', color: '#a8281c' }}
                      aria-label={`Delete ${prj.title}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upload PDF Datasheet */}
        <div
          style={{
            borderTop: '1px solid var(--bp-border-light)',
            paddingTop: '1rem',
          }}
        >
          <div className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: '0.55rem' }}>
            UPLOAD CUSTOM PDF DATASHEET INTO RAG ({datasheets.length} INDEXED)
          </div>
          <form onSubmit={handleUploadPdf} style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <input
              type="text"
              value={partNumber}
              onChange={(e) => setPartNumber(e.target.value)}
              placeholder="Part number (e.g. BME688)"
              style={{
                width: 190,
                padding: '0.55rem 0.75rem',
                borderRadius: 9,
                border: '1px solid var(--bp-border-light)',
                fontSize: '0.84rem',
              }}
            />
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              style={{ flex: 1, minWidth: 190, fontSize: '0.82rem', alignSelf: 'center' }}
            />
            <button
              type="submit"
              disabled={busy}
              className="btn-primary-pill"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 36 }}
            >
              <FileUp size={15} /> Index PDF
            </button>
          </form>

          {datasheets.length > 0 && (
            <div style={{ display: 'grid', gap: '0.4rem', maxHeight: 150, overflowY: 'auto' }}>
              {datasheets.map((d) => (
                <div
                  key={d.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.48rem 0.75rem',
                    borderRadius: 8,
                    background: '#f5f6f3',
                    fontSize: '0.8rem',
                  }}
                >
                  <span>
                    <strong>{d.part_number}</strong> — {d.filename} ({d.page_count}p / {d.chunk_count} chunks)
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteDatasheet(d.id)}
                    style={{ border: 0, background: 'transparent', color: '#a8281c', cursor: 'pointer' }}
                    aria-label={`Remove ${d.part_number}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
