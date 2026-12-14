import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import StickerLink from './components/StickerLink';
import { LINKS } from './data/links';
import { computeChaosLayout } from './utils/layoutStickers';

const PROJECT_LINKS = LINKS.filter((item) => item.category === 'project');
const COMPACT_LINKS = LINKS.filter((item) => item.category === 'link');

function getViewportSize() {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  return { width: window.innerWidth, height: window.innerHeight };
}

function App() {
  const [viewport, setViewport] = useState(getViewportSize);
  const [viewPreference, setViewPreference] = useState('auto');
  const [measuredSizes, setMeasuredSizes] = useState({});
  const [resetNonce, setResetNonce] = useState(0);
  const [zMap, setZMap] = useState({});

  const containerRef = useRef(null);
  const topZRef = useRef(20);

  useEffect(() => {
    const handleResize = () => {
      setViewport(getViewportSize());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleMeasure = useCallback((id, size) => {
    setMeasuredSizes((prev) => {
      const existing = prev[id];
      if (existing && existing.width === size.width && existing.height === size.height) {
        return prev;
      }
      return { ...prev, [id]: size };
    });
  }, []);

  const handleBringToFront = useCallback((id) => {
    topZRef.current += 1;
    const nextZ = topZRef.current;
    setZMap((prev) => ({ ...prev, [id]: nextZ }));
  }, []);

  const handleResetBoard = useCallback(() => {
    setResetNonce((n) => n + 1);
    setZMap({});
  }, []);

  const chaosLayout = useMemo(
    () => computeChaosLayout(LINKS, viewport, measuredSizes),
    [viewport, measuredSizes],
  );

  const canUseChaos = chaosLayout.fits;
  const activeMode = canUseChaos && viewPreference !== 'grid' ? 'chaos' : 'grid';

  if (activeMode === 'chaos') {
    return (
      <MotionConfig reducedMotion="user">
        <div ref={containerRef} className="app app--chaos">
          <header className="canvas-hero">
            <motion.div
              className="canvas-hero__inner"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.55, type: 'spring', bounce: 0.4 }}
            >
              <h1 className="hero-title">JIMIROI</h1>
              <p className="hero-subtitle">PROJECTS BY NURAZIM ROIZAN</p>
            </motion.div>
          </header>

          <main className="canvas-main">
            <nav aria-label="Projects and links">
              <ul role="list" className="chaos-list">
                {LINKS.map((link) => (
                  <StickerLink
                    key={`${link.id}-${resetNonce}`}
                    link={link}
                    mode="chaos"
                    position={chaosLayout.positionsById[link.id]}
                    zIndex={zMap[link.id] ?? 10}
                    containerRef={containerRef}
                    onBringToFront={handleBringToFront}
                    onMeasure={handleMeasure}
                  />
                ))}
              </ul>
            </nav>
          </main>

          <div className="control-dock" role="region" aria-label="Board controls">
            <span className="dock-hint">DRAG STICKERS • CLICK TO OPEN</span>
            <button type="button" className="dock-btn" onClick={handleResetBoard}>
              RESET
            </button>
            <button
              type="button"
              className="dock-btn dock-btn--accent"
              onClick={() => setViewPreference('grid')}
            >
              GRID VIEW
            </button>
          </div>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app app--grid">
        <header className="site-header">
          <h1 className="hero-title hero-title--grid">JIMIROI</h1>
          <p className="hero-subtitle">CREATIVE SANDBOX &amp; PROJECTS BY NURAZIM ROIZAN</p>
          {canUseChaos && (
            <button
              type="button"
              className="dock-btn dock-btn--accent header-mode-btn"
              onClick={() => setViewPreference('chaos')}
            >
              CHAOS BOARD
            </button>
          )}
        </header>

        <main className="board-main">
          <nav aria-label="Projects and links">
            <section aria-labelledby="projects-heading" className="board-section">
              <h2 id="projects-heading" className="section-label">
                PROJECTS
              </h2>
              <ul role="list" className="sticker-grid sticker-grid--projects">
                {PROJECT_LINKS.map((link) => (
                  <StickerLink key={link.id} link={link} mode="grid" />
                ))}
              </ul>
            </section>

            <section aria-labelledby="more-heading" className="board-section">
              <h2 id="more-heading" className="section-label">
                LABS &amp; SOCIALS
              </h2>
              <ul role="list" className="sticker-grid sticker-grid--compact">
                {COMPACT_LINKS.map((link) => (
                  <StickerLink key={link.id} link={link} mode="grid" />
                ))}
              </ul>
            </section>
          </nav>
        </main>

        <footer className="site-footer">Nurazim Roizan • jimiroi.com</footer>
      </div>
    </MotionConfig>
  );
}

export default App;
