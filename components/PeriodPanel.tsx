"use client";

import { useMemo, useState } from "react";
import {
  aggregateCompletion,
  completionRate,
  type CompletionRate,
} from "@/lib/completion";
import {
  levelOfCount,
  monthCells,
  periodOf,
  periodTitle,
  shiftPeriodAnchor,
  weekCells,
  yearCells,
  PERIOD_LABELS,
  type PeriodKind,
} from "@/lib/period";

type HabitInput = {
  id: string;
  name: string;
  category: string;
  frequency: string;
  dates: string[];
};

type Props = {
  habits: HabitInput[];
  today: string;
};

const CELL_TONE = [
  "bg-slate-50 text-slate-400",
  "bg-emerald-50 text-emerald-700",
  "bg-emerald-100 text-emerald-800",
  "bg-emerald-300 text-emerald-950",
  "bg-emerald-500 text-white",
];

const WEEK_HEAD = ["一", "二", "三", "四", "五", "六", "日"];

function SummaryBlock({
  label,
  value,
  unit,
  bar,
}: {
  label: string;
  value: string;
  unit?: string;
  bar?: number | null;
}) {
  return (
    <div className="panel-soft px-3.5 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-[22px] font-semibold leading-none text-slate-900">
        {value}
        {unit ? (
          <span className="ml-1 text-xs font-normal text-slate-400">{unit}</span>
        ) : null}
      </p>
      {bar !== undefined ? (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${bar ?? 0}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function PeriodPanel({ habits, today }: Props) {
  const [kind, setKind] = useState<PeriodKind>("week");
  const [anchor, setAnchor] = useState(today);

  const period = useMemo(() => periodOf(kind, anchor), [kind, anchor]);

  // 周期内的日期 -> 次数（只统计当前筛选出的习惯）
  const countOfDate = useMemo(() => {
    const map = new Map<string, number>();
    habits.forEach((habit) => {
      habit.dates.forEach((date) => {
        if (date >= period.start && date <= period.end) {
          map.set(date, (map.get(date) ?? 0) + 1);
        }
      });
    });
    return (date: string) => map.get(date) ?? 0;
  }, [habits, period]);

  const countOfMonth = useMemo(() => {
    const map = new Map<string, number>();
    habits.forEach((habit) => {
      habit.dates.forEach((date) => {
        const prefix = date.slice(0, 7);
        if (prefix >= period.start.slice(0, 7) && prefix <= period.end.slice(0, 7)) {
          map.set(prefix, (map.get(prefix) ?? 0) + 1);
        }
      });
    });
    return (prefix: string) => map.get(prefix) ?? 0;
  }, [habits, period]);

  const totalCheckIns = useMemo(() => {
    let total = 0;
    habits.forEach((habit) => {
      habit.dates.forEach((date) => {
        if (date >= period.start && date <= period.end) total += 1;
      });
    });
    return total;
  }, [habits, period]);

  const checkedHabits = habits.filter((habit) =>
    habit.dates.some((date) => date >= period.start && date <= period.end)
  ).length;

  const rates = useMemo(
    () =>
      habits.map((habit) => ({
        habit,
        rate: completionRate(habit.dates, habit.frequency, period, today),
      })),
    [habits, period, today]
  );

  const overall = aggregateCompletion(rates.map((item) => item.rate));

  const isCurrent = period.end >= today && period.start <= today;

  return (
    <section className="panel p-4 sm:p-5">
      {/* 头部：周期切换 + 范围切换 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-full bg-slate-100 p-1">
          {(["week", "month", "year"] as PeriodKind[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setKind(item);
                setAnchor(today);
              }}
              className={
                kind === item
                  ? "rounded-full bg-white px-3.5 py-1 text-[13px] font-medium text-emerald-700 shadow-sm"
                  : "rounded-full px-3.5 py-1 text-[13px] text-slate-500 transition hover:text-slate-700"
              }
            >
              {PERIOD_LABELS[item]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {isCurrent ? (
            <span className="mr-0.5 text-[11px] text-slate-400">
              已在最新{PERIOD_LABELS[kind]}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setAnchor(shiftPeriodAnchor(kind, anchor, -1))}
            aria-label={`查看上一${PERIOD_LABELS[kind]}`}
            title={`查看上一${PERIOD_LABELS[kind]}`}
            className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-500 transition hover:bg-slate-50"
          >
            上一{PERIOD_LABELS[kind]}
          </button>
          <button
            type="button"
            onClick={() => setAnchor(today)}
            disabled={isCurrent}
            title={isCurrent ? "已经在最新周期" : "回到今天所在周期"}
            className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300"
          >
            回到今天
          </button>
        </div>
      </div>

      <p className="mt-3 text-[13px] text-slate-500">
        {periodTitle(kind, anchor)}
        <span className="ml-2 text-slate-400">
          {habits.length} 个习惯 · 应完成按已过去的天数计
        </span>
      </p>

      {/* 三块摘要 */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <SummaryBlock
          label="打卡次数"
          value={String(totalCheckIns)}
          unit="次"
        />
        <SummaryBlock
          label="已打卡习惯"
          value={`${checkedHabits} / ${habits.length}`}
        />
        <SummaryBlock
          label="打卡完成率"
          value={overall.percent === null ? "—" : `${overall.percent}%`}
          unit={overall.percent === null ? undefined : `${overall.done}/${overall.expected}`}
          bar={overall.percent}
        />
      </div>

      {/* 日历 + 各习惯清单 */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          {kind === "month" ? (
            <div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-400">
                {WEEK_HEAD.map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {monthCells(anchor, countOfDate, today).map((cell) =>
                  cell.blank ? (
                    <span key={cell.key} className="h-11 rounded-lg" />
                  ) : (
                    <div
                      key={cell.key}
                      title={`${cell.date} · ${cell.count} 次`}
                      className={`flex h-11 flex-col items-center justify-center rounded-lg text-[13px] ${CELL_TONE[levelOfCount(cell.count)]} ${
                        cell.isToday ? "ring-2 ring-emerald-400 ring-offset-1" : ""
                      }`}
                    >
                      <span className="font-medium leading-none">{cell.day}</span>
                      <span className="mt-0.5 text-[10px] leading-none opacity-80">
                        {cell.count > 0 ? `${cell.count}次` : "—"}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          ) : kind === "week" ? (
            <div className="grid grid-cols-7 gap-1.5">
              {weekCells(anchor, countOfDate, today).map((cell) => (
                <div
                  key={cell.key}
                  title={`${cell.key} · ${cell.count} 次`}
                  className={`flex h-16 flex-col items-center justify-center rounded-xl ${
                    CELL_TONE[levelOfCount(cell.count)]
                  } ${cell.isToday ? "ring-2 ring-emerald-400 ring-offset-1" : ""}`}
                >
                  <span className="text-[11px] opacity-80">{cell.label}</span>
                  <span className="mt-1 text-[15px] font-semibold leading-none">
                    {cell.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {yearCells(anchor, countOfMonth, today).map((cell) => (
                <div
                  key={cell.key}
                  title={`${cell.key} · ${cell.count} 次`}
                  className={`flex h-14 flex-col items-center justify-center rounded-xl text-[13px] ${
                    CELL_TONE[levelOfCount(cell.count)]
                  } ${cell.isToday ? "ring-2 ring-emerald-400 ring-offset-1" : ""}`}
                >
                  <span className="text-[11px] opacity-80">{cell.label}</span>
                  <span className="mt-1 text-[15px] font-semibold leading-none">
                    {cell.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-[13px] font-medium text-slate-700">
            各习惯打卡次数（打卡 / 应打卡）
          </p>
          {rates.length === 0 ? (
            <p className="mt-6 text-center text-[13px] text-slate-400">
              还没有习惯
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {rates.slice(0, 8).map(({ habit, rate }) => (
                <HabitRateRow
                  key={habit.id}
                  name={habit.name}
                  rate={rate}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function HabitRateRow({ name, rate }: { name: string; rate: CompletionRate }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[13px] text-slate-700">{name}</span>
        <span className="shrink-0 text-xs tabular-nums text-slate-500">
          {rate.done}/{rate.expected}
          {rate.unit}
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-emerald-400"
          style={{ width: `${rate.percent ?? 0}%` }}
        />
      </div>
    </li>
  );
}
