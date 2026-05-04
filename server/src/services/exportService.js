const sharp = require("sharp");
const PDFDocument = require("pdfkit");
const { calculateLayout } = require("./layout");
const { PAPER_DPI } = require("../config/presets");
const { formatDateForFilename } = require("../utils/ids");

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseImageData(dataUrl) {
  const match = String(dataUrl || "").match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
  if (!match) {
    const error = new Error("รูป Crop ไม่ถูกต้อง");
    error.status = 400;
    throw error;
  }
  return Buffer.from(match[2], "base64");
}

function textXForAlign(placement, align) {
  if (align === "left") return placement.x;
  if (align === "right") return placement.x + placement.width;
  return placement.x + placement.width / 2;
}

function textAnchorForAlign(align) {
  if (align === "left") return "start";
  if (align === "right") return "end";
  return "middle";
}

function buildOverlaySvg(layout, options) {
  const border = options.border || {};
  const cutMark = options.cutMark || {};
  const caption = options.caption || {};
  const borderOpacity = Math.max(0, Math.min(1, Number(border.opacity ?? 100) / 100));
  const borderWidth = Number(border.width) || 1;
  const borderOffset = Math.max(0, Number(border.offset) || 0);
  const markLength = Number(cutMark.length) || 28;
  const markWidth = Number(cutMark.width) || 2;
  const markOffset = Math.max(0, Number(cutMark.offset) || 0);
  const captionFontSize = Number(caption.fontSize) || 28;
  const captionText = escapeXml(caption.text || options.imageId || "");
  const captionAlign = caption.align || "center";

  const pieces = [
    `<svg width="${layout.paper.width}" height="${layout.paper.height}" viewBox="0 0 ${layout.paper.width} ${layout.paper.height}" xmlns="http://www.w3.org/2000/svg">`
  ];

  for (const placement of layout.placements) {
    if (border.enabled) {
      pieces.push(`<rect x="${placement.x - borderOffset + borderWidth / 2}" y="${placement.y - borderOffset + borderWidth / 2}" width="${placement.width + borderOffset * 2 - borderWidth}" height="${placement.height + borderOffset * 2 - borderWidth}" fill="none" stroke="black" stroke-width="${borderWidth}" opacity="${borderOpacity}"/>`);
    }

    if (cutMark.enabled) {
      const x = placement.x - markOffset;
      const y = placement.y - markOffset;
      const right = placement.x + placement.width + markOffset;
      const bottom = placement.y + placement.height + markOffset;
      pieces.push(`<g stroke="black" stroke-width="${markWidth}" stroke-linecap="square" opacity="0.8">`);
      pieces.push(`<line x1="${x - markLength}" y1="${y}" x2="${x}" y2="${y}"/><line x1="${x}" y1="${y - markLength}" x2="${x}" y2="${y}"/>`);
      pieces.push(`<line x1="${right}" y1="${y}" x2="${right + markLength}" y2="${y}"/><line x1="${right}" y1="${y - markLength}" x2="${right}" y2="${y}"/>`);
      pieces.push(`<line x1="${x - markLength}" y1="${bottom}" x2="${x}" y2="${bottom}"/><line x1="${x}" y1="${bottom}" x2="${x}" y2="${bottom + markLength}"/>`);
      pieces.push(`<line x1="${right}" y1="${bottom}" x2="${right + markLength}" y2="${bottom}"/><line x1="${right}" y1="${bottom}" x2="${right}" y2="${bottom + markLength}"/>`);
      pieces.push(`</g>`);
    }

    if (caption.enabled && captionText) {
      pieces.push(`<text x="${textXForAlign(placement, captionAlign)}" y="${placement.captionY + captionFontSize}" font-family="Arial, Tahoma, sans-serif" font-size="${captionFontSize}" fill="black" text-anchor="${textAnchorForAlign(captionAlign)}">${captionText}</text>`);
    }
  }

  pieces.push("</svg>");
  return Buffer.from(pieces.join(""));
}

async function createPdfFromPng(pagePng, paper) {
  const widthPt = (paper.width / PAPER_DPI) * 72;
  const heightPt = (paper.height / PAPER_DPI) * 72;
  const chunks = [];
  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [widthPt, heightPt], margin: 0, autoFirstPage: true });
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", resolve);
    doc.on("error", reject);
    doc.image(pagePng, 0, 0, { width: widthPt, height: heightPt });
    doc.end();
  });
  return Buffer.concat(chunks);
}

async function renderExport(payload) {
  const layout = calculateLayout(payload);
  if (layout.warning) {
    const error = new Error(layout.warning);
    error.status = 400;
    throw error;
  }

  const imageBuffer = parseImageData(payload.imageData);
  let photo = sharp(imageBuffer)
    .resize(layout.photo.width, layout.photo.height, {
      fit: "contain",
      background: payload.background || "#ffffff"
    })
    .flatten({ background: payload.background || "#ffffff" });

  if (payload.enhance) {
    photo = photo.normalize().modulate({ brightness: 1.04, saturation: 1.03 }).sharpen();
  }

  const photoBuffer = await photo.png().toBuffer();
  const composites = layout.placements.map((placement) => ({
    input: photoBuffer,
    left: placement.x,
    top: placement.y
  }));

  const overlaySvg = buildOverlaySvg(layout, payload);
  composites.push({ input: overlaySvg, left: 0, top: 0 });

  const pagePng = await sharp({
    create: {
      width: layout.paper.width,
      height: layout.paper.height,
      channels: 4,
      background: "#ffffff"
    }
  }).composite(composites).png().toBuffer();

  const safeImageId = String(payload.imageId || "IMAGE001").replace(/[^A-Za-z0-9]/g, "").slice(0, 24) || "IMAGE001";
  const format = String(payload.format || "jpg").toLowerCase();
  const filenameBase = `${formatDateForFilename(new Date())}_${safeImageId}`;
  const extension = format === "jpeg" ? "jpg" : format;
  const filename = `${filenameBase}.${extension}`;
  let fileBuffer;
  let mimeType;

  if (extension === "pdf") {
    fileBuffer = await createPdfFromPng(pagePng, layout.paper);
    mimeType = "application/pdf";
  } else if (extension === "png") {
    fileBuffer = await sharp(pagePng).png({ compressionLevel: 9 }).withMetadata({ density: PAPER_DPI }).toBuffer();
    mimeType = "image/png";
  } else {
    fileBuffer = await sharp(pagePng).flatten({ background: "#ffffff" }).jpeg({ quality: 96, mozjpeg: true }).withMetadata({ density: PAPER_DPI }).toBuffer();
    mimeType = "image/jpeg";
  }

  return {
    filename,
    fileBuffer,
    mimeType,
    layout
  };
}

module.exports = { renderExport };
