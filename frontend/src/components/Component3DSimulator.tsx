import { useEffect, useState } from 'react';
import {
  Activity,
  Flame,
  Layers,
  Power,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface Component3DSimulatorProps {
  componentSlug?: string;
  partNumber: string;
  title: string;
  subtitle?: string;
  interfaceType?: string;
  mcu?: string;
  pins?: Record<string, string>;
  voltageRange?: string;
  onTelemetryTick?: (line: string) => void;
}

type SimKind = 'co2' | 'motor' | 'power' | 'display' | 'imu-rf' | 'ic-sensor';

function detectSimKind(slug?: string, partNumber = '', title = ''): SimKind {
  const s = `${slug || ''} ${partNumber} ${title}`.toLowerCase();
  if (s.includes('scd41') || s.includes('co2') || s.includes('sht40')) return 'co2';
  if (s.includes('drv8316') || s.includes('as5048') || s.includes('quad') || s.includes('servo') || s.includes('robot') || s.includes('motor') || s.includes('stm32g4')) return 'motor';
  if (s.includes('tps55289') || s.includes('bq25895') || s.includes('ina228') || s.includes('ap2112') || s.includes('ams1117') || s.includes('lm2596') || s.includes('si2301') || s.includes('bench') || s.includes('bms')) return 'power';
  if (s.includes('ssd1306') || s.includes('ili9341') || s.includes('ws2812') || s.includes('ec11') || s.includes('oled') || s.includes('display')) return 'display';
  if (s.includes('esp32') || s.includes('nrf52') || s.includes('nrf91') || s.includes('lora') || s.includes('wifi') || s.includes('ble')) return 'imu-rf';
  return 'ic-sensor';
}

export function Component3DSimulator({
  componentSlug,
  partNumber,
  title,
  interfaceType,
  mcu = 'ESP32-C3',
  pins,
  voltageRange,
  onTelemetryTick,
}: Component3DSimulatorProps) {
  const simKind = detectSimKind(componentSlug, partNumber, title);

  // 3D Viewport camera state
  const [orbit, setOrbit] = useState({ rx: -28, ry: 30 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [autoRotate, setAutoRotate] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [thermalOverlay, setThermalOverlay] = useState(true);
  const [poweredOn, setPoweredOn] = useState(true);

  // Interactive physical simulation parameters per component kind
  const [co2Ppm, setCo2Ppm] = useState(445);
  const [irFlash, setIrFlash] = useState(false);
  const [targetRpm, setTargetRpm] = useState(1450);
  const [rotorDeg, setRotorDeg] = useState(0);
  const [loadAmps, setLoadAmps] = useState(1.4);
  const [vinVolts, setVinVolts] = useState(12.0);
  const [rfPulse, setRfPulse] = useState(true);
  const [rgbHue, setRgbHue] = useState(155);
  const [detentStep, setDetentStep] = useState(12);

  // Smooth animation loop for spinning rotor, auto-orbit, IR flash, and RF burst
  useEffect(() => {
    let frameId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (autoRotate && !dragging) {
        setOrbit((prev) => ({ ...prev, ry: ((prev.ry + dt * 26) % 360) }));
      }
      if (poweredOn && simKind === 'motor' && targetRpm > 0) {
        const degPerSec = Math.min(900, (targetRpm / 60) * 90);
        setRotorDeg((deg) => (deg + degPerSec * dt) % 360);
      }
      if (poweredOn && simKind === 'display') {
        setRgbHue((h) => (h + dt * 45) % 360);
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [autoRotate, dragging, poweredOn, simKind, targetRpm]);

  // Periodic CO2 photoacoustic IR emitter strobe + RF TX packet strobe
  useEffect(() => {
    if (!poweredOn) return;
    const id = window.setInterval(() => {
      setIrFlash(true);
      setTimeout(() => setIrFlash(false), 450);
      if (onTelemetryTick) {
        if (simKind === 'co2') {
          onTelemetryTick(`[3D-SIM] SCD41 IR strobe: CO2=${co2Ppm} ppm | I2C=0x62 | I_peak=205mA`);
        } else if (simKind === 'motor') {
          onTelemetryTick(`[3D-SIM] FOC Rotor=${targetRpm} RPM | Iq=${(targetRpm / 1200).toFixed(2)}A`);
        } else if (simKind === 'power') {
          onTelemetryTick(`[3D-SIM] VIN=${vinVolts.toFixed(1)}V | IOUT=${loadAmps.toFixed(2)}A | Tj=${(25 + loadAmps * 22).toFixed(1)}°C`);
        }
      }
    }, 2400);
    return () => window.clearInterval(id);
  }, [poweredOn, simKind, co2Ppm, targetRpm, vinVolts, loadAmps, onTelemetryTick]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    setDragOrigin({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - dragOrigin.x;
    const dy = e.clientY - dragOrigin.y;
    setDragOrigin({ x: e.clientX, y: e.clientY });
    setOrbit((prev) => ({
      rx: Math.max(-68, Math.min(25, prev.rx - dy * 0.42)),
      ry: prev.ry + dx * 0.48,
    }));
  };

  const handlePointerUp = () => setDragging(false);

  // Derived real-time thermal readout based on active physics parameters
  const calcThermalC = (() => {
    if (!poweredOn) return 24.8;
    if (simKind === 'power') return Math.round((25 + Math.pow(loadAmps, 1.55) * 16.5) * 10) / 10;
    if (simKind === 'motor') return Math.round((26 + (targetRpm / 3600) * 44) * 10) / 10;
    if (simKind === 'co2') return irFlash ? 39.4 : 33.8;
    if (simKind === 'imu-rf') return rfPulse ? 48.2 : 34.5;
    if (simKind === 'ic-sensor') return 29.4;
    return 36.2;
  })();

  const layerGap = exploded ? 36 : 8;
  const thermalColor =
    calcThermalC > 75
      ? 'rgba(255, 68, 58, 0.52)'
      : calcThermalC > 48
        ? 'rgba(241, 162, 58, 0.42)'
        : 'rgba(45, 155, 109, 0.25)';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateRows: 'auto minmax(340px, 1fr) auto',
        background: 'radial-gradient(circle at 50% 40%, #1d222c 0%, #0e1015 80%)',
        color: '#f5f5f0',
        height: '100%',
        minHeight: 455,
      }}
    >
      {/* Top 3D Controls Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.72rem 1rem',
          borderBottom: '1px solid rgba(255,255,255,0.09)',
          background: 'rgba(13, 15, 20, 0.85)',
        }}
      >
        <div className="mono" style={{ fontSize: '0.66rem', color: '#9ec4ff', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>3D SIM // {partNumber}</span>
          {voltageRange && <span style={{ color: '#8bffbd' }}>{voltageRange}</span>}
          <span style={{ color: '#6b707d' }}>|</span>
          <span>PITCH {Math.round(orbit.rx)}° • YAW {Math.round(orbit.ry % 360)}°</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem' }}>
          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: exploded ? '#0b5fff' : 'rgba(255,255,255,0.06)',
              color: '#fff',
              padding: '0.26rem 0.65rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.64rem',
              cursor: 'pointer',
            }}
          >
            <Layers size={11} /> Exploded 3D
          </button>

          <button
            type="button"
            onClick={() => setThermalOverlay((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: thermalOverlay ? '#d46b38' : 'rgba(255,255,255,0.06)',
              color: '#fff',
              padding: '0.26rem 0.65rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.64rem',
              cursor: 'pointer',
            }}
          >
            <Flame size={11} /> Thermal {calcThermalC}°C
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: autoRotate ? '#2d9b6d' : 'rgba(255,255,255,0.06)',
              color: '#fff',
              padding: '0.26rem 0.65rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.64rem',
              cursor: 'pointer',
            }}
          >
            <RotateCw size={11} /> Orbit
          </button>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.45, Math.round((z + 0.12) * 100) / 100))}
            title="Zoom in"
            style={{ borderRadius: 999, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: '#fff', padding: '0.25rem 0.5rem', cursor: 'pointer' }}
          >
            <ZoomIn size={12} />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Math.round((z - 0.12) * 100) / 100))}
            title="Zoom out"
            style={{ borderRadius: 999, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: '#fff', padding: '0.25rem 0.5rem', cursor: 'pointer' }}
          >
            <ZoomOut size={12} />
          </button>
          <button
            type="button"
            onClick={() => {
              setOrbit({ rx: -28, ry: 30 });
              setZoom(1);
            }}
            title="Reset 3D camera"
            style={{ borderRadius: 999, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: '#fff', padding: '0.25rem 0.5rem', cursor: 'pointer' }}
          >
            <RotateCcw size={12} />
          </button>

          <button
            type="button"
            onClick={() => setPoweredOn((p) => !p)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: poweredOn ? '#2d9b6d' : '#42424a',
              color: '#fff',
              padding: '0.26rem 0.68rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.64rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Power size={11} /> {poweredOn ? 'PWR ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Main 3D Perspective Projection Viewport */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{
          position: 'relative',
          perspective: '1100px',
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          cursor: dragging ? 'grabbing' : 'grab',
          userSelect: 'none',
          padding: '1.5rem',
        }}
      >
        {/* Subtle 3D Floor Reference Grid */}
        <div
          style={{
            position: 'relative',
            width: 340,
            height: 220,
            transformStyle: 'preserve-3d',
            transform: `scale(${zoom}) rotateX(${orbit.rx}deg) rotateY(${orbit.ry}deg)`,
            transition: dragging ? 'none' : 'transform 0.14s ease-out',
          }}
        >
          {/* Layer 0: Base Solder Mask / Carrier PCB */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 18,
              background: simKind === 'motor' ? '#192229' : '#18372a',
              border: '2px solid #2d9b6d',
              boxShadow: '0 26px 55px rgba(0,0,0,0.65), inset 0 0 0 2px rgba(255,255,255,0.06)',
              transform: 'translateZ(0px)',
              transformStyle: 'preserve-3d',
              padding: '1rem',
            }}
          >
            {/* Copper Mounting Standoffs / Pin Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', opacity: 0.9 }}>
              {[0, 1, 2, 3].map((p) => (
                <div
                  key={p}
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: '#f1cb58',
                    border: '2px solid #121513',
                  }}
                />
              ))}
            </div>

            {/* Bottom Pin Header Rail */}
            <div
              style={{
                position: 'absolute',
                bottom: 10,
                left: 20,
                right: 20,
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.58rem',
                color: '#c4edd7',
              }}
            >
              {(pins && Object.keys(pins).length > 0
                ? Object.entries(pins).slice(0, 4).map(([k, v]) => `${k}:${v}`)
                : ['VCC 3V3', 'GND', 'SDA', 'SCL']
              ).map((label) => (
                <span
                  key={label}
                  style={{
                    background: 'rgba(12, 16, 14, 0.72)',
                    padding: '2px 6px',
                    borderRadius: 4,
                    border: '1px solid #f1cb58',
                  }}
                >
                  {label}
                </span>
              ))}
            </div>

            {/* Thermal Heatmap Radial Layer */}
            {thermalOverlay && (
              <div
                style={{
                  position: 'absolute',
                  inset: 14,
                  borderRadius: 14,
                  background: `radial-gradient(circle at 50% 48%, ${thermalColor} 0%, transparent 72%)`,
                  pointerEvents: 'none',
                  transition: 'background 0.25s ease',
                }}
              />
            )}
          </div>

          {/* Layer 1: Raised Copper Routing & Passive Stage */}
          <div
            style={{
              position: 'absolute',
              inset: 14,
              borderRadius: 12,
              border: exploded ? '1px dashed rgba(226, 140, 101, 0.7)' : '1px solid transparent',
              background: exploded ? 'rgba(226, 140, 101, 0.08)' : 'transparent',
              transform: `translateZ(${layerGap}px)`,
              transition: 'transform 0.28s ease',
              pointerEvents: 'none',
            }}
          >
            <svg viewBox="0 0 310 190" style={{ width: '100%', height: '100%' }}>
              <path d="M 35 150 H 110 L 135 120 H 200" stroke="#e28c65" strokeWidth="2.5" fill="none" />
              <path d="M 35 162 H 122 L 152 132 H 235" stroke="#0b5fff" strokeWidth="2.5" fill="none" />
              <rect x="46" y="88" width="22" height="10" rx="2" fill="#d4a253" stroke="#111" />
              <rect x="46" y="104" width="22" height="10" rx="2" fill="#d4a253" stroke="#111" />
              <rect x="242" y="88" width="28" height="28" rx="4" fill="#1b1d24" stroke="#9ea0a8" />
            </svg>
          </div>

          {/* Layer 2: Hero Component 3D Silicone Package / Mechanical Assembly */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '48%',
              width: 175,
              height: 118,
              transform: `translate(-50%, -50%) translateZ(${layerGap * 2.4}px)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 0.28s ease',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {simKind === 'co2' && (
              <div
                style={{
                  width: 122,
                  height: 122,
                  borderRadius: 12,
                  background: 'linear-gradient(145deg, #d7b259 0%, #9f7c2f 100%)',
                  border: '2px solid #f7dc8d',
                  boxShadow: irFlash && poweredOn
                    ? '0 0 32px rgba(255, 82, 82, 0.72)'
                    : '0 14px 26px rgba(0,0,0,0.55)',
                  display: 'grid',
                  placeItems: 'center',
                  position: 'relative',
                }}
              >
                {/* Acoustic Photoacoustic Chamber Cavity */}
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: '50%',
                    background: '#171313',
                    border: '2px solid #f5d87e',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: irFlash && poweredOn ? '#ff4a4a' : '#4a1b1b',
                      boxShadow: irFlash && poweredOn ? '0 0 22px #ff4a4a' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  />
                </div>
                <span
                  className="mono"
                  style={{
                    position: 'absolute',
                    bottom: 6,
                    fontSize: '0.56rem',
                    fontWeight: 800,
                    color: '#191409',
                  }}
                >
                  {partNumber} • {co2Ppm} PPM
                </span>
              </div>
            )}

            {simKind === 'motor' && (
              <div
                style={{
                  width: 132,
                  height: 132,
                  borderRadius: '50%',
                  background: '#22262f',
                  border: '3px solid #d46b38',
                  boxShadow: '0 16px 32px rgba(0,0,0,0.65)',
                  display: 'grid',
                  placeItems: 'center',
                  position: 'relative',
                }}
              >
                {/* Spinning Rotor Hub */}
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: '50%',
                    border: '4px dashed #f1cb58',
                    transform: `rotate(${rotorDeg}deg)`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <div style={{ width: 6, height: 84, background: '#e28c65', borderRadius: 4, position: 'absolute' }} />
                  <div style={{ width: 84, height: 6, background: '#0b5fff', borderRadius: 4, position: 'absolute' }} />
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#f5f5f0', border: '2px solid #141414', zIndex: 2 }} />
                </div>
                <span className="mono" style={{ position: 'absolute', bottom: -20, fontSize: '0.62rem', color: '#f1cb58', background: '#111', padding: '2px 8px', borderRadius: 999 }}>
                  {poweredOn ? `${targetRpm} RPM` : 'STOPPED'}
                </span>
              </div>
            )}

            {simKind === 'power' && (
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <div
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, #2d3038 0%, #16181d 100%)',
                    border: '2px solid #8c909c',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: '0 14px 25px rgba(0,0,0,0.6)',
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.64rem', color: '#f1cb58', fontWeight: 700 }}>
                    4R7<br />INDUCTOR
                  </span>
                </div>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 8,
                    background: '#141519',
                    border: `2px solid ${poweredOn ? '#2d9b6d' : '#555'}`,
                    display: 'grid',
                    placeItems: 'center',
                    padding: 4,
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.58rem', color: '#8bffbd', textAlign: 'center' }}>
                    {partNumber.slice(0, 8)}<br />{loadAmps.toFixed(1)}A
                  </span>
                </div>
              </div>
            )}

            {simKind === 'display' && (
              <div
                style={{
                  width: 158,
                  height: 102,
                  borderRadius: 10,
                  background: '#090b0f',
                  border: '2px solid #6b7180',
                  boxShadow: poweredOn
                    ? `0 0 26px hsla(${rgbHue}, 85%, 60%, 0.45)`
                    : '0 12px 24px rgba(0,0,0,0.6)',
                  padding: '0.65rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <span className="mono" style={{ fontSize: '0.56rem', color: `hsl(${rgbHue}, 88%, 72%)` }}>
                  {partNumber} // {poweredOn ? 'ACTIVE' : 'SLEEP'}
                </span>
                <div className="mono" style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>
                  {poweredOn ? `STEP ${detentStep} • 60 FPS` : '-- OFF --'}
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: poweredOn
                      ? `linear-gradient(90deg, hsl(${rgbHue},90%,60%), hsl(${(rgbHue + 90) % 360},90%,60%))`
                      : '#25262b',
                  }}
                />
              </div>
            )}

            {simKind === 'imu-rf' && (
              <div
                style={{
                  width: 132,
                  height: 98,
                  borderRadius: 10,
                  background: 'linear-gradient(145deg, #c2c5ce 0%, #7d818c 100%)',
                  border: '2px solid #eceef2',
                  boxShadow: rfPulse && poweredOn ? '0 0 28px rgba(11, 95, 255, 0.5)' : '0 14px 26px rgba(0,0,0,0.55)',
                  display: 'grid',
                  placeItems: 'center',
                  position: 'relative',
                }}
              >
                <div style={{ textAlign: 'center', color: '#141518' }}>
                  <div className="mono" style={{ fontSize: '0.66rem', fontWeight: 800 }}>
                    {partNumber.slice(0, 12)}
                  </div>
                  <div className="mono" style={{ fontSize: '0.55rem', fontWeight: 600, marginTop: 2 }}>
                    {rfPulse && poweredOn ? '2.4GHz / SPI LIVE' : 'IDLE STANDBY'}
                  </div>
                </div>
                {rfPulse && poweredOn && (
                  <div
                    style={{
                      position: 'absolute',
                      right: -24,
                      top: 22,
                      width: 24,
                      height: 50,
                      borderRight: '3px solid #0b5fff',
                      borderRadius: '0 22px 22px 0',
                      boxShadow: '6px 0 18px rgba(11, 95, 255, 0.8)',
                    }}
                  />
                )}
              </div>
            )}

            {simKind === 'ic-sensor' && (
              <div
                style={{
                  width: 146,
                  height: 98,
                  borderRadius: 10,
                  background: 'linear-gradient(145deg, #1b222e 0%, #10141c 100%)',
                  border: '2px solid #2d9b6d',
                  boxShadow: poweredOn ? '0 0 22px rgba(45, 155, 109, 0.32)' : '0 14px 26px rgba(0,0,0,0.55)',
                  display: 'grid',
                  placeItems: 'center',
                  padding: '0.5rem',
                  textAlign: 'center',
                }}
              >
                <div className="mono" style={{ fontSize: '0.68rem', fontWeight: 800, color: '#fff' }}>
                  {partNumber.slice(0, 14)}
                </div>
                <div className="mono" style={{ fontSize: '0.54rem', color: poweredOn ? '#8bffbd' : '#777b84' }}>
                  {poweredOn ? (interfaceType || 'WIRE BUS ACTIVE').slice(0, 22) : 'POWER OFF'}
                </div>
                <div className="mono" style={{ fontSize: '0.52rem', color: '#9ec4ff' }}>
                  3D SILICON PREVIEW
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Interactive Physics Parameter Controls */}
      <div
        style={{
          padding: '0.78rem 1rem',
          background: 'rgba(13, 15, 20, 0.9)',
          borderTop: '1px solid rgba(255,255,255,0.09)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.85rem',
        }}
      >
        <div className="mono" style={{ fontSize: '0.68rem', color: '#c4edd7', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Activity size={13} />
          <span>
            {simKind === 'co2' && `CHAMBER CO₂: ${co2Ppm} ppm | Tj: ${calcThermalC}°C | ${mcu}`}
            {simKind === 'motor' && `ROTOR SPEED: ${targetRpm} RPM | 3-PH FOC | Tj: ${calcThermalC}°C`}
            {simKind === 'power' && `BUS VIN: ${vinVolts.toFixed(1)}V | LOAD: ${loadAmps.toFixed(1)}A | Tj: ${calcThermalC}°C`}
            {simKind === 'display' && `DISPLAY / DETENT: ${detentStep} | CHROMA: ${Math.round(rgbHue)}°`}
            {simKind === 'imu-rf' && `ATTITUDE P:${Math.round(orbit.rx)}° Y:${Math.round(orbit.ry % 360)}° | Tj: ${calcThermalC}°C`}
            {simKind === 'ic-sensor' && `${partNumber} | ${interfaceType || 'Wired IC'} | Tj: ${calcThermalC}°C`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {simKind === 'co2' && (
            <label className="mono" style={{ fontSize: '0.66rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              CO₂ PPM
              <input
                type="range"
                min="400"
                max="2500"
                step="25"
                value={co2Ppm}
                onChange={(e) => setCo2Ppm(Number(e.target.value))}
              />
            </label>
          )}
          {simKind === 'motor' && (
            <label className="mono" style={{ fontSize: '0.66rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              RPM
              <input
                type="range"
                min="0"
                max="3600"
                step="50"
                value={targetRpm}
                onChange={(e) => setTargetRpm(Number(e.target.value))}
              />
            </label>
          )}
          {simKind === 'power' && (
            <>
              <label className="mono" style={{ fontSize: '0.66rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                VIN
                <input
                  type="range"
                  min="5"
                  max="24"
                  step="1"
                  value={vinVolts}
                  onChange={(e) => setVinVolts(Number(e.target.value))}
                />
              </label>
              <label className="mono" style={{ fontSize: '0.66rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                LOAD A
                <input
                  type="range"
                  min="0.2"
                  max="4.5"
                  step="0.2"
                  value={loadAmps}
                  onChange={(e) => setLoadAmps(Number(e.target.value))}
                />
              </label>
            </>
          )}
          {simKind === 'display' && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setDetentStep((s) => s - 1)}
                style={{ border: '1px solid #444', background: '#1a1d24', color: '#fff', borderRadius: 6, padding: '2px 8px', cursor: 'pointer' }}
              >
                - Detent
              </button>
              <button
                type="button"
                onClick={() => setDetentStep((s) => s + 1)}
                style={{ border: '1px solid #444', background: '#1a1d24', color: '#fff', borderRadius: 6, padding: '2px 8px', cursor: 'pointer' }}
              >
                + Detent
              </button>
            </div>
          )}
          {simKind === 'imu-rf' && (
            <button
              type="button"
              onClick={() => setRfPulse((p) => !p)}
              style={{ border: '1px solid #0b5fff', background: rfPulse ? '#0b5fff' : 'transparent', color: '#fff', borderRadius: 999, padding: '3px 10px', fontSize: '0.64rem', cursor: 'pointer' }}
            >
              {rfPulse ? 'RF Burst: ON' : 'RF Burst: OFF'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
