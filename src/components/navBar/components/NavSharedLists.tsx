"use client";

import React from "react";
import { GroupedTeams, THEME_OPTIONS, ThemeOption } from "../useNavBar";
import { CheckIcon, ThemeIcon } from "./NavIcons";

interface GroupedTeamsListProps {
  groupedTeams: GroupedTeams;
  isActivePath: (path: string) => boolean;
  onSelectTeam: (href: string) => void;
  layout?: "desktop" | "mobile";
}

/**
 * Renders teams grouped into 4-Stack, Trios, and Duos sections for both desktop popovers and mobile accordions.
 */
export function GroupedTeamsList({
  groupedTeams,
  isActivePath,
  onSelectTeam,
  layout = "desktop",
}: GroupedTeamsListProps) {
  const isDesktop = layout === "desktop";
  const gridClass = isDesktop ? "grid grid-cols-2 gap-1" : "flex flex-col gap-1";
  const sectionDivider = isDesktop
    ? "border-t border-zinc-200 dark:border-zinc-800 pt-2.5"
    : "";

  const sections = [
    {
      label: "4-Stack",
      teams: groupedTeams.fourStack,
      gridClass: "flex flex-col gap-1",
      showFullSquadBadge: true,
      divider: false,
    },
    {
      label: "Trios",
      teams: groupedTeams.trios,
      gridClass,
      showFullSquadBadge: false,
      divider: true,
    },
    {
      label: "Duos",
      teams: groupedTeams.duos,
      gridClass,
      showFullSquadBadge: false,
      divider: true,
    },
  ];

  return (
    <div className={isDesktop ? "flex flex-col gap-3 w-full" : "flex flex-col gap-3 py-1"}>
      {sections.map((section) => {
        if (section.teams.length === 0) return null;
        return (
          <div
            key={section.label}
            className={section.divider ? sectionDivider : undefined}
          >
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {section.label}
            </p>
            <div className={section.gridClass}>
              {section.teams.map((team) => {
                const href = `/team/${team.id}`;
                const active = isActivePath(href);
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => onSelectTeam(href)}
                    className={`flex items-center justify-between w-full px-2.5 py-2 rounded-lg text-sm font-medium text-left transition-colors ${
                      active
                        ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                        : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span className="truncate">{team.name}</span>
                    {section.showFullSquadBadge ? (
                      <span className="flex items-center gap-2 shrink-0 ml-2">
                        <span className="rounded-full bg-zinc-200/80 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                          Full Squad
                        </span>
                        {active && <CheckIcon className="w-4 h-4" />}
                      </span>
                    ) : (
                      active && <CheckIcon className="w-3.5 h-3.5 shrink-0 ml-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface ThemeOptionsListProps {
  currentTheme: ThemeOption;
  onSelectTheme: (theme: ThemeOption) => void;
}

/**
 * Renders Dark / Light / System theme selection buttons.
 */
export function ThemeOptionsList({
  currentTheme,
  onSelectTheme,
}: ThemeOptionsListProps) {
  return (
    <div className="flex flex-col gap-0.5 w-full">
      {THEME_OPTIONS.map((opt) => {
        const active = currentTheme === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onSelectTheme(opt.key)}
            className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              active
                ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            <span className="flex items-center gap-2">
              <ThemeIcon theme={opt.key} />
              <span>{opt.label}</span>
            </span>
            {active && <CheckIcon className="w-4 h-4" />}
          </button>
        );
      })}
    </div>
  );
}
