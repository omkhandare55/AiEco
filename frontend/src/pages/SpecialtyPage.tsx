import { useState } from 'react';
import { ArrowRight, Box, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Component3DSimulator } from '../components/Component3DSimulator';
import { WorkspaceStage } from '../components/WorkspaceStage';
import { LedMatrixFooterCta } from '../components/LedMatrixFooterCta';
import { GenerateBuildResponse, NvidiaModelOption, WorkspaceTabId } from '../types/hardware';

interface SpecialtyPageProps {
  mode: 'electronics' | 'mechanical' | 'build' | 'simulate' | 'circuit-design' | 'perfboard-layout' | 'chat';
  build: GenerateBuildResponse;
  activeTab: WorkspaceTabId;
  onTabChange: (tab: WorkspaceTabId) => void;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  models?: NvidiaModelOption[];
  isGenerating: boolean;
  onGenerateBuild: (promptText: string, modelId?: string) => void;
  onOpenKeyModal: () => void;
}

const MODE_META: Record<
  SpecialtyPageProps['mode'],
  { label: string; title: string; subtitle: string; defaultTab: WorkspaceTabId; tone: string }
> = {
  electronics: {
    label: 'ELECTRONICS DESIGN',
    title: 'Schematics, PCBs & BOMs verified before fabrication.',
    subtitle: 'Design mixed-signal boards with exact I2C/SPI nets, ERC logic checks, and downloadable KiCad (.net), SPICE (.cir) & BOM CSV outputs.',
    defaultTab: 'schematic',
    tone: '#f28e7c',
  },
  mechanical: {
    label: 'MECHANICAL DESIGN',
    title: 'Enclosures engineered directly around your PCB.',
    subtitle: 'Parametric printable .STL tray cases sized around PCB footprint & wall thickness with 5 desktop/industrial printer profiles.',
    defaultTab: 'enclosure',
    tone: '#dce8fe',
  },
  build: {
    label: 'FIRMWARE & SLM STUDIO',
    title: 'Compilable C++ written from real component datasheets.',
    subtitle: 'Powered by NVIDIA NIM open-weight models (Llama 3.3 70B, Qwen 3 Coder, DeepSeek R1) with pin-map grounding, PlatformIO audit & Web Serial UART.',
    defaultTab: 'firmware',
    tone: '#c4edd7',
  },
  simulate: {
    label: '3D & PHYSICS SIMULATOR',
    title: 'Stress-test thermal dissipation, current bursts & signals.',
    subtitle: 'Inspect interactive 3D hardware telemetry, transient bus waveforms, junction temperature rise, and brownout headroom before buying parts.',
    defaultTab: 'prototype',
    tone: '#f1cb58',
  },
  'circuit-design': {
    label: 'CIRCUIT DESIGN',
    title: 'From block diagram to SPICE operating point.',
    subtitle: 'Verify Kirchhoff node voltages, regulator dropout thermal budgets, and pull-up RC time constants automatically.',
    defaultTab: 'schematic',
    tone: '#f28e7c',
  },
  'perfboard-layout': {
    label: 'PERFBOARD & STRIPBOARD PLANNER',
    title: 'Plan clean protoboard cuts, jumpers & rails in seconds.',
    subtitle: 'Click copper strip holes below to toggle track cuts and jumper nodes, or open the interactive workspace stage.',
    defaultTab: 'pcb',
    tone: '#c4edd7',
  },
  chat: {
    label: 'AI HARDWARE COPILOT',
    title: 'Ask circuit, pinout & firmware questions against real datasheets.',
    subtitle: 'Multi-turn engineering Q&A powered directly by live NVIDIA NIM models, uploaded PDFs, and your active schematic BOM.',
    defaultTab: 'chat',
    tone: '#dce8fe',
  },
};

