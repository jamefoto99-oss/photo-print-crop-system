import { calculateLayout } from "../utils/layout";

function CutMarks({ placement, paper, mark }) {
  if (!mark.enabled) return null;
  const line = {
    position: "absolute",
    background: "rgba(0,0,0,0.78)"
  };
  const x = (placement.x / paper.width) * 100;
  const y = (placement.y / paper.height) * 100;
  const w = (placement.width / paper.width) * 100;
  const h = (placement.height / paper.height) * 100;
  const markX = (mark.length / paper.width) * 100;
  const markY = (mark.length / paper.height) * 100;
  const offsetX = ((mark.offset || 0) / paper.width) * 100;
  const offsetY = ((mark.offset || 0) / paper.height) * 100;
  const thicknessX = `${Math.max(1, mark.width)}px`;
  const leftMarkX = x - offsetX;
  const rightMarkX = x + w + offsetX;
  const topMarkY = y - offsetY;
  const bottomMarkY = y + h + offsetY;

  return (
    <>
      <span style={{ ...line, left: `${leftMarkX - markX}%`, top: `${topMarkY}%`, width: `${markX}%`, height: thicknessX }} />
      <span style={{ ...line, left: `${leftMarkX}%`, top: `${topMarkY - markY}%`, width: thicknessX, height: `${markY}%` }} />
      <span style={{ ...line, left: `${rightMarkX}%`, top: `${topMarkY}%`, width: `${markX}%`, height: thicknessX }} />
      <span style={{ ...line, left: `${rightMarkX}%`, top: `${topMarkY - markY}%`, width: thicknessX, height: `${markY}%` }} />
      <span style={{ ...line, left: `${leftMarkX - markX}%`, top: `${bottomMarkY}%`, width: `${markX}%`, height: thicknessX }} />
      <span style={{ ...line, left: `${leftMarkX}%`, top: `${bottomMarkY}%`, width: thicknessX, height: `${markY}%` }} />
      <span style={{ ...line, left: `${rightMarkX}%`, top: `${bottomMarkY}%`, width: `${markX}%`, height: thicknessX }} />
      <span style={{ ...line, left: `${rightMarkX}%`, top: `${bottomMarkY}%`, width: thicknessX, height: `${markY}%` }} />
    </>
  );
}

function BorderFrame({ placement, paper, border }) {
  if (!border.enabled) return null;
  const offset = Number(border.offset || 0);
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left: `${((placement.x - offset) / paper.width) * 100}%`,
        top: `${((placement.y - offset) / paper.height) * 100}%`,
        width: `${((placement.width + offset * 2) / paper.width) * 100}%`,
        height: `${((placement.height + offset * 2) / paper.height) * 100}%`,
        border: `${Math.max(1, border.width)}px solid rgba(0,0,0,${border.opacity / 100})`
      }}
    />
  );
}

export default function PaperPreview({
  croppedDataUrl,
  presetKey,
  quantity,
  orientation,
  margin,
  gap,
  border,
  cutMark,
  caption,
  photoSize
}) {
  const layout = calculateLayout({ presetKey, quantity, orientation, margin, gap, caption, photoSize });
  const paper = layout.paper;
  const textAlign = caption.align === "left" ? "left" : caption.align === "right" ? "right" : "center";

  return (
    <div className="panel flex h-full flex-col p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="font-bold text-gray-900">Preview กระดาษ 4x6</div>
          <div className="text-xs text-gray-500">
            {paper.width} x {paper.height} px · รูป {layout.photo.width} x {layout.photo.height} px · {layout.cols || 0} x {layout.rows || 0} ช่อง
          </div>
        </div>
        <div className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">300 DPI</div>
      </div>

      {layout.warning && (
        <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {layout.warning}
        </div>
      )}

      <div className="flex flex-1 items-center justify-center overflow-auto rounded-md bg-[#d9dee4] p-5">
        <div
          className="relative overflow-hidden bg-white shadow-lg"
          style={{
            width: paper.width > paper.height ? "92%" : "58%",
            maxWidth: paper.width > paper.height ? 760 : 520,
            aspectRatio: `${paper.width} / ${paper.height}`
          }}
        >
          {layout.placements.map((placement) => (
            <div key={placement.index}>
              <div
                className="absolute overflow-hidden bg-white"
                style={{
                  left: `${(placement.x / paper.width) * 100}%`,
                  top: `${(placement.y / paper.height) * 100}%`,
                  width: `${(placement.width / paper.width) * 100}%`,
                  height: `${(placement.height / paper.height) * 100}%`
                }}
              >
                {croppedDataUrl ? (
                  <img
                    src={croppedDataUrl}
                    alt="cropped"
                    className="h-full w-full object-contain"
                    draggable={false}
                    style={{ background: "#ffffff" }}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gray-100 text-xs text-gray-400">รูป</div>
                )}
              </div>
              <BorderFrame placement={placement} paper={paper} border={border} />
              <CutMarks placement={placement} paper={paper} mark={cutMark} />
              {caption.enabled && caption.text && (
                <div
                  className="absolute overflow-hidden px-1 text-black"
                  style={{
                    left: `${(placement.x / paper.width) * 100}%`,
                    top: `${(placement.captionY / paper.height) * 100}%`,
                    width: `${(placement.width / paper.width) * 100}%`,
                    height: `${(placement.captionHeight / paper.height) * 100}%`,
                    fontSize: `${Math.max(8, caption.fontSize / 5)}px`,
                    textAlign
                  }}
                >
                  {caption.text}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
