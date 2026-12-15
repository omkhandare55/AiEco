import { useRef } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { LedMatrixFooterCta } from '../components/LedMatrixFooterCta';
import { TemplateArtwork } from '../components/TemplateArtwork';
import { WorkspaceStage } from '../components/WorkspaceStage';
import { CURATED_MODELS, HERO_EXAMPLE_PROMPTS } from '../data/fallbackData';
import { GenerateBuildResponse, NvidiaModelOption, TemplateGalleryItem, WorkspaceTabId } from '../types/hardware';

interface HomePageProps {
  prompt: string;
  onPromptChange: (val: string) => void;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  models?: NvidiaModelOption[];
  templates: TemplateGalleryItem[];
  build: GenerateBuildResponse;
  activeTab: WorkspaceTabId;
  onTabChange: (tab: WorkspaceTabId) => void;
  isGenerating: boolean;
  onGenerateBuild: (promptText: string, modelId?: string, templateHint?: string) => void;
  onSelectTemplate: (templateId: string) => void;
  onOpenKeyModal: () => void;
}

const FAQS = [
  {
    q: 'How does AiEco avoid hallucinated pins or nonexistent libraries in small language models?',
    a: 'Every prompt triggers retrieval over our verified electronics component database (exact GPIO strapping rules, I2C addresses like SCD41 0x62 / SHT40 0x44 / SSD1306 0x3C, voltage domains, and exact PlatformIO lib_deps). Those grounded chunks + few-shot hardware patterns are injected into the NVIDIA NIM SLM call, then audited deterministically against schematic pins.',
  },
  {
    q: 'Which open-source models work with my NVIDIA API key?',
    a: 'Active OpenAI-compatible models hosted at https://integrate.api.nvidia.com/v1 are fetched dynamically via /api/models — defaulting to meta/llama-3.3-70b-instruct alongside Qwen 3 Coder, DeepSeek R1, and Nemotron.',
  },
  {
    q: 'Can I fine-tune my own embedded firmware SLM on this hardware corpus?',
    a: 'Yes! The included finetune/ directory builds ShareGPT/ChatML JSONL datasets (generate_dataset.py) directly from all component datasheets and verified blueprints, then runs 4-bit QLoRA training (train_lora.py) for Qwen2.5-Coder-7B or Llama-3.1-8B.',
  },
  {
    q: 'How are Heat, Current, Supply, and Tolerance verified?',
    a: 'Instead of letting an LLM guess safety numbers, backend/app/physics_verifier.py computes LDO/MOSFET junction rise from datasheet RθJA and bus drop, compares peak TX/sensor bursts against regulator limits, verifies 3.3V vs 5V logic compatibility, and surfaces ERC pull-up/CC-resistor advisories.',
  },
  {
    q: 'What happens if I want to edit the C++ code or connect over USB?',
    a: 'In Workspace tab 05 Firmware, you can edit src/main.cpp directly, run Verify Pins, SLM Auto-Fix, or Real Compile (PlatformIO CLI locally), download platformio.ini + main.cpp, or stream live 115200-baud UART TX/RX in Chrome/Edge via Web Serial.',
  },
];