export function SpecialtyPage({
  mode,
  build,
  activeTab,
  onTabChange,
  selectedModel,
  onSelectModel,
  models,
  isGenerating,
  onGenerateBuild,
  onOpenKeyModal,
}: SpecialtyPageProps) {
  const meta = MODE_META[mode];
  const [cutNodes, setCutNodes] = useState<Set<string>>(() => new Set(['2-5', '3-5', '4-5', '5-5']));

  const SIM_PRESETS = [
    { slug: 'scd41-co2-sensor', partNumber: 'SCD41-D-R2', title: 'Sensirion SCD41 Photoacoustic CO₂' },
    { slug: 'drv8316c-foc-driver', partNumber: 'DRV8316CRRGFR', title: 'TI DRV8316C 3-Phase FOC Rotor' },
    { slug: 'tps55289-buck-boost', partNumber: 'TPS55289QWRYQRQ1', title: 'TI TPS55289 Buck-Boost Stage' },
    { slug: 'ssd1306-oled-128x64', partNumber: 'SSD1306-0.96-I2C', title: '0.96" OLED & RGB Matrix' },
    { slug: 'esp32-c3-supermini', partNumber: 'ESP32-C3FH4', title: 'ESP32-C3 RF & MCU Core' },
  ];
  const [pickedSimSlug, setPickedSimSlug] = useState(SIM_PRESETS[0].slug);
  const pickedSim = SIM_PRESETS.find((s) => s.slug === pickedSimSlug) || SIM_PRESETS[0];

  const togglePerfCut = (key: string) => {
    setCutNodes((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <main>
      <section style={{ maxWidth: 'var(--max-width)', margin: '0 auto', padding: '4.5rem 2rem 2rem' }}>
        <div className="bp-hero-eyebrow" style={{ marginBottom: '1rem' }}>
          <span className="bp-hero-eyebrow-rule" />
          {meta.label}
        </div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.8rem, 5.8vw, 5.1rem)',
            lineHeight: 0.94,
            letterSpacing: '-0.068em',
            maxWidth: 960,
            margin: '0 0 1.35rem',
          }}
        >
          {meta.title}
        </h1>
        <p style={{ maxWidth: 680, fontSize: '1.12rem', lineHeight: 1.58, color: 'var(--bp-muted)', margin: '0 0 1.8rem' }}>
          {meta.subtitle}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-primary-pill"
            onClick={() => {
              onTabChange(meta.defaultTab);
              document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <Sparkles size={16} /> Focus {meta.defaultTab.toUpperCase()} View <ArrowRight size={15} />
          </button>
          <Link to="/components" className="btn-secondary-pill">
            Inspect Indexed Parts
          </Link>
        </div>

        {/* Dedicated interactive Perfboard Strip Planner on /perfboard-layout */}
        {mode === 'perfboard-layout' && (
          <div
            style={{
              marginTop: '2.5rem',
              background: '#f1f1ee',
              borderRadius: '26px',
              padding: '1.6rem',
              border: '1px solid var(--bp-border-light)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
                  Interactive Stripboard Track-Cut Planner (12×7 Grid)
                </h3>
                <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--bp-muted)' }}>
                  CLICK ANY PAD TO PLACE / REMOVE A COPPER TRACK ISOLATION CUT
                </span>
              </div>
              <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#99431f' }}>
                {cutNodes.size} TRACK CUTS PLACED
              </span>
            </div>

            <div style={{ background: '#c9a469', borderRadius: 16, padding: '1.25rem', border: '2px solid #8a6c3d', overflowX: 'auto' }}>
              {Array.from({ length: 7 }).map((_, r) => (
                <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 34px)', gap: '8px', marginBottom: 8, alignItems: 'center' }}>
                  {Array.from({ length: 12 }).map((__, c) => {
                    const key = `${r}-${c}`;
                    const isCut = cutNodes.has(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => togglePerfCut(key)}
                        title={`Row ${r + 1}, Col ${c + 1} (${isCut ? 'Cut' : 'Connected Copper'})`}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          border: isCut ? '2.5px solid #9c2b23' : '2px solid #b57c3a',
                          background: isCut ? '#fdeceb' : '#f4d59a',
                          color: '#9c2b23',
                          fontWeight: 800,
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                        }}
                      >
                        {isCut ? '×' : ''}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dedicated 3D Hardware Component Simulation Lab on /simulate */}
        {mode === 'simulate' && (
          <div
            style={{
              marginTop: '2.5rem',
              background: '#f1f1ee',
              borderRadius: '28px',
              padding: '1.35rem',
              border: '1px solid var(--bp-border-light)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Box size={18} /> Interactive 3D Component Physics Sandbox
                </h3>
                <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--bp-muted)' }}>
                  DRAG TO ORBIT • EXPLODE PCB LAYERS • ADJUST PPM / RPM / LOAD CURRENT &amp; THERMAL MAP
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {SIM_PRESETS.map((preset) => (
                  <button
                    key={preset.slug}
                    type="button"
                    onClick={() => setPickedSimSlug(preset.slug)}
                    className="workflow-tab-btn"
                    style={{
                      minHeight: 34,
                      padding: '0.35rem 0.85rem',
                      fontSize: '0.74rem',
                      background: pickedSimSlug === preset.slug ? '#1c1c1c' : '#e4e4df',
                      color: pickedSimSlug === preset.slug ? '#fff' : '#4a4a46',
                    }}
                  >
                    {preset.partNumber}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid #2b2d36' }}>
              <Component3DSimulator
                componentSlug={pickedSim.slug}
                partNumber={pickedSim.partNumber}
                title={pickedSim.title}
                mcu={pickedSim.partNumber}
              />
            </div>
          </div>
        )}
      </section>

      <WorkspaceStage
        build={build}
        activeTab={activeTab}
        onTabChange={onTabChange}
        selectedModel={selectedModel}
        onSelectModel={onSelectModel}
        models={models}
        onRegenerate={(modelId) => onGenerateBuild(build.blueprint.prompt, modelId)}
        isGenerating={isGenerating}
        onOpenKeyModal={onOpenKeyModal}
      />

      <LedMatrixFooterCta />
    </main>
  );
}
