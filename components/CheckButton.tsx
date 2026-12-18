"use client";

type Props = {
  checked: boolean;
  disabled?: boolean;
  onClick: () => void;
};

export default function CheckButton({ checked, disabled, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={
        checked
          ? "rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-[14px] font-medium text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:opacity-60"
          : "rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-[14px] font-medium text-white shadow-sm transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60"
      }
    >
      {checked ? "取消打卡" : "今日打卡"}
    </button>
  );
}
