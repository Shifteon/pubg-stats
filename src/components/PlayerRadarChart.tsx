"use client";

import React, { useMemo, useState } from "react";
import StatRadarChart, { RadarDataPoint, RadarSeries, RadarTooltipProps } from "@/components/charts/statRadarChart";
import { Chip, Spinner } from "@heroui/react";
import { PLAYER_COLOR_MAP } from "@/constants";
import { Player, PlayerMetadata } from "@/types";
import type { PlayerAverageSummary, PlayerStatRanks, RankedStatKey } from "@/services/statService/types";
import { usePlayersList, usePlayers } from "@/hooks/usePlayer";
import { capitalize } from "@/utils/stringUtils";

interface PlayerRadarChartProps {
  player: Player | PlayerMetadata;
  allPlayersAverages?: PlayerAverageSummary[];
  ranks?: PlayerStatRanks;
  hideChips?: boolean;
  fixedOverlay?: {
    name: string;
    data: {
      kills: number;
      damage: number;
      winRate: number;
      assists: number;
      rescues: number;
      recalls: number;
    };
    color?: string;
  };
}

type NormalizedStatMap = Record<string, Record<RankedStatKey, number>>;

const SUBJECTS: { key: RankedStatKey; label: string }[] = [
  { key: "kills", label: "Kills" },
  { key: "damage", label: "Damage" },
  { key: "winRate", label: "Win Rate" },
  { key: "assists", label: "Assists" },
  { key: "rescues", label: "Rescues" },
  { key: "recalls", label: "Recalls" },
];

const GROUP_AVG_KEY = "__group_avg__";

function formatStatValue(key: RankedStatKey, value: number): string {
  if (key === "winRate") return `${value.toFixed(1)}%`;
  if (key === "damage") return value.toFixed(1);
  return value.toFixed(1);
}

