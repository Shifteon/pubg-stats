"use client";

import { Card, CardBody, CardHeader, Chip, Select, SelectItem, Tooltip } from "@heroui/react";
import {
  addDays,
  endOfWeek,
  format,
  startOfWeek,
  subWeeks,
} from "date-fns";
import { useMemo, useState } from "react";
import type { PlayerGameEntry } from "@/services/gameService";

interface ActivityHeatmapCardProps {
  games: PlayerGameEntry[];
  selectedDate: string | null;
  onSelectDate: (dateStr: string | null) => void;
}

interface DaySummary {
  total: number;
  wins: number;
}

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function getHeatColorClass(count: number, isSelected: boolean): string {
  const ring = isSelected ? "ring-2 ring-primary" : "";
  if (count === 0) return `bg-default-100/70 ${ring}`;
  if (count < 2) return `bg-[#0e4429] ${ring}`;
  if (count < 4) return `bg-[#006d32] ${ring}`;
  if (count < 6) return `bg-[#26a641] ${ring}`;
  return `bg-[#39d353] ${ring}`;
}

export default function ActivityHeatmapCard({
  games,
  selectedDate,
  onSelectDate,
}: ActivityHeatmapCardProps) {
  const { dayMap, years, undatedCount } = useMemo(() => {
    const map = new Map<string, DaySummary>();
    const yearSet = new Set<number>();
    let undated = 0;

    for (const game of games) {
      if (!game.playedAt) {
        undated += 1;
        continue;
      }
      const d = new Date(game.playedAt);
      yearSet.add(d.getFullYear());
      const key = format(d, "yyyy-MM-dd");
      const current = map.get(key) ?? { total: 0, wins: 0 };
      current.total += 1;
      if (game.isWin) current.wins += 1;
      map.set(key, current);
    }

    return {
      dayMap: map,
      years: Array.from(yearSet).sort((a, b) => b - a),
      undatedCount: undated,
    };
  }, [games]);

  const [range, setRange] = useState<string>("rolling");

  const { weeks, activeDays, totalInRange, busiestDay } = useMemo(() => {
    const today = new Date();
    let startDate: Date;
    let endDate: Date;

    if (range === "rolling") {
      endDate = endOfWeek(today, { weekStartsOn: 0 });
      startDate = startOfWeek(subWeeks(endDate, 52), { weekStartsOn: 0 });
    } else {
      const yearNum = Number(range);
      startDate = startOfWeek(new Date(yearNum, 0, 1), { weekStartsOn: 0 });
      endDate = endOfWeek(new Date(yearNum, 11, 31), { weekStartsOn: 0 });
    }

    const weekColumns: { date: Date; dateStr: string; summary: DaySummary }[][] =
      [];
    let cursor = startDate;
    let active = 0;
    let total = 0;
    let maxDay: { dateStr: string; count: number } | null = null;

    while (cursor <= endDate) {
      const col: { date: Date; dateStr: string; summary: DaySummary }[] = [];
      for (let i = 0; i < 7; i++) {
        const d = addDays(cursor, i);
        const dateStr = format(d, "yyyy-MM-dd");
        const summary = dayMap.get(dateStr) ?? { total: 0, wins: 0 };
        if (summary.total > 0) {
          active += 1;
          total += summary.total;
          if (!maxDay || summary.total > maxDay.count) {
            maxDay = { dateStr, count: summary.total };
          }
        }
        col.push({ date: d, dateStr, summary });
      }
      weekColumns.push(col);
      cursor = addDays(cursor, 7);
    }

    return {
      weeks: weekColumns,
      activeDays: active,
      totalInRange: total,
      busiestDay: maxDay,
    };
  }, [range, dayMap]);

  const rangeOptions = [
    { key: "rolling", label: "Last 12 Months" },
    ...years.map((y) => ({ key: String(y), label: String(y) })),
  ];

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="text-medium font-semibold">Activity Heatmap</span>
            <Chip size="sm" variant="flat">
              {totalInRange} games · {activeDays} active days
            </Chip>
          </div>
          <p className="text-tiny text-default-400">
            Click a day to filter the match log
            {busiestDay
              ? ` · Busiest: ${format(new Date(`${busiestDay.dateStr}T12:00:00`), "MMM d")} (${busiestDay.count} games)`
              : ""}
            {undatedCount > 0 ? ` · ${undatedCount} undated games excluded` : ""}
          </p>
        </div>

        <Select
          aria-label="Activity Range"
          size="sm"
          selectedKeys={[range]}
          onChange={(e) => {
            if (e.target.value) setRange(e.target.value);
          }}
          className="w-40"
        >
          {rangeOptions.map((opt) => (
            <SelectItem key={opt.key}>{opt.label}</SelectItem>
          ))}
        </Select>
      </CardHeader>

      <CardBody className="overflow-x-auto pt-2">
        <div className="inline-flex flex-col gap-1 min-w-max">
          {/* Month header row */}
          <div className="flex gap-1 pl-7 text-[10px] text-default-400">
            {weeks.map((week, idx) => {
              const firstOfMonth = week.find((d) => d.date.getDate() <= 7);
              const prevHadMonth =
                idx > 0 && weeks[idx - 1].some((d) => d.date.getDate() <= 7);
              const showMonth = firstOfMonth && !prevHadMonth;
              return (
                <div key={idx} className="w-3 shrink-0">
                  {showMonth ? MONTH_LABELS[firstOfMonth.date.getMonth()] : ""}
                </div>
              );
            })}
          </div>

          <div className="flex gap-1">
            {/* Day labels */}
            <div className="flex flex-col gap-1 pr-1 text-[10px] text-default-400 justify-between py-0.5">
              <span>Sun</span>
              <span className="opacity-0">Mon</span>
              <span>Tue</span>
              <span className="opacity-0">Wed</span>
              <span>Thu</span>
              <span className="opacity-0">Fri</span>
              <span>Sat</span>
            </div>

            {/* Week columns */}
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((day) => {
                  const isSelected = selectedDate === day.dateStr;
                  return (
                    <Tooltip
                      key={day.dateStr}
                      content={
                        <div className="text-tiny p-0.5">
                          <p className="font-semibold">
                            {format(day.date, "MMM d, yyyy")}
                          </p>
                          <p className="text-default-400">
                            {day.summary.total === 0
                              ? "No games"
                              : `${day.summary.total} games (${day.summary.wins}W - ${day.summary.total - day.summary.wins}L)`}
                          </p>
                        </div>
                      }
                    >
                      <button
                        type="button"
                        aria-label={`${day.summary.total} games on ${day.dateStr}`}
                        onClick={() =>
                          onSelectDate(isSelected ? null : day.dateStr)
                        }
                        className={`w-3 h-3 rounded-[2px] transition-all hover:opacity-80 cursor-pointer ${getHeatColorClass(
                          day.summary.total,
                          isSelected,
                        )}`}
                      />
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
