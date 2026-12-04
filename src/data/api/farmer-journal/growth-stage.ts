export const growthStages = {
  GROWING: "Đang phát triển",
  FLOWERING: "Ra hoa",
  FRUITING: "Đậu quả",
  NEAR_HARVEST: "Gần thu hoạch",
};

export function supportsFruitCount(crop: unknown) {
  const name = String(crop ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return /\b(cam|quyt|chanh|buoi|citrus|orange|mandarin|lemon|lime|pomelo|grapefruit)\b/.test(name);
}
