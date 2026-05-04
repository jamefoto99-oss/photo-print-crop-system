export function getCropCanvasSize(image, preset) {
  if (!image || !preset) return { width: preset?.width || 300, height: preset?.height || 300 };
  return { width: preset.width, height: preset.height };
}

export function drawCropToCanvas(canvas, image, preset, crop, background, enhance) {
  if (!canvas || !image || !preset) return null;
  const size = getCropCanvasSize(image, preset);
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  const rotation = Number(crop.rotation || 0);
  const normalizedRotation = ((rotation % 180) + 180) % 180;
  const isQuarterTurn = normalizedRotation === 90;
  const rotatedWidth = isQuarterTurn ? image.naturalHeight : image.naturalWidth;
  const rotatedHeight = isQuarterTurn ? image.naturalWidth : image.naturalHeight;

  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = background || "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2 + Number(crop.offsetX || 0), canvas.height / 2 + Number(crop.offsetY || 0));
  ctx.rotate((rotation * Math.PI) / 180);
  const baseScale = Math.max(canvas.width / rotatedWidth, canvas.height / rotatedHeight);
  const scale = baseScale * Number(crop.zoom || 1);
  ctx.scale(scale, scale);
  ctx.filter = enhance ? "brightness(1.05) contrast(1.08) saturate(1.03)" : "none";
  ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
  ctx.restore();
  return canvas;
}
