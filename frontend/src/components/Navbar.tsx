import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cpu, Database, KeyRound, Menu, X } from 'lucide-react';
import { CURATED_MODELS } from '../data/fallbackData';

interface NavbarProps {
  selectedModel: string;
  hasKey: boolean;
  liveConnected: boolean;
  onOpenKeyModal: () => void;
  onOpenProjectsModal: () => void;
}

export function Navbar({
  selectedModel,
  hasKey,
  liveConnected,
  onOpenKeyModal,
  onOpenProjectsModal,
}: NavbarProps) {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const modelShort =
    CURATED_MODELS.find((m) => m.id === selectedModel)?.id.split('/')[1]?.replace('-instruct', '') ||
    selectedModel.split('/').pop();

  const navItems = [
    { to: '/electronics', label: 'Electronics design' },
    { to: '/mechanical', label: 'Mechanical design' },
    { to: '/build', label: 'Firmware' },
    { to: '/simulate', label: '3D simulator' },
    { to: '/chat', label: 'AI Chat' },
    { to: '/components', label: 'Components' },
  ];

  return (
    <header className={`nav-wrapper ${scrolled ? 'scrolled' : ''}`}>
      <div className="nav-inner">
        <Link to="/" className="nav-brand" aria-label="AiEco Home">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="24" height="24" rx="7" stroke="currentColor" strokeWidth="2.1" />
            <path d="M8.5 19L14 8L19.5 19M10.5 15.2H17.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="21" cy="8" r="2" fill="#0b5fff" />
          </svg>
          <span>AiEco</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${location.pathname.startsWith(item.to) ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="slm-pill-btn"
            onClick={onOpenProjectsModal}
            title="Open Saved Projects DB & Upload PDF Datasheets"
          >
            <Database size={14} />
            <span>Projects</span>
          </button>

          <button
            type="button"
            className="slm-pill-btn"
            onClick={onOpenKeyModal}
            title="Configure NVIDIA NIM API Key & SLM Model"
          >
            <span className={`status-dot ${liveConnected || hasKey ? 'online' : ''}`} />
            <Cpu size={14} />
            <span>{modelShort}</span>
            <KeyRound size={13} />
          </button>

          <Link to="/build" className="btn-primary-pill" style={{ minHeight: '38px', padding: '0.45rem 1rem', fontSize: '0.84rem' }}>
            Try Studio
          </Link>

          <button
            type="button"
            className="circle-nav-btn mobile-nav-btn"
            style={{ width: 38, height: 38 }}
            aria-label="Toggle mobile navigation"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            borderTop: '1px solid var(--bp-border-light)',
            padding: '1rem 1.5rem 1.4rem',
            background: 'var(--bp-canvas)',
            display: 'grid',
            gap: '0.6rem',
          }}
        >
          {navItems.map((item) => (
            <Link key={item.to} to={item.to} className="nav-link" style={{ display: 'block' }}>
              {item.label}
            </Link>
          ))}
          <Link to="/circuit-design" className="nav-link">
            Circuit design
          </Link>
          <Link to="/perfboard-layout" className="nav-link">
            Perfboard layout
          </Link>
        </div>
      )}
    </header>
  );
}
