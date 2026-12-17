// 习惯分类：取值与 supabase/schema.sql 里 habits_category_check 约束保持一致。

export const CATEGORY_IDS = ["health", "study", "life", "work", "other"] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export type Category = {
  id: CategoryId;
  label: string;
  tag: string;
  dot: string;
};

export const CATEGORIES: Category[] = [
  {
    id: "health",
    label: "健康",
    tag: "bg-emerald-100/80 text-emerald-700 ring-emerald-200/70",
    dot: "bg-emerald-400",
  },
  {
    id: "study",
    label: "学习",
    tag: "bg-sky-100/80 text-sky-700 ring-sky-200/70",
    dot: "bg-sky-400",
  },
  {
    id: "life",
    label: "生活",
    tag: "bg-amber-100/80 text-amber-700 ring-amber-200/70",
    dot: "bg-amber-400",
  },
  {
    id: "work",
    label: "工作",
    tag: "bg-violet-100/80 text-violet-700 ring-violet-200/70",
    dot: "bg-violet-400",
  },
  {
    id: "other",
    label: "其他",
    tag: "bg-emerald-900/5 text-emerald-900/60 ring-emerald-900/10",
    dot: "bg-emerald-900/25",
  },
];

/** 把数据库里的值收敛到合法分类，缺失或异常一律按"其他"。 */
export function normalizeCategory(value: string | null | undefined): CategoryId {
  return (CATEGORY_IDS as readonly string[]).includes(value ?? "")
    ? (value as CategoryId)
    : "other";
}

export function categoryOf(id: string): Category {
  return CATEGORIES.find((item) => item.id === normalizeCategory(id))!;
}
