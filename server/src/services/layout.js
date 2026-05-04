const { IMAGE_PRESETS, PAPER } = require("../config/presets");

function clampInteger(value, fallback, min, max) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function calculateLayout(options = {}) {
  const preset = IMAGE_PRESETS[options.presetKey] || IMAGE_PRESETS["1in"];
  const photo = { width: preset.width, height: preset.height };
  const paper = PAPER[options.orientation] || PAPER.portrait;
  const quantity = clampInteger(options.quantity, 1, 1, 99);
  const margin = clampInteger(options.margin, 0, 0, 300);
  const gap = clampInteger(options.gap, 0, 0, 300);
  const caption = options.caption || {};
  const captionOffset = caption.enabled ? clampInteger(caption.offset, 8, 0, 160) : 0;
  const captionTextHeight = caption.enabled ? Math.ceil((Number(caption.fontSize) || 28) * 1.35 + 8) : 0;
  const captionSpace = caption.enabled ? captionOffset + captionTextHeight : 0;
  const itemWidth = photo.width;
  const itemHeight = photo.height + captionSpace;

  const candidates = [];
  for (let cols = 1; cols <= quantity; cols += 1) {
    const rows = Math.ceil(quantity / cols);
    const neededWidth = cols * itemWidth + (cols - 1) * gap + margin * 2;
    const neededHeight = rows * itemHeight + (rows - 1) * gap + margin * 2;
    if (neededWidth <= paper.width && neededHeight <= paper.height) {
      const boxWidth = cols * itemWidth + (cols - 1) * gap;
      const boxHeight = rows * itemHeight + (rows - 1) * gap;
      const boxRatio = boxWidth / boxHeight;
      const paperRatio = paper.width / paper.height;
      const aspectPenalty = Math.abs(boxRatio - paperRatio) * 100000;
      const emptyBoxArea = paper.width * paper.height - boxWidth * boxHeight;
      const rowPenalty = rows > cols && paper.width > paper.height ? 50000 : 0;
      candidates.push({ cols, rows, score: emptyBoxArea + aspectPenalty + rowPenalty });
    }
  }

  if (!candidates.length) {
    return {
      paper,
      preset,
      photo,
      quantity,
      margin,
      gap,
      captionSpace,
      cols: 0,
      rows: 0,
      placements: [],
      warning: "จำนวนรูปหรือ margin/gap มากเกินกว่ากระดาษ 4x6 จะรองรับได้"
    };
  }

  candidates.sort((a, b) => a.score - b.score || b.cols - a.cols);
  const chosen = candidates[0];
  const { cols, rows } = chosen;

  const equalSpaceX = cols > 1 ? (paper.width - cols * itemWidth) / (cols + 1) : (paper.width - itemWidth) / 2;
  const useEqualX = cols > 1 && equalSpaceX >= margin && equalSpaceX >= gap;
  const gapX = useEqualX ? equalSpaceX : gap;
  const edgeX = cols > 1
    ? (useEqualX ? equalSpaceX : (paper.width - cols * itemWidth - (cols - 1) * gapX) / 2)
    : (paper.width - itemWidth) / 2;

  const equalSpaceY = rows > 1 ? (paper.height - rows * itemHeight) / (rows + 1) : (paper.height - itemHeight) / 2;
  const useEqualY = rows > 1 && equalSpaceY >= margin && equalSpaceY >= gap;
  const gapY = useEqualY ? equalSpaceY : gap;
  const edgeY = rows > 1
    ? (useEqualY ? equalSpaceY : (paper.height - rows * itemHeight - (rows - 1) * gapY) / 2)
    : (paper.height - itemHeight) / 2;

  const placements = Array.from({ length: quantity }, (_, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      index,
      x: Math.round(edgeX + col * (itemWidth + gapX)),
      y: Math.round(edgeY + row * (itemHeight + gapY)),
      width: photo.width,
      height: photo.height,
      captionY: Math.round(edgeY + row * (itemHeight + gapY) + photo.height + captionOffset),
      captionHeight: captionTextHeight
    };
  });

  return {
    paper,
    preset,
    photo,
    quantity,
    margin,
    gap,
    captionSpace,
    cols,
    rows,
    actualGapX: Math.round(gapX),
    actualGapY: Math.round(gapY),
    placements,
    warning: null
  };
}

module.exports = { calculateLayout };
