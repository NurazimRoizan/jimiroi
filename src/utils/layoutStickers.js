const MIN_CHAOS_WIDTH = 1100;
const MIN_CHAOS_HEIGHT = 740;
const SHADOW_PAD = 14;
const EDGE_PAD = 20;
const COLLISION_GAP = 14;

/**
 * Compute axis-aligned bounding box extents for a rotated rectangle plus hard shadow padding.
 */
function getRotatedExtents(width, height, deg) {
  const rad = (Math.abs(deg) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    rotW: width * cos + height * sin + SHADOW_PAD,
    rotH: width * sin + height * cos + SHADOW_PAD,
  };
}

function getEstimateSize(link) {
  if (link.image !== null) {
    return { width: 176, height: 176 };
  }
  return {
    width: Math.max(132, link.title.length * 11 + 48),
    height: 68,
  };
}

function rectsOverlap(a, b, gap) {
  return !(
    a.x2 + gap <= b.x1 ||
    b.x2 + gap <= a.x1 ||
    a.y2 + gap <= b.y1 ||
    b.y2 + gap <= a.y1
  );
}

function makeRect(cx, cy, rotW, rotH) {
  return {
    x1: cx - rotW / 2,
    y1: cy - rotH / 2,
    x2: cx + rotW / 2,
    y2: cy + rotH / 2,
  };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Compute zero-overlap absolute sticker coordinates for desktop Chaos Board mode.
 * Returns { fits: false, positionsById: {} } if the viewport is too small or any sticker collides.
 */
export function computeChaosLayout(links, viewport, measuredSizes = {}) {
  const { width: vw, height: vh } = viewport;

  if (vw < MIN_CHAOS_WIDTH || vh < MIN_CHAOS_HEIGHT) {
    return { fits: false, positionsById: {} };
  }

  const heroW = Math.min(540, vw * 0.42);
  const heroH = Math.min(200, vh * 0.28);
  const heroPad = 20;
  const heroZone = {
    x1: vw / 2 - heroW / 2 - heroPad,
    y1: vh / 2 - heroH / 2 - heroPad,
    x2: vw / 2 + heroW / 2 + heroPad,
    y2: vh / 2 + heroH / 2 + heroPad,
  };

  const dockW = Math.min(580, vw * 0.68);
  const dockH = 74;
  const dockZone = {
    x1: vw / 2 - dockW / 2,
    y1: vh - dockH - 16,
    x2: vw / 2 + dockW / 2,
    y2: vh,
  };

  const safeZones = [heroZone, dockZone];

  // Sort largest rotated area first so big image cards claim clean perimeter slots first.
  const prepared = links.map((link) => {
    const measured = measuredSizes[link.id];
    const size =
      measured && measured.width > 0 && measured.height > 0
        ? measured
        : getEstimateSize(link);
    const { rotW, rotH } = getRotatedExtents(size.width, size.height, link.chaosRotation);
    return {
      link,
      width: size.width,
      height: size.height,
      rotW,
      rotH,
      area: rotW * rotH,
    };
  });

  prepared.sort((a, b) => b.area - a.area);

  const placedRects = [];
  const positionsById = {};
  const maxRadius = Math.max(vw, vh);

  for (const item of prepared) {
    const { link, width, height, rotW, rotH } = item;
    const minCx = EDGE_PAD + rotW / 2;
    const maxCx = vw - EDGE_PAD - rotW / 2;
    const minCy = EDGE_PAD + rotH / 2;
    const maxCy = vh - EDGE_PAD - rotH / 2;

    if (minCx > maxCx || minCy > maxCy) {
      return { fits: false, positionsById: {} };
    }

    const baseCx = clamp(link.desktopAnchor.x * vw, minCx, maxCx);
    const baseCy = clamp(link.desktopAnchor.y * vh, minCy, maxCy);

    const isFree = (cx, cy) => {
      if (cx < minCx || cx > maxCx || cy < minCy || cy > maxCy) {
        return false;
      }
      const candidate = makeRect(cx, cy, rotW, rotH);
      for (const zone of safeZones) {
        if (rectsOverlap(candidate, zone, 0)) {
          return false;
        }
      }
      for (const placed of placedRects) {
        if (rectsOverlap(candidate, placed, COLLISION_GAP)) {
          return false;
        }
      }
      return true;
    };

    let chosenCx = null;
    let chosenCy = null;

    if (isFree(baseCx, baseCy)) {
      chosenCx = baseCx;
      chosenCy = baseCy;
    } else {
      outer: for (let r = 14; r <= maxRadius; r += 14) {
        for (let deg = 0; deg < 360; deg += 30) {
          const rad = (deg * Math.PI) / 180;
          const cx = baseCx + r * Math.cos(rad);
          const cy = baseCy + r * Math.sin(rad);
          if (isFree(cx, cy)) {
            chosenCx = cx;
            chosenCy = cy;
            break outer;
          }
        }
      }
    }

    if (chosenCx === null || chosenCy === null) {
      return { fits: false, positionsById: {} };
    }

    placedRects.push(makeRect(chosenCx, chosenCy, rotW, rotH));
    positionsById[link.id] = {
      left: Math.round(chosenCx - width / 2),
      top: Math.round(chosenCy - height / 2),
    };
  }

  return { fits: true, positionsById };
}