export default function PlayerRadarChart({
  player,
  allPlayersAverages,
  ranks,
  hideChips,
  fixedOverlay,
}: PlayerRadarChartProps) {
  const currentPlayerNameRaw = player.name.toLowerCase();
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([currentPlayerNameRaw]);
  const [showGroupAvg, setShowGroupAvg] = useState<boolean>(true);

  const usingServerData = Boolean(allPlayersAverages && allPlayersAverages.length > 0);

  // Fallback client fetches only when server-provided averages aren't passed
  const { playersList, isLoading: isListLoading } = usePlayersList();
  const otherPlayerIds = useMemo(() => {
    if (hideChips || usingServerData || !playersList) return [];
    return playersList.filter((p) => p.id !== player.id).map((p) => p.id);
  }, [playersList, player.id, hideChips, usingServerData]);

  const { players: otherPlayers, isLoading: isPlayersLoading } = usePlayers(otherPlayerIds);
  const loading = !usingServerData && !hideChips && (isListLoading || isPlayersLoading);

  const allPlayersStats = useMemo<NormalizedStatMap>(() => {
    const stats: NormalizedStatMap = {};

    if (allPlayersAverages && allPlayersAverages.length > 0) {
      for (const p of allPlayersAverages) {
        stats[p.playerName.toLowerCase()] = {
          kills: p.kills,
          damage: p.damage,
          winRate: p.winRate,
          assists: p.assists,
          rescues: p.rescues,
          recalls: p.recalls,
        };
      }
      return stats;
    }

    if ("playerAverages" in player) {
      stats[currentPlayerNameRaw] = {
        kills: player.playerAverages.kills,
        damage: player.playerAverages.damage,
        winRate: player.winRate,
        assists: player.playerAverages.assists,
        rescues: player.playerAverages.rescues,
        recalls: player.playerAverages.recalls,
      };
    }

    if (!hideChips && otherPlayers.length > 0) {
      for (const p of otherPlayers) {
        if (p?.name) {
          stats[p.name.toLowerCase()] = {
            kills: p.playerAverages.kills,
            damage: p.playerAverages.damage,
            winRate: p.winRate,
            assists: p.playerAverages.assists,
            rescues: p.playerAverages.rescues,
            recalls: p.playerAverages.recalls,
          };
        }
      }
    }

    return stats;
  }, [allPlayersAverages, player, currentPlayerNameRaw, otherPlayers, hideChips]);

  const togglePlayer = (pName: string) => {
    setSelectedPlayers((prev) => {
      if (prev.includes(pName)) {
        if (prev.length === 1 && !showGroupAvg) return prev;
        return prev.filter((p) => p !== pName);
      }
      return [...prev, pName];
    });
  };

  const chartData = useMemo(() => {
    const availablePlayersNames = Object.keys(allPlayersStats);
    if (availablePlayersNames.length === 0) return { data: [], series: [] };

    const series: RadarSeries[] = [];

    if (showGroupAvg && availablePlayersNames.length > 1) {
      series.push({
        key: GROUP_AVG_KEY,
        name: "Group Avg",
        color: "#9ca3af",
        opacity: 0.06,
        dashed: true,
        strokeWidth: 2,
      });
    }

    for (const pName of selectedPlayers) {
      series.push({
        key: pName,
        name: capitalize(pName),
        color: PLAYER_COLOR_MAP[pName] || "#8884d8",
        opacity: pName === currentPlayerNameRaw ? 0.35 : 0.15,
      });
    }

    if (fixedOverlay) {
      series.push({
        key: fixedOverlay.name.toLowerCase(),
        name: capitalize(fixedOverlay.name),
        color: fixedOverlay.color || "#8884d8",
        opacity: 0.4,
      });
    }

    const currentPlayerColor = PLAYER_COLOR_MAP[currentPlayerNameRaw];

    const data: RadarDataPoint[] = SUBJECTS.map((subject) => {
      let maxValue = 0;
      let sumValue = 0;

      for (const pName of availablePlayersNames) {
        const val = allPlayersStats[pName][subject.key] ?? 0;
        if (val > maxValue) maxValue = val;
        sumValue += val;
      }

      if (fixedOverlay) {
        const overlayVal = Number(fixedOverlay.data[subject.key]) || 0;
        if (overlayVal > maxValue) maxValue = overlayVal;
      }

      if (maxValue === 0) maxValue = 1;

      const currentVal = allPlayersStats[currentPlayerNameRaw]?.[subject.key] ?? 0;
      const rank = ranks?.averages[subject.key];
      const formattedVal = formatStatValue(subject.key, currentVal);
      const sublabel = rank ? `${formattedVal} · #${rank}` : formattedVal;

      const dataPoint: RadarDataPoint = {
        subject: subject.label,
        fullMark: maxValue,
        sublabel,
        sublabelColor: rank === 1 ? currentPlayerColor : undefined,
      };

      const groupAvg = sumValue / availablePlayersNames.length;
      dataPoint[GROUP_AVG_KEY] = (groupAvg / maxValue) * 100;
      dataPoint[`${GROUP_AVG_KEY}_raw`] = groupAvg;

      for (const pName of availablePlayersNames) {
        const rawVal = allPlayersStats[pName][subject.key] ?? 0;
        dataPoint[pName] = (rawVal / maxValue) * 100;
        dataPoint[`${pName}_raw`] = rawVal;
      }

      if (fixedOverlay) {
        const overlayKey = fixedOverlay.name.toLowerCase();
        const overlayVal = Number(fixedOverlay.data[subject.key]) || 0;
        dataPoint[overlayKey] = (overlayVal / maxValue) * 100;
        dataPoint[`${overlayKey}_raw`] = overlayVal;
      }

      return dataPoint;
    });

    return { data, series };
  }, [allPlayersStats, selectedPlayers, currentPlayerNameRaw, showGroupAvg, fixedOverlay, ranks]);

  if (loading) {
    return (
      <div className="w-full h-[320px] flex justify-center items-center">
        <Spinner label="Loading Radar..." />
      </div>
    );
  }

  if (Object.keys(allPlayersStats).length === 0) return null;

  const CustomTooltip = (props: RadarTooltipProps) => {
    const { active, payload } = props;
    if (!active || !payload || payload.length === 0) return null;

    const subject = String(payload[0].payload.subject ?? "");
    const fullMark = payload[0].payload.fullMark;

    return (
      <div className="bg-content1 p-3 rounded-lg shadow-md border border-default-200">
        <p className="font-bold text-small mb-2">{subject}</p>
        <div className="flex flex-col gap-1">
          {payload.map((entry, index: number) => {
            const dataKey = String(entry.dataKey ?? "");
            const rawVal = entry.payload[`${dataKey}_raw`];
            const displayVal =
              typeof rawVal === "number"
                ? `${rawVal.toFixed(1)}${subject === "Win Rate" ? "%" : ""}`
                : String(rawVal ?? "");

            return (
              <div key={index} className="flex justify-between items-center gap-4 text-tiny">
                <span style={{ color: entry.color }} className="font-semibold capitalize">
                  {entry.name}
                </span>
                <span>{displayVal}</span>
              </div>
            );
          })}
        </div>
        <p className="text-tiny text-default-400 mt-2 pt-2 border-t border-default-100">
          Best in Group: {typeof fullMark === "number" ? fullMark.toFixed(1) : fullMark}
          {subject === "Win Rate" ? "%" : ""}
        </p>
      </div>
    );
  };

  const availableNames = Object.keys(allPlayersStats);

  return (
    <div className="flex flex-col flex-1 h-full gap-4">
      <StatRadarChart
        data={chartData.data}
        series={chartData.series}
        tooltipContent={CustomTooltip}
        domain={[0, 115]}
      />
      {!hideChips && (
        <div className="flex flex-wrap gap-2 justify-center">
          {availableNames.length > 1 && (
            <Chip
              size="sm"
              variant={showGroupAvg ? "flat" : "bordered"}
              onClick={() => setShowGroupAvg((prev) => !prev)}
              className="cursor-pointer"
            >
              --- Group Avg
            </Chip>
          )}
          {availableNames.map((pName) => (
            <Chip
              key={pName}
              size="sm"
              variant={selectedPlayers.includes(pName) ? "solid" : "bordered"}
              onClick={() => togglePlayer(pName)}
              className="cursor-pointer capitalize"
              style={{
                backgroundColor: selectedPlayers.includes(pName) ? PLAYER_COLOR_MAP[pName] : undefined,
                borderColor: PLAYER_COLOR_MAP[pName],
                color: selectedPlayers.includes(pName) ? "#FFF" : PLAYER_COLOR_MAP[pName],
              }}
            >
              {pName}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
