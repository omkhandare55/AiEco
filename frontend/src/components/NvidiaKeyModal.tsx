import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, KeyRound, RefreshCw, Sparkles, X } from 'lucide-react';
import { CURATED_MODELS } from '../data/fallbackData';
import {
  fetchNvidiaModelsStatus,
  getSavedNvidiaKey,
  setSavedNvidiaKey,
  testNvidiaChatModel,
} from '../services/api';
import { NvidiaModelOption } from '../types/hardware';

interface NvidiaKeyModalProps {
  open: boolean;
  onClose: () => void;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  onStatusUpdated: (
    hasKey: boolean,
    liveConnected: boolean,
    liveModels?: NvidiaModelOption[],
    recommendedModel?: string,
  ) => void;
}

export function NvidiaKeyModal({
  open,
  onClose,
  selectedModel,
  onSelectModel,
  onStatusUpdated,
}: NvidiaKeyModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState<string>(getSavedNvidiaKey());
  const [testing, setTesting] = useState(false);
  const [models, setModels] = useState<NvidiaModelOption[]>(CURATED_MODELS);
  const [statusNote, setStatusNote] = useState<string>(
    'Session keys stay in browser sessionStorage and send cleanly to your FastAPI backend via X-NVIDIA-API-Key.',
  );
  const [liveCount, setLiveCount] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    fetchNvidiaModelsStatus().then((res) => {
      if (res.curated_models?.length) setModels(res.curated_models);
      setLiveCount(res.live_model_count);
    });
  }, [open]);

  if (!open) return null;

  const handleSaveAndTest = async () => {
    setSavedNvidiaKey(apiKeyInput);
    setTesting(true);
    setStatusNote('Probing /api/models and sending a real /chat/completions check...');
    const res = await fetchNvidiaModelsStatus();
    if (res.curated_models?.length) setModels(res.curated_models);
    setLiveCount(res.live_model_count);

    let chatLive = false;
    let probeMsg = res.error || '';
    try {
      const probe = await testNvidiaChatModel(selectedModel);
      chatLive = probe.ok;
      if (probe.ok) {
        if (probe.active_model && probe.active_model !== selectedModel) {
          onSelectModel(probe.active_model);
        }
        probeMsg = `Real chat inference verified on ${probe.active_model} (${probe.latency_ms} ms, HTTP 200).`;
      } else {
        probeMsg = probe.error || 'Real chat probe failed.';
      }
    } catch (err) {
      probeMsg = err instanceof Error ? err.message : 'Backend /api/models/test unreachable.';
    }

    setTesting(false);
    onStatusUpdated(
      res.has_api_key,
      chatLive,
      res.curated_models,
      probeMsg && chatLive ? undefined : res.recommended_model,
    );
    setStatusNote(probeMsg || 'Key saved for this browser session.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NVIDIA Open-Source SLM Configuration"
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
          width: 'min(100%, 660px)',
          background: 'var(--bp-paper)',
          border: '1px solid var(--bp-border)',
          borderRadius: '26px',
          padding: '1.8rem',
          boxShadow: '0 30px 90px rgba(0,0,0,0.28)',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: '#1c1c1c',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Cpu size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.3rem', letterSpacing: '-0.03em' }}>
                NVIDIA NIM SLM & Fine-Tuning Studio
              </h3>
              <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--bp-muted)' }}>
                integrate.api.nvidia.com/v1 • Datasheet RAG + LoRA Aligned
              </span>
            </div>
          </div>
          <button type="button" className="circle-nav-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div style={{ background: '#f5f5f3', borderRadius: '16px', padding: '1rem 1.15rem', marginBottom: '1.15rem' }}>
          <label
            htmlFor="nvidia-api-key-input"
            className="mono"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', fontWeight: 700, marginBottom: '0.5rem' }}
          >
            <KeyRound size={13} /> NVIDIA_API_KEY (nvapi-...)
          </label>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              id="nvidia-api-key-input"
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="nvapi-... (or configure inside backend/.env)"
              style={{
                flex: '1 1 280px',
                padding: '0.68rem 0.9rem',
                borderRadius: '12px',
                border: '1px solid var(--bp-border)',
                background: '#fff',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.82rem',
              }}
            />
            <button
              type="button"
              className="btn-primary-pill"
              style={{ minHeight: 40, padding: '0.5rem 1.1rem', fontSize: '0.82rem' }}
              onClick={handleSaveAndTest}
              disabled={testing}
            >
              <RefreshCw size={14} className={testing ? 'spin' : ''} />
              {testing ? 'Checking...' : 'Save & Test NIM'}
            </button>
          </div>
          <p style={{ margin: '0.65rem 0 0', fontSize: '0.78rem', color: 'var(--bp-muted)', lineHeight: 1.45 }}>
            {statusNote}
            {liveCount !== null && liveCount > 0 ? ` (${liveCount} active endpoints)` : ''}
          </p>
        </div>

        <div style={{ marginBottom: '1.15rem' }}>
          <div className="mono" style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--bp-muted)', marginBottom: '0.6rem' }}>
            SELECT OPEN-SOURCE SLM / CODER MODEL
          </div>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {models.map((m) => {
              const active = m.id === selectedModel;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectModel(m.id)}
                  style={{
                    textAlign: 'left',
                    padding: '0.82rem 1rem',
                    borderRadius: '14px',
                    border: active ? '1.5px solid var(--bp-blue)' : '1px solid var(--bp-border-light)',
                    background: active ? '#f0f5ff' : 'var(--bp-warm-paper)',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '0.9rem', fontFamily: 'var(--font-display)' }}>{m.label}</strong>
                      <span
                        className="mono"
                        style={{
                          fontSize: '0.62rem',
                          background: '#eaeae6',
                          padding: '0.18rem 0.5rem',
                          borderRadius: '999px',
                        }}
                      >
                        {m.tier}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--bp-muted)', marginTop: '0.2rem' }}>{m.best_for}</div>
                    <code className="mono" style={{ fontSize: '0.68rem', color: '#5b5b56' }}>
                      {m.id}
                    </code>
                  </div>
                  {active && <CheckCircle2 size={18} color="#0b5fff" />}
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            background: 'var(--bp-mint-soft)',
            border: '1px solid var(--bp-mint-border)',
            borderRadius: '14px',
            padding: '0.95rem 1.1rem',
            color: 'var(--bp-mint-text)',
            fontSize: '0.8rem',
            lineHeight: 1.5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            <Sparkles size={14} /> Domain Fine-Tuning Pack Included (`finetune/`)
          </div>
          Every NVIDIA NIM call is grounded with datasheet RAG chunks + few-shot C++ hardware patterns. You can also run{' '}
          <code>python finetune/generate_dataset.py</code> and <code>python finetune/train_lora.py</code> to train a custom 4-bit QLoRA adapter on{' '}
          <code>Qwen/Qwen2.5-Coder-7B-Instruct</code>.
        </div>
      </div>
    </div>
  );
}
