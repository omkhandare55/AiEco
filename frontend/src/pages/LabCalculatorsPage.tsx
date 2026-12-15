import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Cpu, Flame, Gauge, Sparkles, Zap } from 'lucide-react';
import { LedMatrixFooterCta } from '../components/LedMatrixFooterCta';

const E24_BASE = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0,
  3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
];

function nearestE24(ohms: number): number {
  if (!Number.isFinite(ohms) || ohms <= 0) return 0;
  let best = 10;
  let bestErr = Infinity;
  for (let exp = 0; exp <= 6; exp++) {
    const mult = Math.pow(10, exp);
    for (const base of E24_BASE) {
      const val = base * mult;
      const err = Math.abs(val - ohms);
      if (err < bestErr) {
        bestErr = err;
        best = val;
      }
    }
  }
  return Math.round(best * 10) / 10;
}

export function LabCalculatorsPage() {
  // 1. Voltage Divider / 5V -> 3.3V Safe Logic Shifter
  const [divVin, setDivVin] = useState(5.0);
  const [divR1k, setDivR1k] = useState(1.0);
  const [divR2k, setDivR2k] = useState(2.0);
  const divVout = divR1k + divR2k > 0 ? divVin * (divR2k / (divR1k + divR2k)) : 0;
  const divImA = divR1k + divR2k > 0 ? divVin / (divR1k + divR2k) : 0;
  const divZoutK = divR1k + divR2k > 0 ? (divR1k * divR2k) / (divR1k + divR2k) : 0;

  // 2. LED Series Resistor & Wattage
  const [ledVs, setLedVs] = useState(5.0);
  const [ledVf, setLedVf] = useState(2.0);
  const [ledImA, setLedImA] = useState(15.0);
  const ledRexact = ledVs > ledVf && ledImA > 0 ? ((ledVs - ledVf) / (ledImA / 1000)) : 0;
  const ledE24 = nearestE24(ledRexact);
  const ledIactual = ledE24 > 0 && ledVs > ledVf ? ((ledVs - ledVf) / ledE24) * 1000 : 0;
  const ledPmW = ledE24 > 0 ? Math.pow(ledIactual / 1000, 2) * ledE24 * 1000 : 0;

  // 3. I2C Pull-Up Bounds
  const [i2cV, setI2cV] = useState(3.3);
  const [i2cCbusPf, setI2cCbusPf] = useState(100);
  const [i2cMode, setI2cMode] = useState<'100k' | '400k'>('100k');
  const i2cMaxRiseNs = i2cMode === '100k' ? 1000 : 300;
  const i2cRpMin = ((i2cV - 0.4) / 0.003);
  const i2cRpMax = (i2cMaxRiseNs * 1e-9) / (0.8473 * (i2cCbusPf * 1e-12));

  // 4. LDO Thermal Calculator
  const [ldoVin, setLdoVin] = useState(12.0);
  const [ldoVout, setLdoVout] = useState(3.3);
  const [ldoImA, setLdoImA] = useState(350);
  const [ldoRth, setLdoRth] = useState(90); // AMS1117 SOT-223 default
  const [ldoTamb, setLdoTamb] = useState(25);
  const ldoPdiss = Math.max(0, ldoVin - ldoVout) * (ldoImA / 1000);
  const ldoTj = ldoTamb + ldoPdiss * ldoRth;

  // 5. NE555 Astable Timer
  const [t555RaK, setT555RaK] = useState(10.0);
  const [t555RbK, setT555RbK] = useState(47.0);
  const [t555CuF, setT555CuF] = useState(1.0);
  const raOhms = t555RaK * 1000;
  const rbOhms = t555RbK * 1000;
  const cFarad = t555CuF * 1e-6;
  const tHighMs = 0.693 * (raOhms + rbOhms) * cFarad * 1000;
  const tLowMs = 0.693 * rbOhms * cFarad * 1000;
  const tPeriodMs = tHighMs + tLowMs;
  const freqHz = tPeriodMs > 0 ? 1000 / tPeriodMs : 0;
  const dutyPct = raOhms + 2 * rbOhms > 0 ? ((raOhms + rbOhms) / (raOhms + 2 * rbOhms)) * 100 : 50;

  // SVG proportional 555 square wave points (2 periods over 260px width)
  const wPeriod = 120;
  const wHigh = Math.max(12, Math.min(wPeriod - 12, (dutyPct / 100) * wPeriod));
  const wavePath = `M 10 68 V 22 H ${10 + wHigh} V 68 H ${10 + wPeriod} V 22 H ${10 + wPeriod + wHigh} V 68 H 250`;

  return (
    <main className="components-container">
      <div className="cd-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>EE Lab Calculators</span>
      </div>

      <div style={{ maxWidth: 880, marginBottom: '2.25rem' }}>
        <div className="bp-hero-eyebrow" style={{ marginBottom: '0.75rem' }}>
          <span className="bp-hero-eyebrow-rule" />
          EXACT DETERMINISTIC ENGINEERING EQUATIONS • ZERO AI GUESSING
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem, 5vw, 4.3rem)', lineHeight: 0.96, letterSpacing: '-0.06em', margin: '0 0 1rem' }}>
          Electrical Lab Calculators
        </h1>
        <p style={{ fontSize: '1.08rem', lineHeight: 1.56, color: 'var(--bp-muted)', margin: 0 }}>
          Verify 5V-to-3.3V divider protection, LED E24 resistors, I2C pull-up bounds, LDO junction burn-out vs buck conversion, and NE555 timer frequency before touching a breadboard.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.35rem', marginBottom: '3rem' }}>
        {/* 1. Voltage Divider */}
        <section className="cd-card" style={{ padding: '1.4rem', borderRadius: 22, border: '1px solid var(--bp-border-light)', background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0b5fff', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Gauge size={14} /> 01 / VOLTAGE DIVIDER (5V → 3.3V)
            </span>
            <button
              type="button"
              onClick={() => { setDivVin(5.0); setDivR1k(1.0); setDivR2k(2.0); }}
              className="mono"
              style={{ border: '1px solid var(--bp-border)', background: '#f5f6f3', borderRadius: 999, padding: '0.2rem 0.6rem', fontSize: '0.62rem', cursor: 'pointer' }}
            >
              Preset: HC-SR04 1k/2k
            </button>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--bp-muted)', marginTop: 0 }}>
            <code>Vout = Vin × R2 / (R1 + R2)</code> — protect 3.3V ESP32/Pico pins from 5V sensor outputs.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.74rem' }}>
              Vin (V)
              <input type="number" step="0.1" value={divVin} onChange={(e) => setDivVin(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.74rem' }}>
              R1 Top (kΩ)
              <input type="number" step="0.1" min="0.01" value={divR1k} onChange={(e) => setDivR1k(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.74rem' }}>
              R2 Gnd (kΩ)
              <input type="number" step="0.1" min="0.01" value={divR2k} onChange={(e) => setDivR2k(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
          </div>
          <div style={{ background: divVout <= 3.6 ? '#e9f7ef' : '#fdecea', borderRadius: 12, padding: '0.85rem 1rem' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', fontWeight: 700, color: divVout <= 3.6 ? '#135737' : '#96241b' }}>
              Vout = {divVout.toFixed(2)} V
            </div>
            <div className="mono" style={{ fontSize: '0.7rem', marginTop: 4, color: '#454542' }}>
              {divVout <= 3.6 ? 'SAFE for 3.3V ESP32/RP2040 GPIO' : 'WARNING: Exceeds 3.6V MCU GPIO limit!'} • Bleed: {divImA.toFixed(2)} mA • Zout: {divZoutK.toFixed(2)} kΩ
            </div>
          </div>
        </section>

        {/* 2. LED Resistor + Wattage */}
        <section className="cd-card" style={{ padding: '1.4rem', borderRadius: 22, border: '1px solid var(--bp-border-light)', background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 700, color: '#285b47', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Zap size={14} /> 02 / LED SERIES RESISTOR (E24)
            </span>
            <button
              type="button"
              onClick={() => { setLedVs(3.3); setLedVf(2.0); setLedImA(10); }}
              className="mono"
              style={{ border: '1px solid var(--bp-border)', background: '#f5f6f3', borderRadius: 999, padding: '0.2rem 0.6rem', fontSize: '0.62rem', cursor: 'pointer' }}
            >
              Preset: 3.3V Red
            </button>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--bp-muted)', marginTop: 0 }}>
            <code>R = (Vs - Vf) / If</code> — picks nearest E24 resistor and checks 1/4W (250 mW) rating.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.74rem' }}>
              Vs Supply (V)
              <input type="number" step="0.1" value={ledVs} onChange={(e) => setLedVs(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.74rem' }}>
              LED Vf (V)
              <input type="number" step="0.1" value={ledVf} onChange={(e) => setLedVf(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.74rem' }}>
              Target If (mA)
              <input type="number" step="1" min="1" value={ledImA} onChange={(e) => setLedImA(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
          </div>
          <div style={{ background: ledPmW <= 200 ? '#e9f7ef' : '#fff3db', borderRadius: 12, padding: '0.85rem 1rem' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', fontWeight: 700, color: '#1c1c1c' }}>
              Use {ledE24} Ω <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>(exact {ledRexact.toFixed(0)} Ω)</span>
            </div>
            <div className="mono" style={{ fontSize: '0.7rem', marginTop: 4, color: '#454542' }}>
              Actual If: {ledIactual.toFixed(1)} mA • Resistor Power: {ledPmW.toFixed(1)} mW ({ledPmW <= 200 ? 'OK for 1/4W' : 'USE 1/2W RESISTOR!'})
            </div>
          </div>
        </section>

        {/* 3. LDO Thermal vs Buck Calculator */}
        <section className="cd-card" style={{ padding: '1.4rem', borderRadius: 22, border: '1px solid var(--bp-border-light)', background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 700, color: '#c4512b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Flame size={14} /> 03 / LDO HEAT &amp; BURNOUT CHECK
            </span>
            <button
              type="button"
              onClick={() => { setLdoVin(12.0); setLdoVout(3.3); setLdoImA(350); setLdoRth(90); }}
              className="mono"
              style={{ border: '1px solid var(--bp-border)', background: '#f5f6f3', borderRadius: 999, padding: '0.2rem 0.6rem', fontSize: '0.62rem', cursor: 'pointer' }}
            >
              12V → AMS1117 Test
            </button>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--bp-muted)', marginTop: 0 }}>
            <code>Tj = Tamb + (Vin - Vout) × Iload × RθJA</code> — see why high drop fries linear regulators!
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.45rem', marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.72rem' }}>
              Vin (V)
              <input type="number" step="0.5" value={ldoVin} onChange={(e) => setLdoVin(Number(e.target.value))} style={{ width: '100%', padding: '0.42rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.72rem' }}>
              Vout (V)
              <input type="number" step="0.1" value={ldoVout} onChange={(e) => setLdoVout(Number(e.target.value))} style={{ width: '100%', padding: '0.42rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.72rem' }}>
              Load (mA)
              <input type="number" step="25" value={ldoImA} onChange={(e) => setLdoImA(Number(e.target.value))} style={{ width: '100%', padding: '0.42rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.72rem' }}>
              RθJA (°C/W)
              <input type="number" step="10" value={ldoRth} onChange={(e) => setLdoRth(Number(e.target.value))} style={{ width: '100%', padding: '0.42rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.72rem' }}>
              Ambient (°C)
              <input type="number" step="5" value={ldoTamb} onChange={(e) => setLdoTamb(Number(e.target.value))} style={{ width: '100%', padding: '0.42rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
          </div>
          <div style={{ background: ldoTj < 105 ? '#e9f7ef' : ldoTj < 125 ? '#fff3db' : '#fdecea', borderRadius: 12, padding: '0.85rem 1rem' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', fontWeight: 700, color: ldoTj >= 125 ? '#96241b' : '#1c1c1c' }}>
              Tj ≈ {ldoTj.toFixed(1)} °C <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>({ldoPdiss.toFixed(2)} W wasted heat)</span>
            </div>
            <div className="mono" style={{ fontSize: '0.7rem', marginTop: 4, color: '#454542' }}>
              {ldoTj >= 125
                ? 'OVERHEATING (>125°C)! Switch to an LM2596 / TPS55289 switching buck!'
                : ldoTj >= 100
                  ? 'HOT — Add big copper pour or reduce Vin.'
                  : 'SAFE thermal headroom at ' + ldoTamb + '°C ambient.'}
            </div>
          </div>
        </section>

        {/* 4. I2C Pull-up Window */}
        <section className="cd-card" style={{ padding: '1.4rem', borderRadius: 22, border: '1px solid var(--bp-border-light)', background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0b5fff', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Cpu size={14} /> 04 / I2C PULL-UP WINDOW (TI SLVA689)
            </span>
            <select value={i2cMode} onChange={(e) => setI2cMode(e.target.value as '100k' | '400k')} style={{ fontSize: '0.72rem', borderRadius: 8, border: '1px solid var(--bp-border)', padding: '0.2rem 0.5rem' }}>
              <option value="100k">100 kHz Standard</option>
              <option value="400k">400 kHz Fast</option>
            </select>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--bp-muted)', marginTop: 0 }}>
            Too small violates 3 mA sink limit; too large rounds SDA/SCL rising edges above bus cap limits.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.74rem' }}>
              Bus Voltage (V)
              <input type="number" step="0.1" value={i2cV} onChange={(e) => setI2cV(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: '0.74rem' }}>
              Est. Bus Cap Cb (pF)
              <input type="number" step="20" min="20" max="400" value={i2cCbusPf} onChange={(e) => setI2cCbusPf(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
            </label>
          </div>
          <div style={{ background: '#eef4ff', borderRadius: 12, padding: '0.85rem 1rem' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 700, color: '#0c3b9e' }}>
              Valid Range: {Math.round(i2cRpMin)} Ω — {(i2cRpMax / 1000).toFixed(1)} kΩ
            </div>
            <div className="mono" style={{ fontSize: '0.7rem', marginTop: 4, color: '#394660' }}>
              Recommended E24: {i2cMode === '400k' ? '2.2 kΩ' : '4.7 kΩ'} per line to {i2cV.toFixed(1)}V rail
            </div>
          </div>
        </section>

        {/* 5. NE555 Astable Timer + Proportional Square Wave */}
        <section className="cd-card" style={{ padding: '1.4rem', borderRadius: 22, border: '1px solid var(--bp-border-light)', background: '#fff', gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.8rem' }}>
            <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 700, color: '#c4512b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Calculator size={14} /> 05 / NE555 ASTABLE OSCILLATOR &amp; DUTY CYCLE (TI SYMLINK NE555.PDF)
            </span>
            <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--bp-muted)' }}>
              f = 1.44 / ((RA + 2·RB) · C)
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', alignItems: 'center' }}>
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', marginBottom: '0.9rem' }}>
                <label style={{ fontSize: '0.74rem' }}>
                  RA (kΩ)
                  <input type="number" step="1" min="0.5" value={t555RaK} onChange={(e) => setT555RaK(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
                </label>
                <label style={{ fontSize: '0.74rem' }}>
                  RB (kΩ)
                  <input type="number" step="1" min="0.5" value={t555RbK} onChange={(e) => setT555RbK(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
                </label>
                <label style={{ fontSize: '0.74rem' }}>
                  C (uF)
                  <input type="number" step="0.1" min="0.001" value={t555CuF} onChange={(e) => setT555CuF(Number(e.target.value))} style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--bp-border)', marginTop: 4 }} />
                </label>
              </div>
              <div style={{ background: '#f5f5f2', borderRadius: 12, padding: '0.85rem 1rem' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700 }}>
                  {freqHz >= 1000 ? `${(freqHz / 1000).toFixed(2)} kHz` : `${freqHz.toFixed(2)} Hz`} • Duty {dutyPct.toFixed(1)}%
                </div>
                <div className="mono" style={{ fontSize: '0.7rem', marginTop: 4, color: '#454542' }}>
                  Period: {tPeriodMs.toFixed(2)} ms | THigh: {tHighMs.toFixed(2)} ms | TLow: {tLowMs.toFixed(2)} ms
                </div>
              </div>
            </div>

            <div>
              <div className="mono" style={{ fontSize: '0.66rem', color: 'var(--bp-muted)', marginBottom: 6 }}>
                CALCULATED PIN 3 OUTPUT WAVEFORM (DUTY = {dutyPct.toFixed(1)}%)
              </div>
              <svg viewBox="0 0 260 88" style={{ width: '100%', background: '#0b0d12', borderRadius: 12, border: '1px solid #262a34' }}>
                <path d={wavePath} fill="none" stroke="#8bffbd" strokeWidth="2.2" />
                <text x="12" y="14" fill="#9ec4ff" fontSize="8.5" fontFamily="monospace">
                  f={freqHz.toFixed(1)}Hz • T={tPeriodMs.toFixed(1)}ms
                </text>
              </svg>
            </div>
          </div>
        </section>
      </div>

      <div style={{ background: '#171920', color: '#fff', borderRadius: 22, padding: '1.35rem 1.6rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2.5rem' }}>
        <div>
          <div className="mono" style={{ fontSize: '0.7rem', color: '#8bffbd' }}>NEED HELP CHOOSING COMPONENTS FOR YOUR CIRCUIT?</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginTop: 4 }}>Open 07 AI Chat or explore the 28-part datasheet catalog.</div>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/chat" className="btn-primary-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={15} /> Open AI Copilot Chat
          </Link>
          <Link to="/components" className="btn-secondary-pill" style={{ background: '#262934', color: '#fff', borderColor: '#3a3f4f' }}>
            Browse 28 Parts
          </Link>
        </div>
      </div>

      <LedMatrixFooterCta />
    </main>
  );
}
