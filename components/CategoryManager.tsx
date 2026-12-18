"use client";

import { useState } from "react";
import {
  SWATCHES,
  swatchOf,
  validateCategoryName,
  type CustomCategory,
  type PaletteToken,
} from "@/lib/categories";

type Props = {
  categories: CustomCategory[];
  usage: Record<string, number>;
  onClose: () => void;
  onCreate: (name: string, color: PaletteToken) => Promise<string | null>;
  onUpdate: (id: string, name: string, color: PaletteToken) => Promise<string | null>;
  onDelete: (id: string) => Promise<string | null>;
};

function PalettePicker({
  value,
  onChange,
}: {
  value: PaletteToken;
  onChange: (token: PaletteToken) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {SWATCHES.map((swatch) => (
        <button
          key={swatch.token}
          type="button"
          onClick={() => onChange(swatch.token)}
          aria-label={`配色 ${swatch.label}`}
          title={swatch.label}
          className={
            value === swatch.token
              ? `h-4 w-4 rounded-full ${swatch.dot} ring-2 ring-offset-1 ring-offset-white ${swatch.ring}`
              : `h-4 w-4 rounded-full ${swatch.dot} opacity-50 transition hover:opacity-100`
          }
        />
      ))}
    </div>
  );
}

function CategoryRow({
  category,
  categories,
  count,
  onUpdate,
  onDelete,
}: {
  category: CustomCategory;
  categories: CustomCategory[];
  count: number;
  onUpdate: Props["onUpdate"];
  onDelete: Props["onDelete"];
}) {
  const [name, setName] = useState(category.name);
  const [color, setColor] = useState<PaletteToken>(category.color);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const dirty = name.trim() !== category.name || color !== category.color;

  async function handleSave() {
    const invalid = validateCategoryName(name, categories, category.id);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError("");
    setBusy(true);
    const message = await onUpdate(category.id, name.trim(), color);
    setBusy(false);
    if (message) setError(message);
  }

  async function handleDelete() {
    setBusy(true);
    const message = await onDelete(category.id);
    setBusy(false);
    setConfirming(false);
    if (message) setError(message);
  }

  return (
    <li className="rounded-xl border border-slate-100 bg-white/80 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${swatchOf(color).dot}`} />
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={8}
          aria-label="分类名称"
          className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[13px] text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white"
        />
        <PalettePicker value={color} onChange={setColor} />
        <span className="text-xs text-slate-400">{count} 个习惯</span>
        <div className="ml-auto flex items-center gap-1.5">
          {dirty ? (
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-medium text-white transition hover:bg-emerald-600 disabled:opacity-60"
            >
              保存
            </button>
          ) : null}
          {confirming ? (
            <>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                title={`删除后该分类下的 ${count} 个习惯会归到「其他」`}
                className="rounded-full bg-rose-500 px-3 py-1 text-xs font-medium text-white transition hover:bg-rose-600 disabled:opacity-60"
              >
                确认删除
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 transition hover:bg-slate-50"
              >
                取消
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-500 transition hover:bg-slate-50"
            >
              删除
            </button>
          )}
        </div>
      </div>
      {confirming ? (
        <p className="mt-1.5 text-xs text-rose-600">
          删除后，该分类下的 {count} 个习惯会改为「其他」，习惯本身与打卡记录不受影响。
        </p>
      ) : null}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p> : null}
    </li>
  );
}

export default function CategoryManager({
  categories,
  usage,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: Props) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<PaletteToken>("mint");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate() {
    const invalid = validateCategoryName(newName, categories);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError("");
    setBusy(true);
    const message = await onCreate(newName.trim(), newColor);
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    setNewName("");
  }

  return (
    <section className="panel flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900">我的分类</h2>
          <p className="mt-1 text-xs text-slate-500">
            预设分类（健康 / 学习 / 生活 / 工作 / 其他）固定不可修改；删除自定义分类后，使用它的习惯会归到「其他」。
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 transition hover:bg-slate-50"
        >
          收起
        </button>
      </div>

      {categories.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              categories={categories}
              count={usage[category.name] ?? 0}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-slate-50 px-3 py-2 text-[13px] text-slate-500">
          还没有自定义分类，可以在下面新建，例如「阅读」「理财」。
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <input
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          maxLength={8}
          placeholder="新分类名称（1–8 字）"
          aria-label="新分类名称"
          className="w-40 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[13px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white"
        />
        <PalettePicker value={newColor} onChange={setNewColor} />
        <button
          type="button"
          onClick={handleCreate}
          disabled={busy}
          className="rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-[13px] font-medium text-white shadow-sm transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60"
        >
          添加分类
        </button>
        <span className="text-xs text-slate-400">最多 12 个</span>
      </div>
      {error ? <p className="text-xs font-medium text-rose-600">{error}</p> : null}
    </section>
  );
}
