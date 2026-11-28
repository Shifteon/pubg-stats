"use client";

import BarChart, { BarChartItem } from "@/components/charts/barChart";
import ChartCard from "@/components/charts/chartCard";
import { PlayerStatTotals, StatMeasure } from "@/services/statService";
import { capitalize } from "@/utils/stringUtils";
import { useMemo } from "react";

export interface PlayerTotalChartProps {
  title: string;
  stat: StatMeasure;
  totals: PlayerStatTotals[];
  selectedMemberIds: string[];
  seriesLabel?: string;
}

export default function PlayerTotalChart({
  title,
  stat,
  totals,
  selectedMemberIds,
  seriesLabel,
}: PlayerTotalChartProps) {
  const items = useMemo<BarChartItem[]>(
    () =>
      totals
        .filter((p) => selectedMemberIds.includes(p.playerId))
        .map((p) => ({
          label: capitalize(p.playerName),
          value: p[stat],
          color: p.playerColor,
        })),
    [totals, stat, selectedMemberIds],
  );

  return (
    <ChartCard title={title} isEmpty={items.length === 0}>
      <BarChart data={items} seriesLabel={seriesLabel ?? capitalize(stat)} />
    </ChartCard>
  );
}
