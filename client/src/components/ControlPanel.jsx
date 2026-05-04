import {
  Download,
  Hash,
  ImageDown,
  Layers,
  RefreshCcw,
  RotateCcw,
  RotateCw,
  Save,
  Wand2
} from "lucide-react";
import { DEFAULT_QUANTITY, IMAGE_PRESETS } from "../config/presets";

export default function ControlPanel({
  presetKey,
  setPresetKey,
  quantity,
  setQuantity,
  orientation,
  setOrientation,
  margin,
  setMargin,
  gap,
  setGap,
  border,
  setBorder,
  cutMark,
  setCutMark,
  caption,
  setCaption,
  imageId,
  setImageId,
  format,
  setFormat,
  crop,
  setCrop,
  enhance,
  setEnhance,
  onGenerateId,
  onExport,
  onRefresh,
  onSavePreset,
  exporting,
  lastExport
}) {
  function selectPreset(key) {
    setPresetKey(key);
    setQuantity(DEFAULT_QUANTITY[key] || 1);
    setCrop({ zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 });
    onGenerateId?.();
  }

  return (
    <div className="panel h-full overflow-auto p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="font-bold text-gray-900">Control Panel</div>
          <div className="text-xs text-gray-500">ตั้งค่าก่อน Export</div>
        </div>
        <button onClick={onRefresh} className="btn-secondary px-3" title="Refresh">
          <RefreshCcw size={16} />
        </button>
      </div>

      <div className="space-y-5">
        <section className="space-y-3">
          <label className="control-label">ขนาดรูป</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.values(IMAGE_PRESETS).map((preset) => (
              <button
                key={preset.key}
                onClick={() => selectPreset(preset.key)}
                className={`rounded-md border px-3 py-2 text-sm font-semibold ${presetKey === preset.key ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}
              >
                <span className="block">{preset.label}</span>
                <span className="block text-xs font-normal opacity-75">{preset.widthCm} x {preset.heightCm} cm</span>
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div>
            <label className="control-label">จำนวนรูป</label>
            <div className="mt-1 flex">
              <button className="btn-secondary rounded-r-none px-3" onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
              <input className="input rounded-none text-center" type="number" min="1" max="99" value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} />
              <button className="btn-secondary rounded-l-none px-3" onClick={() => setQuantity(Math.min(99, quantity + 1))}>+</button>
            </div>
          </div>
          <div>
            <label className="control-label">แนวกระดาษ</label>
            <select className="input mt-1" value={orientation} onChange={(event) => setOrientation(event.target.value)}>
              <option value="portrait">แนวตั้ง 4x6</option>
              <option value="landscape">แนวนอน 6x4</option>
            </select>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div>
            <label className="control-label">Margin</label>
            <input className="input mt-1" type="number" min="0" max="300" value={margin} onChange={(event) => setMargin(Number(event.target.value))} />
          </div>
          <div>
            <label className="control-label">Gap</label>
            <input className="input mt-1" type="number" min="0" max="300" value={gap} onChange={(event) => setGap(Number(event.target.value))} />
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="control-label">Crop</label>
            <div className="flex gap-2">
              <button className="btn-secondary px-3" onClick={() => setCrop((current) => ({ ...current, rotation: current.rotation - 90 }))} title="หมุนซ้าย">
                <RotateCcw size={16} />
              </button>
              <button className="btn-secondary px-3" onClick={() => setCrop((current) => ({ ...current, rotation: current.rotation + 90 }))} title="หมุนขวา">
                <RotateCw size={16} />
              </button>
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-gray-500"><span>Zoom</span><span>{crop.zoom.toFixed(2)}x</span></div>
            <input className="w-full accent-emerald-600" type="range" min="1" max="4" step="0.01" value={crop.zoom} onChange={(event) => setCrop((current) => ({ ...current, zoom: Number(event.target.value) }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="input" type="number" value={crop.offsetX} onChange={(event) => setCrop((current) => ({ ...current, offsetX: Number(event.target.value) }))} />
            <input className="input" type="number" value={crop.offsetY} onChange={(event) => setCrop((current) => ({ ...current, offsetY: Number(event.target.value) }))} />
          </div>
          <button className="btn-secondary w-full" onClick={() => setCrop({ zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 })}>
            Reset Crop
          </button>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="control-label">เส้นขอบภาพ</label>
            <input type="checkbox" checked={border.enabled} onChange={(event) => setBorder({ ...border, enabled: event.target.checked })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="input" type="number" min="1" max="10" value={border.width} onChange={(event) => setBorder({ ...border, width: Number(event.target.value) })} />
            <input className="input" type="number" min="0" max="100" value={border.opacity} onChange={(event) => setBorder({ ...border, opacity: Number(event.target.value) })} />
          </div>
          <div>
            <label className="control-label">ระยะเส้นขอบจากรูป (px)</label>
            <input className="input mt-1" type="number" min="0" max="120" value={border.offset || 0} onChange={(event) => setBorder({ ...border, offset: Number(event.target.value) })} />
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="control-label">Mark จุดตัด</label>
            <input type="checkbox" checked={cutMark.enabled} onChange={(event) => setCutMark({ ...cutMark, enabled: event.target.checked })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="input" type="number" min="1" max="120" value={cutMark.length} onChange={(event) => setCutMark({ ...cutMark, length: Number(event.target.value) })} />
            <input className="input" type="number" min="1" max="10" value={cutMark.width} onChange={(event) => setCutMark({ ...cutMark, width: Number(event.target.value) })} />
          </div>
          <div>
            <label className="control-label">ระยะ Mark จากรูป (px)</label>
            <input className="input mt-1" type="number" min="0" max="120" value={cutMark.offset || 0} onChange={(event) => setCutMark({ ...cutMark, offset: Number(event.target.value) })} />
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="control-label">ข้อความใต้ภาพ</label>
            <input type="checkbox" checked={caption.enabled} onChange={(event) => setCaption({ ...caption, enabled: event.target.checked })} />
          </div>
          <div className="flex gap-2">
            <input className="input" value={caption.text} onChange={(event) => setCaption({ ...caption, text: event.target.value })} placeholder="ข้อความ / ID" />
            <button className="btn-secondary px-3" onClick={onGenerateId} title="Generate ID">
              <Hash size={16} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select className="input" value={caption.align} onChange={(event) => setCaption({ ...caption, align: event.target.value })}>
              <option value="left">ชิดซ้าย</option>
              <option value="center">กึ่งกลาง</option>
              <option value="right">ชิดขวา</option>
            </select>
            <input className="input" type="number" min="8" max="80" value={caption.fontSize} onChange={(event) => setCaption({ ...caption, fontSize: Number(event.target.value) })} />
          </div>
          <div>
            <label className="control-label">ระยะห่างข้อความใต้ภาพ (px)</label>
            <input className="input mt-1" type="number" min="0" max="160" value={caption.offset ?? 8} onChange={(event) => setCaption({ ...caption, offset: Number(event.target.value) })} />
          </div>
          <input className="input uppercase" maxLength={8} value={imageId} onChange={(event) => setImageId(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))} placeholder="IMAGE ID 8 ตัว" />
        </section>

        <section className="space-y-3">
          <label className="control-label">Auto Enhance</label>
          <button onClick={() => setEnhance(!enhance)} className={enhance ? "btn-primary w-full" : "btn-secondary w-full"}>
            <Wand2 size={16} />
            Auto Enhance {enhance ? "เปิด" : "ปิด"}
          </button>
        </section>

        <section className="space-y-3">
          <label className="control-label">Export</label>
          <select className="input" value={format} onChange={(event) => setFormat(event.target.value)}>
            <option value="jpg">JPG</option>
            <option value="png">PNG</option>
            <option value="pdf">PDF</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secondary" onClick={onSavePreset}>
              <Save size={16} />
              Save Preset
            </button>
            <button className="btn-secondary" onClick={() => setQuantity(Math.min(99, quantity + 1))}>
              <Layers size={16} />
              Duplicate
            </button>
          </div>
          <button disabled={exporting} className="btn-primary w-full py-3 text-base" onClick={onExport}>
            <ImageDown size={18} />
            {exporting ? "กำลัง Export..." : "Export ไฟล์"}
          </button>
          {lastExport && (
            <button className="btn-warning w-full" onClick={lastExport.onDownload}>
              <Download size={16} />
              Download {lastExport.filename}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
