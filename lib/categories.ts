// 习惯分类：预设五类固定不可改（值存英文 id），自定义分类直接把名称存进 habits.category。
// 颜色统一从柔和色板取，避免用户自定义出刺眼配色。

export const PRESET_IDS = ["health", "study", "life", "work", "other"] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export const PALETTE_TOKENS = ["mint", "sky", "sand", "lilac", "rose", "slate"] as const;
export type PaletteToken = (typeof PALETTE_TOKENS)[number];

export type Swatch = {
  token: PaletteToken;
  label: string;
  tag: string;
  dot: string;
  ring: string;
};

export const SWATCHES: Swatch[] = [
  {
    token: "mint",
    label: "薄荷",
    tag: "bg-emerald-100/80 text-emerald-700 ring-emerald-200/70",
    dot: "bg-emerald-400",
    ring: "ring-emerald-400",
  },
  {
    token: "sky",
    label: "天蓝",
    tag: "bg-sky-100/80 text-sky-700 ring-sky-200/70",
    dot: "bg-sky-400",
    ring: "ring-sky-400",
  },
  {
    token: "sand",
    label: "奶油",
    tag: "bg-amber-100/80 text-amber-700 ring-amber-200/70",
    dot: "bg-amber-400",
    ring: "ring-amber-400",
  },
  {
    token: "lilac",
    label: "丁香",
    tag: "bg-violet-100/80 text-violet-700 ring-violet-200/70",
    dot: "bg-violet-400",
    ring: "ring-violet-400",
  },
  {
    token: "rose",
    label: "胭粉",
    tag: "bg-rose-100/80 text-rose-700 ring-rose-200/70",
    dot: "bg-rose-400",
    ring: "ring-rose-400",
  },
  {
    token: "slate",
    label: "雾灰",
    tag: "bg-slate-100/90 text-slate-700 ring-slate-200/80",
    dot: "bg-slate-400",
    ring: "ring-slate-400",
  },
];

export function swatchOf(token: string | null | undefined): Swatch {
  return SWATCHES.find((item) => item.token === token) ?? SWATCHES[0];
}

export type CustomCategory = {
  id: string;
  name: string;
  color: PaletteToken;
};

export type CategoryOption = {
  value: string;
  label: string;
  tag: string;
  dot: string;
  custom: boolean;
};

/** 预设五类：值、文案、配色与历史版本完全一致。 */
export const PRESET_CATEGORIES: CategoryOption[] = [
  {
    value: "health",
    label: "健康",
    tag: swatchOf("mint").tag,
    dot: swatchOf("mint").dot,
    custom: false,
  },
  {
    value: "study",
    label: "学习",
    tag: swatchOf("sky").tag,
    dot: swatchOf("sky").dot,
    custom: false,
  },
  {
    value: "life",
    label: "生活",
    tag: swatchOf("sand").tag,
    dot: swatchOf("sand").dot,
    custom: false,
  },
  {
    value: "work",
    label: "工作",
    tag: swatchOf("lilac").tag,
    dot: swatchOf("lilac").dot,
    custom: false,
  },
  {
    value: "other",
    label: "其他",
    tag: "bg-emerald-900/8 text-emerald-800 ring-emerald-900/15",
    dot: "bg-emerald-900/25",
    custom: false,
  },
];

const PRESET_VALUES = new Set<string>(PRESET_CATEGORIES.map((item) => item.value));
const PRESET_LABELS = new Set<string>(PRESET_CATEGORIES.map((item) => item.label));

/** 把数据库里的分类值解析成可展示的标签与配色；找不到定义时按雾灰兜底，不丢文字。 */
export function categoryOf(
  value: string | null | undefined,
  custom: CustomCategory[] = []
): CategoryOption {
  const key = value ?? "";
  const preset = PRESET_CATEGORIES.find((item) => item.value === key);
  if (preset) return preset;

  const mine = custom.find((item) => item.name === key);
  if (mine) {
    const swatch = swatchOf(mine.color);
    return {
      value: mine.name,
      label: mine.name,
      tag: swatch.tag,
      dot: swatch.dot,
      custom: true,
    };
  }

  if (!key) return PRESET_CATEGORIES[4];
  const swatch = swatchOf("slate");
  return { value: key, label: key, tag: swatch.tag, dot: swatch.dot, custom: true };
}

/** 下拉选项：预设在前、我的分类在后。 */
export function categoryOptions(custom: CustomCategory[]): CategoryOption[] {
  return [
    ...PRESET_CATEGORIES,
    ...custom.map((item) => categoryOf(item.name, custom)),
  ];
}

/** 自定义分类命名校验：1–8 字，不能与预设或已有自定义分类重名。 */
export function validateCategoryName(
  name: string,
  custom: CustomCategory[],
  ignoreId?: string
): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 8) return "分类名需要 1 至 8 个字";
  if (PRESET_VALUES.has(trimmed) || PRESET_LABELS.has(trimmed)) {
    return "该名称与预设分类重复，请换一个";
  }
  const duplicated = custom.some(
    (item) => item.id !== ignoreId && item.name === trimmed
  );
  if (duplicated) return "已经有同名分类了";
  return null;
}
