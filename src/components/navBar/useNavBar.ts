"use client";

import { useEffect, useMemo, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname, useRouter } from "next/navigation";
import { Players, Teams } from "@/types";
import { useUser } from "@/contexts/UserContext";
import { createClient } from "@/lib/supabase/client";

export type DesktopMenuKey = "teams" | "players" | "account";
export type ThemeOption = "dark" | "light" | "system";

export const THEME_OPTIONS: { key: ThemeOption; label: string }[] = [
  { key: "dark", label: "Dark" },
  { key: "light", label: "Light" },
  { key: "system", label: "System" },
];

export const ADMIN_HREF = "/admin/games";

const ADMIN_EMAILS = new Set([
  "bpwyatt04@gmail.com",
  "isaacl1698@gmail.com",
]);

export interface GroupedTeams {
  fourStack: Teams;
  trios: Teams;
  duos: Teams;
}

/**
 * Shared navigation state, data fetching, grouping, and actions for desktop and mobile NavBar views.
 */
export function useNavBar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<DesktopMenuKey | null>(null);
  const [mounted, setMounted] = useState(false);

  const [teams, setTeams] = useState<Teams>([]);
  const [players, setPlayers] = useState<Players>([]);

  const activePath = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const { theme, setTheme } = useTheme();

  const isAdmin = Boolean(user?.email && ADMIN_EMAILS.has(user.email));

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    fetch("/api/team")
      .then((res) => res.json())
      .then((data: Teams) => setTeams(data))
      .catch((err) => console.error("Error fetching teams:", err));

    fetch("/api/player")
      .then((res) => res.json())
      .then((data: Players) => setPlayers(data))
      .catch((err) => console.error("Error fetching players:", err));
  }, [user]);

  useEffect(() => {
    setOpenMenu(null);
    setIsMenuOpen(false);
  }, [activePath]);

  const groupedTeams: GroupedTeams = useMemo(() => {
    const fourStack = teams.filter((t) => t.players.length >= 4);
    const trios = teams.filter((t) => t.players.length === 3);
    const duos = teams.filter((t) => t.players.length <= 2);
    return { fourStack, trios, duos };
  }, [teams]);

  const currentPlayer = useMemo(
    () => (user ? players.find((p) => p.userId === user.id) ?? null : null),
    [players, user],
  );

  const isActivePath = (path: string) => activePath === path;
  const isTeamsActive = activePath.startsWith("/team/");
  const isPlayersActive = activePath.startsWith("/player/");
  const isAdminActive = activePath.startsWith("/admin");

  const currentTheme: ThemeOption =
    theme === "light" || theme === "dark" || theme === "system"
      ? theme
      : "dark";

  const currentThemeLabel =
    THEME_OPTIONS.find((opt) => opt.key === currentTheme)?.label ?? "Dark";

  const accountInitial = user?.email
    ? user.email.charAt(0).toUpperCase()
    : null;

  const handleLogout = async () => {
    setOpenMenu(null);
    setIsMenuOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const navigateTo = (href: string) => {
    setOpenMenu(null);
    setIsMenuOpen(false);
    router.push(href);
  };

  return {
    isMenuOpen,
    setIsMenuOpen,
    openMenu,
    setOpenMenu,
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
  };
}

export type UseNavBarReturn = ReturnType<typeof useNavBar>;
