import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export function SiteFooter() {
  // Interactive mini arrow-key drone matching Tinkered AI's signature playful footer detail
  const [drone, setDrone] = useState({ x: 40, y: 12, tilt: 0 });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable)) {
        return;
      }
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      setDrone((prev) => {
        let nx = prev.x;
        let ny = prev.y;
        let nt = 0;
        if (e.key === 'ArrowLeft') {
          nx = Math.max(8, prev.x - 16);
          nt = -10;
        } else if (e.key === 'ArrowRight') {
          nx = Math.min(240, prev.x + 16);
          nt = 10;
        } else if (e.key === 'ArrowUp') {
          ny = Math.max(-8, prev.y - 12);
        } else if (e.key === 'ArrowDown') {
          ny = Math.min(34, prev.y + 12);
        }
        return { x: nx, y: ny, tilt: nt };
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <footer className="home-site-footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div style={{ maxWidth: 460 }}>
            <Link to="/" className="nav-brand" style={{ fontSize: '1.55rem' }}>
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="24" height="24" rx="7" stroke="currentColor" strokeWidth="2.1" />
                <path d="M8.5 19L14 8L19.5 19M10.5 15.2H17.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="21" cy="8" r="2" fill="#0b5fff" />
              </svg>
              <span>AiEco</span>
            </Link>
            <p style={{ marginTop: '1.2rem', fontSize: '1.02rem', lineHeight: 1.6, color: '#5a5a56' }}>
              End-to-end hardware design powered by open-source NVIDIA NIM SLMs, grounded component datasheets, deterministic physics verification, and LoRA domain fine-tuning.
            </p>
            <div
              style={{
                marginTop: '1.4rem',
                position: 'relative',
                height: 58,
                border: '1px dashed #c8c5bd',
                borderRadius: 14,
                padding: '0.45rem 0.75rem',
                overflow: 'hidden',
                background: 'rgba(255,255,255,0.45)',
              }}
            >
              <span className="mono" style={{ fontSize: '0.6rem', color: '#777772' }}>
                USE ARROW KEYS TO FLY THE BENCH QUAD
              </span>
              <div
                style={{
                  position: 'absolute',
                  left: drone.x,
                  top: drone.y + 14,
                  transform: `rotate(${drone.tilt}deg)`,
                  transition: 'all 0.14s ease-out',
                  pointerEvents: 'none',
                }}
              >
                <svg width="36" height="20" viewBox="0 0 36 20" fill="none">
                  <line x1="4" y1="6" x2="32" y2="6" stroke="#1c1c1c" strokeWidth="2" />
                  <rect x="13" y="4" width="10" height="7" rx="2" fill="#d46b38" />
                  <line x1="1" y1="3" x2="10" y2="3" stroke="#0b5fff" strokeWidth="2" strokeLinecap="round" />
                  <line x1="26" y1="3" x2="35" y2="3" stroke="#0b5fff" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </div>

          <div className="footer-nav-grid">
            <div>
              <h3>Workspace</h3>
              <ul>
                <li><Link to="/electronics">Electronics design</Link></li>
                <li><Link to="/mechanical">Mechanical design</Link></li>
                <li><Link to="/build">Firmware studio</Link></li>
                <li><Link to="/simulate">3D simulator</Link></li>
              </ul>
            </div>
            <div>
              <h3>Engineering</h3>
              <ul>
                <li><Link to="/calculators">EE lab calculators</Link></li>
                <li><Link to="/perfboard-layout">Perfboard layout</Link></li>
                <li><Link to="/components">Component catalog</Link></li>
                <li><Link to="/components/ads1115-adc">ADS1115 16-bit ADC guide</Link></li>
              </ul>
            </div>
            <div>
              <h3>NVIDIA NIM &amp; RAG</h3>
              <ul>
                <li><Link to="/chat">Live AI Engineering Chat</Link></li>
                <li><Link to="/build">PlatformIO Firmware Audit</Link></li>
                <li><Link to="/build">Hybrid PDF Datasheet RAG</Link></li>
                <li><Link to="/build">QLoRA fine-tuning pipeline</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>AiEco SLM Edition • Built with FastAPI, React, Vite &amp; NVIDIA NIM Open-Source SLMs</span>
          <div style={{ display: 'flex', gap: '1.25rem' }}>
            <Link to="/components">Datasheets</Link>
            <Link to="/build">Firmware Verifier</Link>
            <Link to="/simulate">3D Simulations</Link>
          </div>
        </div>
      </div>

      <div className="footer-wordmark" aria-hidden="true">
        AiEco
      </div>
    </footer>
  );
}