export function HomePage({
  prompt,
  onPromptChange,
  selectedModel,
  onSelectModel,
  models,
  templates,
  build,
  activeTab,
  onTabChange,
  isGenerating,
  onGenerateBuild,
  onSelectTemplate,
  onOpenKeyModal,
}: HomePageProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const modelList = models && models.length > 0 ? models : CURATED_MODELS;

  const scrollRail = (dir: -1 | 1) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir * 640, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerateBuild(prompt, selectedModel);
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePickTemplate = (tplId: string) => {
    onSelectTemplate(tplId);
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main>
      {/* ================= HERO + PROMPT COMPOSER ================= */}
      <section className="bp-hero" id="prompt-studio">
        <div className="bp-hero-eyebrow">
          <span className="bp-hero-eyebrow-rule" />
          NVIDIA NIM OPEN-SOURCE SLM • DATASHEET RAG • VERIFIED FIRMWARE
          <span className="bp-hero-eyebrow-rule" />
        </div>

        <h1>Turn an idea into hardware that actually works.</h1>

        <p className="bp-hero-description">
          Describe the device you want to build. AiEco designs the schematic, routes the PCB, models the 3D hardware &amp; enclosure, writes firmware grounded in real component datasheets, and checks thermal &amp; electrical limits before you build.
        </p>

        <form className="bp-prompt-wrap" onSubmit={handleSubmit}>
          <div className="bp-prompt">
            <textarea
              maxLength={500}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              placeholder="An ESP32-C3 CO₂ monitor with an SCD41 and an SHT40, an OLED, and a Li-ion cell charged over USB-C…"
              aria-label="Describe the hardware device you want to build"
            />
            <div className="bp-prompt-footer">
              <div className="bp-prompt-meta">
                <span>SCHEMATIC → PCB → ENCLOSURE → FIRMWARE</span>
                <select
                  className="bp-model-select"
                  aria-label="Select NVIDIA SLM model"
                  value={selectedModel}
                  onChange={(e) => onSelectModel(e.target.value)}
                >
                  {modelList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bp-prompt-actions">
                <button
                  type="button"
                  className="btn-secondary-pill"
                  style={{ minHeight: 42, padding: '0.5rem 1rem', fontSize: '0.84rem' }}
                  onClick={() => handlePickTemplate('bench-supply')}
                >
                  Load demo
                </button>
                <button
                  type="submit"
                  className="btn-primary-pill"
                  disabled={isGenerating}
                  style={{ minHeight: 42, padding: '0.55rem 1.25rem', fontSize: '0.88rem' }}
                >
                  <Sparkles size={15} />
                  {isGenerating ? 'Designing...' : 'Build this'}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>

          <div className="bp-prompt-examples">
            <span className="bp-prompt-examples-label">Try an example:</span>
            {HERO_EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex.templateId}
                type="button"
                className="bp-example-chip"
                onClick={() => {
                  onPromptChange(ex.prompt);
                  onSelectTemplate(ex.templateId);
                }}
              >
                {ex.label}
              </button>
            ))}
          </div>
        </form>

        {/* Credibility Strip — Honest Engineering Capabilities */}
        <div className="hero-credibility">
          <div className="hero-credibility-proof">
            <strong>27+ Parts</strong>
            <span>verified datasheet specs + custom PDF ingestion &amp; Neon DB</span>
          </div>
          <div>
            <span className="hero-credibility-rail-label">SUPPORTED EMBEDDED ECOSYSTEMS</span>
            <ul className="hero-credibility-makers">
              <li>Arduino / AVR</li>
              <li>Espressif ESP32</li>
              <li>Raspberry Pi Pico</li>
              <li>STMicroelectronics</li>
              <li>TI Power &amp; ADC</li>
              <li>Bosch / Sensirion</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ================= 20-DEVICE TEMPLATE CAROUSEL ================= */}
      <section className="maker-templates">
        <div className="section-header-row">
          <div>
            <h2>Start from a device like yours.</h2>
            <p className="section-header-sub">
              Click any verified architecture to populate its BOM, netlist, PCB, 3D case, and NVIDIA SLM firmware.
            </p>
          </div>
          <div className="carousel-controls">
            <button type="button" className="circle-nav-btn" onClick={() => scrollRail(-1)} aria-label="Scroll templates left">
              <ArrowLeft size={18} />
            </button>
            <button type="button" className="circle-nav-btn" onClick={() => scrollRail(1)} aria-label="Scroll templates right">
              <ArrowRight size={18} />
            </button>
          </div>
        </div>

        <div className="maker-template-rail" ref={railRef}>
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="maker-template-card"
              role="button"
              tabIndex={0}
              onClick={() => handlePickTemplate(tpl.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePickTemplate(tpl.id);
                }
              }}
            >
              <div className={`maker-template-art accent-${tpl.accent || 'sky'}`}>
                <div className="maker-template-pattern" />
                <TemplateArtwork id={tpl.id} />
              </div>
              <div className="maker-template-copy">
                <div>
                  <span className="maker-template-cat">{tpl.category}</span>
                  <h3>{tpl.title}</h3>
                  <div className="maker-template-sub">{tpl.mcu}</div>
                </div>
                <span className="maker-template-arrow" aria-hidden="true">
                  <ArrowRight size={17} />
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= UNIFIED 6-TAB LIVE WORKSPACE ================= */}
      <WorkspaceStage
        build={build}
        activeTab={activeTab}
        onTabChange={onTabChange}
        selectedModel={selectedModel}
        onSelectModel={onSelectModel}
        models={modelList}
        onRegenerate={(modelId) => onGenerateBuild(prompt, modelId, build.blueprint.id)}
        isGenerating={isGenerating}
        onOpenKeyModal={onOpenKeyModal}
      />

      {/* ================= REAL IMPLEMENTED EXPORTS & TOOLS ================= */}
      <section className="ecosystem-strip">
        <div className="ecosystem-box">
          <div>
            <span className="ecosystem-group-label">LAB WORKFLOWS &amp; INTERFACES SUPPORTED TODAY</span>
            <div className="ecosystem-logos">
              <span>NVIDIA NIM Chat &amp; SLM</span>
              <span>PDF Datasheet RAG</span>
              <span>PostgreSQL / SQLite Save</span>
              <span>PlatformIO Compiler</span>
              <span>Web Serial 115200</span>
            </div>
          </div>
          <div>
            <span className="ecosystem-group-label">REAL DOWNLOADABLE ENGINEERING OUTPUTS</span>
            <div className="ecosystem-logos">
              <span className="eda-pill">KiCad Netlist (.net)</span>
              <span className="eda-pill">SPICE Netlist (.cir)</span>
              <span className="eda-pill">BOM Spreadsheet (.csv)</span>
              <span className="eda-pill">3D Printable Case (.stl)</span>
              <span className="eda-pill">PlatformIO (.cpp / .ini)</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="home-faq">
        <div className="home-faq-intro">
          <h2>Questions before you build?</h2>
          <div className="home-faq-support">
            <p>Need custom component models or LoRA fine-tuning on internal datasheets?</p>
            <button type="button" className="btn-primary-pill" onClick={onOpenKeyModal}>
              Configure NVIDIA NIM SLM
            </button>
          </div>
        </div>

        <div className="home-faq-list">
          {FAQS.map((item) => (
            <details key={item.q}>
              <summary>
                <span>{item.q}</span>
                <span className="faq-plus" aria-hidden="true" />
              </summary>
              <div className="home-faq-answer">{item.a}</div>
            </details>
          ))}
        </div>
      </section>

      {/* ================= FINAL LED MATRIX CTA ================= */}
      <LedMatrixFooterCta />
    </main>
  );
}
