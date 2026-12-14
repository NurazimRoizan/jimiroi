import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

function StickerContent({ link, showTagline }) {
  return (
    <>
      {link.image && (
        <img
          className="sticker__img"
          src={link.image}
          alt=""
          width="80"
          height="80"
          decoding="async"
          draggable="false"
        />
      )}
      <span className="sticker__title">{link.title}</span>
      {showTagline && link.tagline && (
        <span className="sticker__tagline">{link.tagline}</span>
      )}
      <span className="sticker__host">{link.host}</span>
    </>
  );
}

export default function StickerLink({
  link,
  mode,
  position,
  zIndex,
  containerRef,
  onBringToFront,
  onMeasure,
}) {
  const linkRef = useRef(null);
  const didDragRef = useRef(false);
  const dragResetTimerRef = useRef(null);

  useEffect(() => {
    if (mode !== 'chaos' || !onMeasure || !linkRef.current) {
      return undefined;
    }

    const el = linkRef.current;
    const reportSize = () => {
      onMeasure(link.id, {
        width: el.offsetWidth,
        height: el.offsetHeight,
      });
    };

    reportSize();

    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(reportSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mode, link.id, onMeasure]);

  useEffect(() => {
    return () => {
      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
      }
    };
  }, []);

  const colorModifier = link.colorClass ? ` ${link.colorClass}` : '';
  const imageModifier = link.image ? ' sticker--with-image' : ' sticker--compact';

  if (mode === 'grid') {
    return (
      <li className="sticker-item">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`sticker sticker--grid${colorModifier}${imageModifier}`}
          style={{ '--grid-tilt': `${link.gridTilt}deg` }}
        >
          <StickerContent link={link} showTagline />
        </a>
      </li>
    );
  }

  const handleChaosClick = (e) => {
    if (didDragRef.current) {
      e.preventDefault();
    }
  };

  return (
    <li className="sticker-item sticker-item--chaos">
      <motion.a
        ref={linkRef}
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`sticker sticker--chaos${colorModifier}${imageModifier}`}
        draggable={false}
        drag
        dragConstraints={containerRef}
        dragMomentum={false}
        dragElastic={0.15}
        initial={{ rotate: link.chaosRotation, opacity: 1, scale: 0.94 }}
        animate={{
          rotate: link.chaosRotation,
          opacity: 1,
          scale: 1,
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        whileDrag={{
          scale: 1.1,
          rotate: link.chaosRotation + 6,
          filter: 'drop-shadow(12px 12px 0px rgba(0, 0, 0, 0.55))',
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        onDragStart={() => {
          if (dragResetTimerRef.current !== null) {
            window.clearTimeout(dragResetTimerRef.current);
            dragResetTimerRef.current = null;
          }
          didDragRef.current = true;
          if (onBringToFront) {
            onBringToFront(link.id);
          }
        }}
        onDragEnd={() => {
          dragResetTimerRef.current = window.setTimeout(() => {
            didDragRef.current = false;
            dragResetTimerRef.current = null;
          }, 120);
        }}
        onClick={handleChaosClick}
        style={{
          left: position?.left ?? 0,
          top: position?.top ?? 0,
          zIndex,
          transformOrigin: 'center center',
        }}
      >
        <StickerContent link={link} showTagline={false} />
      </motion.a>
    </li>
  );
}
