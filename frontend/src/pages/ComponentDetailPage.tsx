import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Copy, Cpu } from 'lucide-react';
import { Component3DSimulator } from '../components/Component3DSimulator';
import { fetchComponentDetail } from '../services/api';
import { ComponentDetail } from '../types/hardware';

interface ComponentDetailPageProps {
  onLoadPromptIntoStudio: (prompt: string) => void;
}

export function ComponentDetailPage({ onLoadPromptIntoStudio }: ComponentDetailPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [comp, setComp] = useState<ComponentDetail | null>(null);
  const [board, setBoard] = useState<'ESP32 DevKit V1' | 'Arduino Uno' | 'Raspberry Pi Pico'>('ESP32 DevKit V1');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetchComponentDetail(slug).then((data) => setComp(data));
  }, [slug]);

  if (!comp) {
    return (
      <main className="components-container">
        <p className="mono">Loading datasheet guide...</p>
      </main>
    );
  }

  const wiringRows = comp.wiring[board] || Object.values(comp.wiring)[0] || [];
  const codeText = comp.code_snippets[board] || Object.values(comp.code_snippets)[0] || '// No snippet';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(codeText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <main className="components-container">
      <nav className="cd-breadcrumb" aria-label="Breadcrumb">
        <Link to="/components">Components</Link>
        <span>/</span>
        <span>{comp.category}</span>
        <span>/</span>
        <span>{comp.part_number}</span>
      </nav>

      {/* Hero Split */}
      <section className="cd-hero-grid">
        <div>
          <code className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--bp-copper-text)' }}>
            {comp.manufacturer.toUpperCase()} • {comp.part_number}
          </code>
          <h1>{comp.name}</h1>
          <p style={{ fontSize: '1.12rem', lineHeight: 1.56, color: '#4d4d48' }}>{comp.short_summary}</p>

          <div className="cd-pill-row">
            <span className="cd-spec-pill">{comp.interface}</span>
            {comp.i2c_address && <span className="cd-spec-pill">I2C {comp.i2c_address}</span>}
            <span className="cd-spec-pill">{comp.voltage_range}</span>
            <span className="cd-spec-pill">Peak {comp.current_peak_ma} mA</span>
            <span className="cd-spec-pill">{comp.package}</span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
            <button
              type="button"
              className="btn-primary-pill"
              onClick={() => {
                onLoadPromptIntoStudio(`Design a hardware project integrating ${comp.name} (${comp.part_number}) with safe power & verified firmware.`);
                navigate('/');
              }}
            >
              <Cpu size={16} /> Build with {comp.part_number} <ArrowRight size={15} />
            </button>
            <a href="#code" className="btn-secondary-pill">
              Jump to verified code
            </a>
            {comp.datasheet_url && (
              <a
                href={comp.datasheet_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-pill"
              >
                Official Datasheet ↗
              </a>
            )}
          </div>
        </div>

        {/* Interactive 3D Hardware Package & Physics Simulation */}
        <div
          style={{
            background: '#f1f1ee',
            borderRadius: '28px',
            padding: '1rem',
            border: '1px solid var(--bp-border-light)',
          }}
        >
          <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid #2a2c34' }}>
            <Component3DSimulator
              componentSlug={comp.slug}
              partNumber={comp.part_number}
              title={comp.name}
              interfaceType={comp.interface}
              voltageRange={comp.voltage_range}
            />
          </div>
          <div
            className="mono"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '0.7rem 0.5rem 0.15rem',
              fontSize: '0.68rem',
              color: '#5f5e59',
            }}
          >
            <span>RθJA: {comp.theta_ja_c_per_w}°C/W • Tj max: {comp.max_junction_c}°C</span>
            <span>LIB: {comp.library_name}</span>
          </div>
        </div>
      </section>

      {/* Pinout Table */}
      <section className="cd-section-row" id="pinout" style={{ marginTop: '2.5rem' }}>
        <h2>Pinout</h2>
        <div className="cd-table-wrap">
          <table className="cd-table">
            <thead>
              <tr>
                <th>Pin</th>
                <th>Function</th>
                <th>Electrical Type</th>
              </tr>
            </thead>
            <tbody>
              {comp.pinout.map((p) => (
                <tr key={p.pin}>
                  <td><code>{p.pin}</code></td>
                  <td>{p.function}</td>
                  <td>{p.type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Board-Selectable Wiring & Firmware Code */}
      <section className="cd-section-row" id="wiring">
        <div>
          <h2>Wiring &amp; Firmware</h2>
          <p style={{ color: 'var(--bp-muted)', fontSize: '0.94rem', lineHeight: 1.55, marginTop: '0.75rem' }}>
            Switch target board to inspect schematic connections and compilable initialization code.
          </p>
        </div>
        <div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {(['ESP32 DevKit V1', 'Arduino Uno', 'Raspberry Pi Pico'] as const).map((b) => (
              <button
                key={b}
                type="button"
                className="workflow-tab-btn"
                style={{
                  background: board === b ? '#1c1c1c' : '#ecece7',
                  color: board === b ? '#fff' : '#4a4a46',
                  minHeight: 38,
                }}
                onClick={() => setBoard(b)}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="cd-table-wrap" style={{ marginBottom: '1.5rem' }}>
            <table className="cd-table">
              <thead>
                <tr>
                  <th>Sensor Signal</th>
                  <th>{board} Connection</th>
                </tr>
              </thead>
              <tbody>
                {wiringRows.map((w, i) => (
                  <tr key={i}>
                    <td><code>{w.signal}</code></td>
                    <td>{w.target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div id="code" style={{ background: '#111216', borderRadius: '18px', overflow: 'hidden', border: '1px solid #2b2d36' }}>
            <div style={{ padding: '0.75rem 1.1rem', borderBottom: '1px solid #262932', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono" style={{ fontSize: '0.7rem', color: '#8bffbd' }}>
                {comp.library_include.replace('\n', ' ')} • {board}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  border: 0,
                  borderRadius: 8,
                  padding: '0.32rem 0.7rem',
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy snippet'}
              </button>
            </div>
            <pre style={{ margin: 0, padding: '1.15rem', color: '#e6edf3', fontFamily: 'var(--font-mono)', fontSize: '0.79rem', lineHeight: 1.6, overflowX: 'auto' }}>
              {codeText}
            </pre>
          </div>
        </div>
      </section>

      {/* Do / Don't Rules */}
      <section className="cd-section-row" id="rules">
        <h2>Electrical Rules</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          <div className="ledger-card">
            <h4 style={{ marginTop: 0 }}>Do</h4>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '0.55rem', fontSize: '0.88rem', lineHeight: 1.5 }}>
              {comp.rules_do.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
          <div className="ledger-card warn">
            <h4 style={{ marginTop: 0 }}>Don&apos;t</h4>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '0.55rem', fontSize: '0.88rem', lineHeight: 1.5 }}>
              {comp.rules_dont.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* Specs & Common Mistakes */}
      <section className="cd-section-row" id="mistakes">
        <h2>Common Mistakes</h2>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {comp.common_mistakes.map((m) => (
            <div key={m.title} style={{ borderBottom: '1px solid var(--bp-border)', paddingBottom: '1rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem', margin: '0 0 0.4rem' }}>{m.title}</h3>
              <p style={{ margin: 0, color: 'var(--bp-muted)', fontSize: '0.94rem', lineHeight: 1.58 }}>{m.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
