import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const COLS = 48;
const ROWS = 11;

export function LedMatrixFooterCta() {
  const [tick, setTick] = useState(0);
  const [patternMode, setPatternMode] = useState<'wave' | 'bars' | 'pulse'>('wave');

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => (t + 1) % 48), 110);
    return () => window.clearInterval(id);
  }, []);

  const isCellOn = (row: number, col: number): boolean => {
    if (patternMode === 'wave') {
      const y1 = Math.round(5 + 3.5 * Math.sin((col + tick) * 0.27));
      const y2 = Math.round(5 + 2.4 * Math.cos((col - tick * 0.6) * 0.42));
      return Math.abs(row - y1) <= 1 || row === y2;
    }
    if (patternMode === 'bars') {
      const h = 2 + Math.round(7 * (0.5 + 0.5 * Math.sin(col * 0.45 + tick * 0.35)));
      return row >= ROWS - h && col % 2 === 0;
    }
    const dist = Math.hypot((col - (tick % COLS)) * 0.55, row - 5);
    return dist < 3.6 || (col % 8 === 0 && row % 2 === 1);
  };

  return (
    <section className="home-final-cta-wrap">
      <div className="home-final-cta">
        <div className="home-final-cta-copy">
          <h2>Start building something physical.</h2>
          <p>
            Describe the hardware. Inspect the schematic, PCB, 3D enclosure, verified datasheet firmware, and physics limits — powered by NVIDIA open-source SLMs.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <Link to="/build" className="btn-primary-pill">
              Open SLM Workbench <ArrowRight size={17} />
            </Link>
            <Link to="/components" className="btn-secondary-pill">
              Browse verified components
            </Link>
          </div>
        </div>

        <div className="home-final-cta-display">
          <div
            className="home-final-cta-display-module"
            role="button"
            tabIndex={0}
            title="Click to cycle animated hardware LED matrix mode"
            onClick={() =>
              setPatternMode((m) => (m === 'wave' ? 'bars' : m === 'bars' ? 'pulse' : 'wave'))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setPatternMode((m) => (m === 'wave' ? 'bars' : m === 'bars' ? 'pulse' : 'wave'));
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <span className="matrix-screw tl" />
            <span className="matrix-screw tr" />
            <span className="matrix-screw bl" />
            <span className="matrix-screw br" />
            <div className="led-grid">
              {Array.from({ length: ROWS * COLS }).map((_, idx) => {
                const r = Math.floor(idx / COLS);
                const c = idx % COLS;
                return <i key={idx} className={`led-cell ${isCellOn(r, c) ? 'on' : ''}`} />;
              })}
            </div>
            <div
              className="mono"
              style={{
                marginTop: '0.85rem',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.62rem',
                color: '#a3a39c',
              }}
            >
              <span>MATRIX // 48×11 WS2812B-2020</span>
              <span>MODE: {patternMode.toUpperCase()} (CLICK TO CYCLE)</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
