import { useState } from 'react';
import { Activity } from 'lucide-react';

interface InteractiveRailScopeProps {
  railVoltageV?: number;
  peakCurrentMa?: number;
}

export function InteractiveRailScope({
  railVoltageV = 3.3,
  peakCurrentMa = 380,
}: InteractiveRailScopeProps) {
  const [pullupK, setPullupK] = useState(4.7);
  const [busCapPf, setBusCapPf] = useState(100);
  const [bulkCapUf, setBulkCapUf] = useState(10);

  // I2C specification: t_r = 0.8473 * R_p * C_bus (time from 0.3*VDD to 0.7*VDD)
  const riseTimeNs = 0.8473 * (pullupK * 1000) * (busCapPf * 1e-12) * 1e9;
  const rcTauNs = (pullupK * 1000) * (busCapPf * 1e-12) * 1e9;
  const fastModePass = riseTimeNs <= 300;
  const stdModePass = riseTimeNs <= 1000;

  // Bulk rail burst sag model: V_esr (I_peak * 0.12 ohm) + dV (I_peak * 2ms / C_bulk)
  const droopMv = Math.round(peakCurrentMa * 0.12 + (peakCurrentMa * 2.0) / Math.max(1, bulkCapUf));
  const vMin = Math.max(0, railVoltageV - droopMv / 1000);

  // Build data-driven I2C RC edge curve over 0..1200ns window mapped to SVG x=[12..248]
  const pts: string[] = [];
  for (let s = 0; s <= 24; s++) {
    const tNs = (s / 24) * 1200;
    const x = 12 + (s / 24) * 236;
    const norm = s < 3 ? 0 : 1 - Math.exp(-(tNs - 150) / Math.max(20, rcTauNs));
    const y = 46 - norm * 28;
    pts.push(`${s === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  const i2cPath = pts.join(' ');

  // Rail sag dip proportional to droopMv (clamped cleanly within lower lane y=[64..102])
  const sagPx = Math.min(26, Math.max(2, (droopMv / 350) * 24));
  const railPath = `M 12 76 H 96 Q 112 ${(76 + sagPx).toFixed(1)} 148 ${(76 + sagPx * 0.45).toFixed(1)} T 248 76`;

  return (
    <div style={{ background: '#111319', borderRadius: 12, padding: '0.85rem', border: '1px solid #242936', marginBottom: '0.9rem' }}>
      <div className="mono" style={{ fontSize: '0.66rem', color: '#f39783', fontWeight: 700, marginBottom: '0.5rem' }}>
        COMPUTED I2C RC &amp; BURST DROOP SCOPE (MATH-DRIVEN)
      </div>

      <svg viewBox="0 0 260 112" style={{ width: '100%', background: '#07080a', borderRadius: 10, border: '1px solid #22262c' }}>
        <path d={i2cPath} fill="none" stroke={stdModePass ? '#8bffbd' : '#ff7b72'} strokeWidth="1.9" />
        <path d={railPath} fill="none" stroke={droopMv < 150 ? '#f1cb58' : '#ff7b72'} strokeWidth="1.8" />
        <text x="12" y="13" fill={stdModePass ? '#8bffbd' : '#ff7b72'} fontSize="8.5" fontFamily="monospace">
          I2C tr = {Math.round(riseTimeNs)}ns ({fastModePass ? '400kHz OK' : stdModePass ? '100kHz ONLY' : 'TOO SLOW!'})
        </text>
        <text x="12" y="66" fill="#f1cb58" fontSize="8.5" fontFamily="monospace">
          Rail {railVoltageV.toFixed(2)}V → {vMin.toFixed(2)}V (-{droopMv}mV @ {Math.round(peakCurrentMa)}mA)
        </text>
      </svg>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem', marginTop: '0.6rem' }}>
        <label className="mono" style={{ fontSize: '0.6rem', color: '#b8bdc8' }}>
          R_pullup: {pullupK}kΩ
          <input type="range" min="1.0" max="22.0" step="0.5" value={pullupK} onChange={(e) => setPullupK(Number(e.target.value))} style={{ width: '100%' }} />
        </label>
        <label className="mono" style={{ fontSize: '0.6rem', color: '#b8bdc8' }}>
          C_bus: {busCapPf}pF
          <input type="range" min="40" max="360" step="20" value={busCapPf} onChange={(e) => setBusCapPf(Number(e.target.value))} style={{ width: '100%' }} />
        </label>
        <label className="mono" style={{ fontSize: '0.6rem', color: '#b8bdc8' }}>
          C_bulk: {bulkCapUf}uF
          <input type="range" min="1" max="100" step="1" value={bulkCapUf} onChange={(e) => setBulkCapUf(Number(e.target.value))} style={{ width: '100%' }} />
        </label>
      </div>
    </div>
  );
}

interface LiveSerialPlotterProps {
  lines: string[];
  isLiveUsb: boolean;
}

function extractNumericSample(line: string): number | null {
  // Strip leading timestamp like [12:04:55] before looking for sensor numbers
  const withoutTime = line.replace(/^\[\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:\s*[AP]M)?\]\s*/i, '');
  const kvMatch = withoutTime.match(/(?:=|:\s*)(-?\d+(?:\.\d+)?)/);
  if (kvMatch) return parseFloat(kvMatch[1]);
  const numMatch = withoutTime.match(/(-?\d+(?:\.\d+)?)\s*(?:ppm|cm|mm|v|mv|ma|a|c|%|hz|rpm)/i);
  if (numMatch) return parseFloat(numMatch[1]);
  return null;
}

export function LiveSerialPlotter({ lines, isLiveUsb }: LiveSerialPlotterProps) {
  const samples = lines
    .map(extractNumericSample)
    .filter((v): v is number => v !== null && Number.isFinite(v))
    .slice(-30);

  if (samples.length < 2) {
    return (
      <div className="mono" style={{ marginTop: '0.55rem', padding: '0.5rem 0.7rem', borderRadius: 9, background: '#111216', border: '1px solid #22252d', fontSize: '0.64rem', color: '#7d828f' }}>
        <Activity size={11} style={{ marginRight: 5, verticalAlign: 'middle' }} />
        Serial Plotter waits for &gt;= 2 numeric UART samples (e.g. <code>CO2=440</code> or <code>V=3.29</code>).
      </div>
    );
  }

  const minVal = Math.min(...samples);
  const maxVal = Math.max(...samples);
  const avgVal = samples.reduce((a, b) => a + b, 0) / samples.length;
  const span = maxVal - minVal || 1;

  const polyPoints = samples
    .map((val, idx) => {
      const x = 6 + (idx / Math.max(1, samples.length - 1)) * 228;
      const y = 44 - ((val - minVal) / span) * 34;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div style={{ marginTop: '0.55rem', padding: '0.55rem 0.7rem', borderRadius: 10, background: '#101217', border: '1px solid #232834' }}>
      <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.61rem', color: isLiveUsb ? '#8bffbd' : '#f1cb58', marginBottom: 4 }}>
        <span>{isLiveUsb ? 'LIVE USB PLOTTER' : 'SAMPLE FRAME PLOTTER'} ({samples.length} pts)</span>
        <span>Min {minVal.toFixed(1)} • Avg {avgVal.toFixed(1)} • Max {maxVal.toFixed(1)}</span>
      </div>
      <svg viewBox="0 0 240 50" style={{ width: '100%', height: 48, background: '#07080b', borderRadius: 6 }}>
        <polyline fill="none" stroke={isLiveUsb ? '#8bffbd' : '#89b8ff'} strokeWidth="1.8" points={polyPoints} />
      </svg>
    </div>
  );
}
