"use client";

import React, { useEffect, useState } from "react";
import {
  Button,
  Link,
  NavbarMenu,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@heroui/react";
import { capitalize } from "@/utils/stringUtils";
import { ADMIN_HREF, UseNavBarReturn } from "../useNavBar";
import {
  CheckIcon,
  ChevronDownIcon,
  LogoutIcon,
  POPOVER_SURFACE_CLASS,
  PlayerAvatar,
  ThemeIcon,
  UserIcon,
} from "./NavIcons";
import { GroupedTeamsList, ThemeOptionsList } from "./NavSharedLists";

interface MobileNavDrawerProps {
  nav: UseNavBarReturn;
}

/**
 * Mobile navigation drawer with inline accordions and a pinned theme/auth footer.
 */
export function MobileNavDrawer({ nav }: MobileNavDrawerProps) {
  const {
    setIsMenuOpen,
    mounted,
    user,
    isAdmin,
    accountInitial,
    currentPlayer,
    players,
    groupedTeams,
    activePath,
    isActivePath,
    isTeamsActive,
    isPlayersActive,
    isAdminActive,
    currentTheme,
    currentThemeLabel,
    setTheme,
    handleLogout,
    navigateTo,
  } = nav;

  const [teamsOpen, setTeamsOpen] = useState(isTeamsActive);
  const [playersOpen, setPlayersOpen] = useState(isPlayersActive);
  const [themeOpen, setThemeOpen] = useState(false);

  useEffect(() => {
    setTeamsOpen(isTeamsActive);
    setPlayersOpen(isPlayersActive);
    setThemeOpen(false);
  }, [activePath, isTeamsActive, isPlayersActive]);

  return (
    <NavbarMenu className="bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md p-0">
      <div className="flex flex-col h-[calc(100dvh-4rem)] max-w-xl w-full mx-auto">
        {/* Scrollable navigation area */}
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2">
          {user && (
            <button
              type="button"
              onClick={() => navigateTo("/")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-base font-medium text-left transition-colors ${
                isActivePath("/")
                  ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                  : "text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              }`}
            >
              <span>Home</span>
              {isActivePath("/") && <CheckIcon className="w-4 h-4" />}
            </button>
          )}

          {/* Admin Direct Link */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigateTo(ADMIN_HREF)}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-base font-medium text-left transition-colors ${
                isAdminActive
                  ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                  : "text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              }`}
            >
              <span>Admin</span>
              {isAdminActive && <CheckIcon className="w-4 h-4" />}
            </button>
          )}

          {/* Teams Accordion (collapsed by default) */}
          {user && (
            <div className="flex flex-col">
              <button
                type="button"
                aria-expanded={teamsOpen}
                onClick={() => setTeamsOpen((prev) => !prev)}
                className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-base font-medium text-left transition-colors ${
                  isTeamsActive
                    ? "text-blue-700 dark:text-blue-400"
                    : "text-zinc-800 dark:text-zinc-100"
                } hover:bg-zinc-100 dark:hover:bg-zinc-900`}
              >
                <span>Teams</span>
                <ChevronDownIcon
                  size={18}
                  className={`text-zinc-500 dark:text-zinc-400 transition-transform duration-200 ${
                    teamsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {teamsOpen && (
                <div className="mt-1 ml-3 pl-3 border-l border-zinc-200 dark:border-zinc-800">
                  <GroupedTeamsList
                    groupedTeams={groupedTeams}
                    isActivePath={isActivePath}
                    onSelectTeam={navigateTo}
                    layout="mobile"
                  />
                </div>
              )}
            </div>
          )}

          {/* Players Accordion (expanded by default) */}
          {user && (
            <div className="flex flex-col">
              <button
                type="button"
                aria-expanded={playersOpen}
                onClick={() => setPlayersOpen((prev) => !prev)}
                className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-base font-medium text-left transition-colors ${
                  isPlayersActive
                    ? "text-blue-700 dark:text-blue-400"
                    : "text-zinc-800 dark:text-zinc-100"
                } hover:bg-zinc-100 dark:hover:bg-zinc-900`}
              >
                <span>Players</span>
                <ChevronDownIcon
                  size={18}
                  className={`text-zinc-500 dark:text-zinc-400 transition-transform duration-200 ${
                    playersOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {playersOpen && (
                <div className="mt-1 flex flex-col gap-1">
                  {players.map((player) => {
                    const href = `/player/${player.id}`;
                    const active = isActivePath(href);
                    return (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => navigateTo(href)}
                        className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-colors ${
                          active
                            ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                            : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar player={player} />
                          <span className="truncate">
                            {capitalize(player.name)}
                          </span>
                        </span>
                        {active && (
                          <CheckIcon className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pinned Drawer Footer */}
        <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 px-4 py-3 flex flex-col gap-2 bg-white/95 dark:bg-zinc-950/95">
          {user && (
            <div className="flex items-center gap-3 px-3 py-2 mb-1 rounded-xl bg-zinc-100/80 dark:bg-zinc-900/80 border border-zinc-200/70 dark:border-zinc-800/80">
              {currentPlayer ? (
                <PlayerAvatar player={currentPlayer} className="h-9 w-9" />
              ) : (
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                  {accountInitial ?? <UserIcon className="w-4 h-4" />}
                </span>
              )}
              <div className="min-w-0 flex-1">
                {currentPlayer && (
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {capitalize(currentPlayer.name)}
                  </p>
                )}
                {user.email && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {user.email}
                  </p>
                )}
              </div>
            </div>
          )}

          {mounted && (
            <Popover
              placement="top-end"
              isOpen={themeOpen}
              onOpenChange={setThemeOpen}
              offset={8}
            >
              <PopoverTrigger>
                <button
                  type="button"
                  aria-expanded={themeOpen}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <ThemeIcon theme={currentTheme} className="w-4 h-4" />
                    <span>Theme</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <span className="rounded-md bg-zinc-200/80 dark:bg-zinc-800 px-2 py-0.5 text-zinc-700 dark:text-zinc-200">
                      {currentThemeLabel}
                    </span>
                    <ChevronDownIcon
                      size={14}
                      className={`transition-transform duration-200 ${
                        themeOpen ? "rotate-180" : ""
                      }`}
                    />
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className={`${POPOVER_SURFACE_CLASS} w-44`}>
                <ThemeOptionsList
                  currentTheme={currentTheme}
                  onSelectTheme={(opt) => {
                    setTheme(opt);
                    setThemeOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          )}

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogoutIcon className="w-4 h-4" />
              <span>Log out</span>
            </button>
          ) : (
            <Button
              as={Link}
              href="/login"
              color="primary"
              variant="flat"
              className="w-full"
              onPress={() => setIsMenuOpen(false)}
            >
              Log in
            </Button>
          )}
        </div>
      </div>
    </NavbarMenu>
  );
}
