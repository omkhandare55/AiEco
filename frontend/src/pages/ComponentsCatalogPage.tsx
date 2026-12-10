import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Cpu, Search } from 'lucide-react';
import { LedMatrixFooterCta } from '../components/LedMatrixFooterCta';
import { fetchComponents } from '../services/api';
import { ComponentDetail } from '../types/hardware';

interface ComponentsCatalogPageProps {
  onLoadPromptIntoStudio: (prompt: string) => void;
}

export function ComponentsCatalogPage({ onLoadPromptIntoStudio }: ComponentsCatalogPageProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [categories, setCategories] = useState<Array<{ id: string; name: string; description: string }>>([]);
  const [components, setComponents] = useState<ComponentDetail[]>([]);

  useEffect(() => {
    let active = true;
    fetchComponents(selectedCategory, query).then((res) => {
      if (!active) return;
      setCategories(res.categories);
      setComponents(res.components);
    });
    return () => {
      active = false;
    };
  }, [selectedCategory, query]);

  return (
    <main className="components-container">
      <div className="cd-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Components Library</span>
      </div>

      <div style={{ maxWidth: 880, marginBottom: '2.5rem' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.8rem, 5.5vw, 4.9rem)', lineHeight: 0.94, letterSpacing: '-0.068em', margin: '0 0 1.25rem' }}>
          Grounded component pinouts, wiring &amp; datasheet rules.
        </h1>
        <p style={{ fontSize: '1.12rem', lineHeight: 1.58, color: 'var(--bp-muted)', margin: 0 }}>
          Every part indexed here doubles as live RAG context for the NVIDIA SLM firmware generator — ensuring exact I2C addresses, voltage domains, pull-ups, and verified PlatformIO libraries.
        </p>
      </div>

      {/* Search + Category Pills */}
      <div
        style={{
          background: '#f5f5f2',
          border: '1px solid var(--bp-border-light)',
          borderRadius: '20px',
          padding: '1rem 1.2rem',
          marginBottom: '2.5rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            background: '#fff',
            border: '1px solid var(--bp-border)',
            borderRadius: '14px',
            padding: '0.65rem 1rem',
            marginBottom: '0.95rem',
          }}
        >
          <Search size={18} color="#65645f" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by part number, I2C address (0x62), protocol, or keyword (e.g. SCD41, FOC, RP2040, USB-C)…"
            style={{
              flex: 1,
              border: 0,
              outline: 0,
              fontSize: '0.96rem',
              background: 'transparent',
            }}
          />
          <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--bp-muted)' }}>
            {components.length} PARTS
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="workflow-tab-btn"
            style={{
              minHeight: 34,
              padding: '0.35rem 0.85rem',
              fontSize: '0.76rem',
              background: selectedCategory === 'all' ? '#1c1c1c' : '#e6e6e1',
              color: selectedCategory === 'all' ? '#fff' : '#4a4a46',
            }}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className="workflow-tab-btn"
              style={{
                minHeight: 34,
                padding: '0.35rem 0.85rem',
                fontSize: '0.76rem',
                background: selectedCategory === cat.id ? '#1c1c1c' : '#e6e6e1',
                color: selectedCategory === cat.id ? '#fff' : '#4a4a46',
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Verified Components */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.15rem' }}>
        {components.map((comp) => (
          <article
            key={comp.slug}
            style={{
              background: 'var(--bp-card)',
              border: '1px solid var(--bp-border-light)',
              borderRadius: '24px',
              padding: '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                <span
                  className="mono"
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    background: '#e5f6ee',
                    color: '#285b47',
                    padding: '0.24rem 0.6rem',
                    borderRadius: 999,
                    textTransform: 'uppercase',
                  }}
                >
                  {comp.category}
                </span>
                <code className="mono" style={{ fontSize: '0.7rem', color: 'var(--bp-muted)' }}>
                  {comp.part_number}
                </code>
              </div>

              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.32rem', margin: '0 0 0.45rem', letterSpacing: '-0.03em' }}>
                {comp.name}
              </h2>
              <p style={{ fontSize: '0.88rem', lineHeight: 1.52, color: 'var(--bp-muted)', margin: 0 }}>
                {comp.short_summary}
              </p>

              <div className="cd-pill-row" style={{ marginTop: '0.9rem', marginBottom: 0 }}>
                <span className="cd-spec-pill">{comp.interface}</span>
                {comp.i2c_address && <span className="cd-spec-pill">I2C {comp.i2c_address}</span>}
                <span className="cd-spec-pill">{comp.supply_v}V Logic {comp.logic_v}V</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', borderTop: '1px solid #deded9', paddingTop: '0.9rem' }}>
              <Link
                to={`/components/${comp.slug}`}
                className="btn-primary-pill"
                style={{ flex: 1, minHeight: 38, fontSize: '0.78rem', padding: '0.45rem 0.85rem' }}
              >
                Pinout &amp; Code <ArrowRight size={14} />
              </Link>
              <button
                type="button"
                className="btn-secondary-pill"
                style={{ minHeight: 38, fontSize: '0.78rem', padding: '0.45rem 0.85rem' }}
                onClick={() => {
                  onLoadPromptIntoStudio(`Build a verified hardware node using ${comp.name} (${comp.part_number}) with telemetry and safe power regulation.`);
                  navigate('/');
                }}
              >
                <Cpu size={14} /> Use in Build
              </button>
            </div>
          </article>
        ))}
      </div>

      <LedMatrixFooterCta />
    </main>
  );
}
