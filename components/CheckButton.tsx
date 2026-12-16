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
          ? "rounded-xl border border-brand bg-brand-light px-3 py-1.5 text-sm font-medium text-brand-dark transition disabled:opacity-60"
          : "rounded-xl bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
      }
    >
      {checked ? "取消打卡" : "打卡"}
    </button>
  );
}
