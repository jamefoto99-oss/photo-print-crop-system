export const PAPER_DPI = 300;

export const PAPER = {
  portrait: {
    key: "portrait",
    label: "แนวตั้ง 4x6",
    width: 1200,
    height: 1800,
    inches: [4, 6]
  },
  landscape: {
    key: "landscape",
    label: "แนวนอน 6x4",
    width: 1800,
    height: 1200,
    inches: [6, 4]
  }
};

export const IMAGE_PRESETS = {
  "1in": { key: "1in", label: "1 นิ้ว", widthCm: 2.5, heightCm: 3.5, width: 295, height: 413 },
  "1_5in": { key: "1_5in", label: "1.5 นิ้ว", widthCm: 3.0, heightCm: 4.0, width: 354, height: 472 },
  "2in": { key: "2in", label: "2 นิ้ว", widthCm: 3.5, heightCm: 4.5, width: 413, height: 531 },
  "2_5in": { key: "2_5in", label: "2.5 นิ้ว", widthCm: 4.5, heightCm: 5.5, width: 531, height: 650 },
  "3in": { key: "3in", label: "3 นิ้ว", widthCm: 5.0, heightCm: 7.0, width: 591, height: 827 },
  "4in": { key: "4in", label: "4 นิ้ว", widthCm: 6.0, heightCm: 8.0, width: 709, height: 945 }
};

export const DEFAULT_QUANTITY = {
  "1in": 12,
  "1_5in": 8,
  "2in": 4,
  "2_5in": 2,
  "3in": 2,
  "4in": 1
};

export const DEFAULT_SHOP_SETTINGS = {
  margin: 0,
  gap: 0,
  border: {
    enabled: true,
    width: 2,
    opacity: 100,
    offset: 0
  },
  cutMark: {
    enabled: true,
    length: 28,
    width: 2,
    offset: 0
  },
  caption: {
    enabled: false,
    text: "",
    align: "right",
    fontSize: 28,
    offset: 8
  },
  enhance: false,
  orientation: "portrait"
};
