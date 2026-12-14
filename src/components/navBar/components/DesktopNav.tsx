"use client";

import React from "react";
import {
  Button,
  Link,
  NavbarContent,
  NavbarItem,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@heroui/react";
import { capitalize } from "@/utils/stringUtils";
import {
  ADMIN_HREF,
  DesktopMenuKey,
  UseNavBarReturn,
} from "../useNavBar";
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

interface DesktopNavProps {
  nav: UseNavBarReturn;
}

/**
 * Desktop navigation links (centered) and account/settings controls (right-aligned).
 */
export function DesktopNav({ nav }: DesktopNavProps) {
  const {
    openMenu,
    setOpenMenu,
    mounted,
    user,
    isAdmin,
    accountInitial,
    currentPlayer,
    players,
    groupedTeams,
    isActivePath,
    isTeamsActive,
    isPlayersActive,
    isAdminActive,
    currentTheme,
    setTheme,
    handleLogout,
    navigateTo,
  } = nav;

  const handlePopoverChange = (key: DesktopMenuKey) => (open: boolean) => {
    setOpenMenu(open ? key : null);
  };

  return (
    <>
      {/* Center: Desktop Primary Navigation */}
      <NavbarContent className="hidden sm:flex gap-1" justify="center">
        {user && (
          <NavbarItem isActive={isActivePath("/")}>
            <Link
              href="/"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActivePath("/")
                  ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                  : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
              }`}
            >
              Home
            </Link>
          </NavbarItem>
        )}

        {isAdmin && (
          <NavbarItem isActive={isAdminActive}>
            <Link
              href={ADMIN_HREF}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isAdminActive
                  ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                  : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
              }`}
            >
              Admin
            </Link>
          </NavbarItem>
        )}

        {user && (
          <>
            <NavbarItem isActive={isTeamsActive}>
              <Popover
                placement="bottom"
                isOpen={openMenu === "teams"}
                onOpenChange={handlePopoverChange("teams")}
                offset={10}
              >
                <PopoverTrigger>
                  <Button
                    disableRipple
                    variant="light"
                    aria-expanded={openMenu === "teams"}
                    className={`px-3 py-1.5 h-auto min-w-0 rounded-lg text-sm font-medium data-[hover=true]:bg-zinc-100 dark:data-[hover=true]:bg-zinc-800/70 ${
                      isTeamsActive
                        ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                        : "text-zinc-600 dark:text-zinc-300"
                    }`}
                    endContent={
                      <ChevronDownIcon
                        size={15}
                        className={`transition-transform duration-200 ${
                          openMenu === "teams" ? "rotate-180" : ""
                        }`}
                      />
                    }
                  >
                    Teams
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className={`${POPOVER_SURFACE_CLASS} w-[460px] max-w-[calc(100vw-2rem)] p-3`}
                >
                  <GroupedTeamsList
                    groupedTeams={groupedTeams}
                    isActivePath={isActivePath}
                    onSelectTeam={navigateTo}
                    layout="desktop"
                  />
                </PopoverContent>
              </Popover>
            </NavbarItem>

            <NavbarItem isActive={isPlayersActive}>
              <Popover
                placement="bottom"
                isOpen={openMenu === "players"}
                onOpenChange={handlePopoverChange("players")}
                offset={10}
              >
                <PopoverTrigger>
                  <Button
                    disableRipple
                    variant="light"
                    aria-expanded={openMenu === "players"}
                    className={`px-3 py-1.5 h-auto min-w-0 rounded-lg text-sm font-medium data-[hover=true]:bg-zinc-100 dark:data-[hover=true]:bg-zinc-800/70 ${
                      isPlayersActive
                        ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                        : "text-zinc-600 dark:text-zinc-300"
                    }`}
                    endContent={
                      <ChevronDownIcon
                        size={15}
                        className={`transition-transform duration-200 ${
                          openMenu === "players" ? "rotate-180" : ""
                        }`}
                      />
                    }
                  >
                    Players
                  </Button>
                </PopoverTrigger>
                <PopoverContent className={`${POPOVER_SURFACE_CLASS} w-56`}>
                  <div className="flex flex-col gap-1 w-full">
                    {players.map((player) => {
                      const href = `/player/${player.id}`;
                      const active = isActivePath(href);
                      return (
                        <button
                          key={player.id}
                          type="button"
                          onClick={() => navigateTo(href)}
                          className={`flex items-center justify-between w-full px-2.5 py-2 rounded-lg text-sm font-medium text-left transition-colors ${
                            active
                              ? "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                              : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <PlayerAvatar player={player} />
                            <span className="truncate">
                              {capitalize(player.name)}
                            </span>
                          </span>
                          {active && (
                            <CheckIcon className="w-4 h-4 shrink-0 ml-2" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            </NavbarItem>
          </>
        )}
      </NavbarContent>

      {/* Right: Account / Settings Popover (desktop only when signed in; Log in + Theme when signed out) */}
      <NavbarContent justify="end">
        {user ? (
          <NavbarItem className="hidden sm:flex">
            <Popover
              placement="bottom-end"
              isOpen={openMenu === "account"}
              onOpenChange={handlePopoverChange("account")}
              offset={10}
            >
              <PopoverTrigger>
                <Button
                  disableRipple
                  variant="light"
                  aria-label="Account and settings"
                  aria-expanded={openMenu === "account"}
                  className="px-2 py-1.5 h-auto min-w-0 rounded-full data-[hover=true]:bg-zinc-100 dark:data-[hover=true]:bg-zinc-800/70"
                  endContent={
                    <ChevronDownIcon
                      size={14}
                      className={`text-zinc-500 dark:text-zinc-400 transition-transform duration-200 ${
                        openMenu === "account" ? "rotate-180" : ""
                      }`}
                    />
                  }
                >
                  {currentPlayer ? (
                    <PlayerAvatar player={currentPlayer} className="h-8 w-8" />
                  ) : (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                      {accountInitial ?? <UserIcon className="w-4 h-4" />}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className={`${POPOVER_SURFACE_CLASS} w-60`}>
                <div className="flex flex-col w-full">
                  {user.email && (
                    <div className="px-2.5 py-2 border-b border-zinc-200 dark:border-zinc-800 mb-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Signed in as
                      </p>
                      <p className="text-xs text-zinc-700 dark:text-zinc-200 truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>
                  )}

                  {mounted && (
                    <div className="py-1">
                      <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Theme
                      </p>
                      <ThemeOptionsList
                        currentTheme={currentTheme}
                        onSelectTheme={setTheme}
                      />
                    </div>
                  )}

                  <div className="border-t border-zinc-200 dark:border-zinc-800 mt-1.5 pt-1.5">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <LogoutIcon className="w-4 h-4" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </NavbarItem>
        ) : (
          <>
            {mounted && (
              <NavbarItem className="hidden sm:flex">
                <Popover
                  placement="bottom-end"
                  isOpen={openMenu === "account"}
                  onOpenChange={handlePopoverChange("account")}
                  offset={10}
                >
                  <PopoverTrigger>
                    <Button
                      isIconOnly
                      variant="light"
                      aria-label="Theme settings"
                      aria-expanded={openMenu === "account"}
                      className="text-zinc-600 dark:text-zinc-300"
                    >
                      <ThemeIcon theme={currentTheme} className="w-5 h-5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className={`${POPOVER_SURFACE_CLASS} w-44`}>
                    <ThemeOptionsList
                      currentTheme={currentTheme}
                      onSelectTheme={(opt) => {
                        setTheme(opt);
                        setOpenMenu(null);
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </NavbarItem>
            )}
            <NavbarItem>
              <Button as={Link} href="/login" color="primary" variant="flat">
                Log in
              </Button>
            </NavbarItem>
          </>
        )}
      </NavbarContent>
    </>
  );
}
