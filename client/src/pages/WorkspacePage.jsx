import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Upload, ZoomIn } from "lucide-react";
import { apiRequest, downloadBase64File } from "../api/client";
import ControlPanel from "../components/ControlPanel";
import CropEditor from "../components/CropEditor";
import PaperPreview from "../components/PaperPreview";
import { DEFAULT_QUANTITY, DEFAULT_SHOP_SETTINGS, IMAGE_PRESETS } from "../config/presets";

function mergeSettings(settings) {
  return {
    ...DEFAULT_SHOP_SETTINGS,
    ...settings,
    border: { ...DEFAULT_SHOP_SETTINGS.border, ...(settings?.border || {}) },
    cutMark: { ...DEFAULT_SHOP_SETTINGS.cutMark, ...(settings?.cutMark || {}) },
    caption: { ...DEFAULT_SHOP_SETTINGS.caption, ...(settings?.caption || {}) }
  };
}

function readImageMetadata(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      URL.revokeObjectURL(objectUrl);
      resolve({ width, height });
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("ไม่สามารถอ่านขนาดรูปภาพได้"));
    };
    image.src = objectUrl;
  });
}

export default function WorkspacePage() {
  const cropRef = useRef(null);
  const fileInputRef = useRef(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadInfo, setUploadInfo] = useState(null);
  const [croppedDataUrl, setCroppedDataUrl] = useState("");
  const [cropSize, setCropSize] = useState(null);
  const [presetKey, setPresetKey] = useState("1in");
  const [quantity, setQuantity] = useState(DEFAULT_QUANTITY["1in"]);
  const [orientation, setOrientation] = useState(DEFAULT_SHOP_SETTINGS.orientation);
  const [margin, setMargin] = useState(DEFAULT_SHOP_SETTINGS.margin);
  const [gap, setGap] = useState(DEFAULT_SHOP_SETTINGS.gap);
  const [border, setBorder] = useState(DEFAULT_SHOP_SETTINGS.border);
  const [cutMark, setCutMark] = useState(DEFAULT_SHOP_SETTINGS.cutMark);
  const [caption, setCaption] = useState(DEFAULT_SHOP_SETTINGS.caption);
  const [enhance, setEnhance] = useState(DEFAULT_SHOP_SETTINGS.enhance);
  const [crop, setCrop] = useState({ zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 });
  const [imageId, setImageId] = useState("");
  const [format, setFormat] = useState("jpg");
  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState(null);
  const [recent, setRecent] = useState([]);
  const [savedPresets, setSavedPresets] = useState([]);

  const preset = IMAGE_PRESETS[presetKey];
  const lowResolution = uploadInfo && (uploadInfo.width < preset.width || uploadInfo.height < preset.height);

  const previewCaption = useMemo(() => ({ ...caption, text: caption.text || imageId }), [caption, imageId]);
  const handleRendered = useCallback((dataUrl, size) => {
    setCroppedDataUrl(dataUrl);
    if (size) setCropSize(size);
  }, []);

  async function loadRecent() {
    const data = await apiRequest("/exports/history");
    setRecent(data.exports.slice(0, 5));
  }

  async function loadSavedPresets() {
    const data = await apiRequest("/settings/layout-presets");
    setSavedPresets(data.presets);
  }

  useEffect(() => {
    apiRequest("/settings")
      .then((data) => {
        const settings = mergeSettings(data.settings);
        setMargin(settings.margin);
        setGap(settings.gap);
        setBorder(settings.border);
        setCutMark(settings.cutMark);
        setCaption(settings.caption);
        setEnhance(settings.enhance);
        setOrientation(settings.orientation);
      })
      .catch((err) => setMessage(err.message));
    loadRecent().catch(() => {});
    loadSavedPresets().catch(() => {});
  }, []);

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setMessage("");
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    const nextImageUrl = URL.createObjectURL(file);
    setImageUrl(nextImageUrl);
    setUploadInfo(null);
    setCropSize(null);
    setCrop({ zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 });

    try {
      const metadata = await readImageMetadata(file);
      setUploadInfo({
        id: `${Date.now()}`,
        filename: file.name,
        width: metadata.width,
        height: metadata.height,
        mime: file.type,
        stored: false
      });
      setMessage(`โหลดรูปแล้ว: ${metadata.width} x ${metadata.height} px`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function generateId() {
    const data = await apiRequest("/exports/image-id");
    setImageId(data.imageId);
    setCaption((current) => ({ ...current, enabled: true, text: data.imageId }));
    return data.imageId;
  }

  async function ensureImageId() {
    if (/^[A-Z0-9]{8}$/.test(imageId)) return imageId;
    return generateId();
  }

  async function handleExport() {
    setError("");
    setMessage("");
    if (!imageUrl) {
      setError("กรุณาอัปโหลดรูปก่อน Export");
      return;
    }
    const imageData = cropRef.current?.getDataUrl();
    const photoSize = cropRef.current?.getSize?.() || cropSize;
    if (!imageData) {
      setError("ยังไม่สามารถอ่านภาพ Crop ได้");
      return;
    }

    setExporting(true);
    try {
      const id = await ensureImageId();
      const payload = {
        imageData,
        imageId: id,
        format,
        presetKey,
        quantity,
        orientation,
        margin,
        gap,
        photoSize,
        border,
        cutMark,
        caption: { ...caption, text: caption.text || id },
        enhance
      };
      const data = await apiRequest("/exports", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      const exported = data.export;
      const downloadCurrentExport = () => downloadBase64File(exported.fileData, exported.mimeType, exported.filename);
      setLastExport({
        filename: exported.filename,
        onDownload: downloadCurrentExport
      });
      downloadCurrentExport();
      setMessage(`Export สำเร็จ: ${exported.filename}`);
      await loadRecent();
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  function refreshAll() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    const settings = mergeSettings(DEFAULT_SHOP_SETTINGS);
    setImageUrl("");
    setUploadInfo(null);
    setCroppedDataUrl("");
    setCropSize(null);
    setPresetKey("1in");
    setQuantity(DEFAULT_QUANTITY["1in"]);
    setOrientation(settings.orientation);
    setMargin(settings.margin);
    setGap(settings.gap);
    setBorder(settings.border);
    setCutMark(settings.cutMark);
    setCaption(settings.caption);
    setEnhance(settings.enhance);
    setCrop({ zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 });
    setImageId("");
    setFormat("jpg");
    setLastExport(null);
    setError("");
    setMessage("ล้างข้อมูลแล้ว พร้อมอัปโหลดรูปใหม่");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function savePreset() {
    const name = window.prompt("ตั้งชื่อ Preset");
    if (!name) return;
    await apiRequest("/settings/layout-presets", {
      method: "POST",
      body: JSON.stringify({
        name,
        settings: {
          presetKey,
          quantity,
          orientation,
          margin,
          gap,
          border,
          cutMark,
          caption,
          imageId,
          enhance
        }
      })
    });
    setMessage(`บันทึก Preset: ${name}`);
    await loadSavedPresets();
  }

  function applySavedPreset(event) {
    const presetId = Number(event.target.value);
    if (!presetId) return;
    const saved = savedPresets.find((item) => item.id === presetId);
    if (!saved) return;
    const settings = saved.settings;
    setPresetKey(settings.presetKey || presetKey);
    setQuantity(settings.quantity || quantity);
    setOrientation(settings.orientation || orientation);
    setMargin(settings.margin ?? margin);
    setGap(settings.gap ?? gap);
    setBorder(settings.border || border);
    setCutMark(settings.cutMark || cutMark);
    setCaption(settings.caption || caption);
    setEnhance(Boolean(settings.enhance));
    generateId().catch((err) => setError(err.message));
    setMessage(`โหลด Preset: ${saved.name}`);
  }

  function openPreview100() {
    const dataUrl = cropRef.current?.getDataUrl() || croppedDataUrl;
    if (!dataUrl) return;
    const preview = window.open("");
    if (preview) {
      const size = cropRef.current?.getSize?.();
      const sizeText = size ? `<div style="font:14px Arial;margin:12px 0;">${size.width} x ${size.height} px</div>` : "";
      preview.document.write(`<title>Preview 100%</title>${sizeText}<img src="${dataUrl}" style="image-rendering:auto;" />`);
      preview.document.close();
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-116px)] grid-cols-[370px_minmax(420px,1fr)_420px] gap-5">
      <section className="space-y-4">
        <div className="panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="font-bold text-gray-900">Upload</div>
              <div className="text-xs text-gray-500">JPG / PNG / WEBP</div>
            </div>
            <Upload className="text-emerald-600" size={22} />
          </div>
          <input ref={fileInputRef} className="input" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleUpload} />
          {uploadInfo && (
            <div className="mt-3 rounded-md bg-gray-50 p-3 text-sm text-gray-700">
              <div className="font-semibold">{uploadInfo.filename}</div>
              <div>{uploadInfo.width} x {uploadInfo.height} px</div>
            </div>
          )}
          {lowResolution && (
            <div className="mt-3 flex gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle size={18} />
              <span>ภาพต้นฉบับเล็กกว่าขนาด {preset.label} ที่ 300 DPI อาจไม่คมเมื่อพิมพ์</span>
            </div>
          )}
          <button className="btn-secondary mt-3 w-full" onClick={openPreview100} disabled={!imageUrl}>
            <ZoomIn size={16} />
            Preview Crop 100%
          </button>
        </div>

        {message && <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}
        {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}

        <div className="panel p-4">
          <label className="control-label">Saved Layout Preset</label>
          <select className="input mt-2" onChange={applySavedPreset} defaultValue="">
            <option value="">เลือก Preset ที่บันทึกไว้</option>
            {savedPresets.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </div>

        <CropEditor
          ref={cropRef}
          imageUrl={imageUrl}
          preset={preset}
          crop={crop}
          setCrop={setCrop}
          background="#ffffff"
          enhance={enhance}
          onRendered={handleRendered}
        />
      </section>

      <section className="min-w-0">
        <PaperPreview
          croppedDataUrl={croppedDataUrl}
          presetKey={presetKey}
          quantity={quantity}
          orientation={orientation}
          margin={margin}
          gap={gap}
          border={border}
          cutMark={cutMark}
          caption={previewCaption}
          photoSize={cropSize}
        />

        <div className="mt-4 grid grid-cols-5 gap-3">
          {recent.map((item) => (
            <div key={`${item.created_at}-${item.image_id}`} className="rounded-md border border-gray-200 bg-white p-3">
              <div className="truncate font-mono text-sm font-bold text-gray-900">{item.image_id}</div>
              <div className="truncate text-xs text-gray-500">{item.filename}</div>
            </div>
          ))}
        </div>
      </section>

      <ControlPanel
        presetKey={presetKey}
        setPresetKey={setPresetKey}
        quantity={quantity}
        setQuantity={setQuantity}
        orientation={orientation}
        setOrientation={setOrientation}
        margin={margin}
        setMargin={setMargin}
        gap={gap}
        setGap={setGap}
        border={border}
        setBorder={setBorder}
        cutMark={cutMark}
        setCutMark={setCutMark}
        caption={caption}
        setCaption={setCaption}
        imageId={imageId}
        setImageId={setImageId}
        format={format}
        setFormat={setFormat}
        crop={crop}
        setCrop={setCrop}
        enhance={enhance}
        setEnhance={setEnhance}
        onGenerateId={generateId}
        onExport={handleExport}
        onRefresh={refreshAll}
        onSavePreset={savePreset}
        exporting={exporting}
        lastExport={lastExport}
      />
    </div>
  );
}
