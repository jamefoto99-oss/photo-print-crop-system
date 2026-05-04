import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Crosshair } from "lucide-react";
import { drawCropToCanvas, getCropCanvasSize } from "../utils/canvasCrop";

const CropEditor = forwardRef(function CropEditor({
  imageUrl,
  preset,
  crop,
  setCrop,
  background,
  enhance,
  onRendered
}, ref) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const dragRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [sourceSize, setSourceSize] = useState(null);

  useEffect(() => {
    setReady(false);
    if (!imageUrl) {
      imageRef.current = null;
      setSourceSize(null);
      return;
    }
    const image = new Image();
    image.onload = () => {
      imageRef.current = image;
      setSourceSize({ width: image.naturalWidth, height: image.naturalHeight });
      setReady(true);
    };
    image.src = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    if (!ready || !canvasRef.current || !imageRef.current) return;
    drawCropToCanvas(canvasRef.current, imageRef.current, preset, crop, background, enhance);
    onRendered?.(canvasRef.current.toDataURL("image/png", 1), {
      width: canvasRef.current.width,
      height: canvasRef.current.height
    });
  }, [ready, preset, crop, background, enhance, onRendered]);

  useImperativeHandle(ref, () => ({
    getDataUrl() {
      if (!canvasRef.current || !imageRef.current) return null;
      drawCropToCanvas(canvasRef.current, imageRef.current, preset, crop, background, enhance);
      return canvasRef.current.toDataURL("image/png", 1);
    },
    getSize() {
      if (!imageRef.current) return { width: preset.width, height: preset.height };
      return getCropCanvasSize(imageRef.current, preset);
    }
  }), [preset, crop, background, enhance]);

  function handlePointerDown(event) {
    if (!ready) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: crop.offsetX,
      offsetY: crop.offsetY
    };
  }

  function handlePointerMove(event) {
    if (!dragRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    setCrop((current) => ({
      ...current,
      offsetX: Math.round(dragRef.current.offsetX + (event.clientX - dragRef.current.x) * scaleX),
      offsetY: Math.round(dragRef.current.offsetY + (event.clientY - dragRef.current.y) * scaleY)
    }));
  }

  function handlePointerUp(event) {
    dragRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  }

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="font-bold text-gray-900">Crop Tool</div>
          <div className="text-xs text-gray-500">
            {preset.label} · {preset.widthCm} x {preset.heightCm} cm · {preset.width} x {preset.height} px
            {sourceSize ? ` · ต้นฉบับ ${sourceSize.width} x ${sourceSize.height} px` : ""}
          </div>
        </div>
        <div className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600">ล็อคสัดส่วนตามขนาดที่เลือก</div>
      </div>
      <div className="flex min-h-[420px] items-center justify-center rounded-md border border-dashed border-gray-300 bg-gray-50 p-3">
        {imageUrl ? (
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="max-h-[560px] max-w-full cursor-move rounded-md bg-white shadow"
            style={{
              aspectRatio: `${preset.width} / ${preset.height}`
            }}
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-gray-500">
            <Crosshair size={40} />
            <div className="text-sm">อัปโหลดรูปเพื่อเริ่ม Crop</div>
          </div>
        )}
      </div>
    </div>
  );
});

export default CropEditor;
