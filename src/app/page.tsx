import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getPlayerByUserId } from "@/services/playerService";
import {
  getPlayerGameHistory,
  getPlayerGamesInRange,
  getPlayerSessionDates,
} from "@/services/gameService";
import {
  getAllPlayersAverages,
  getKillStealingStats,
  getPlayerWinStreaks,
} from "@/services/statService";
import { HomeDashboard, HomeViewType } from "@/components/home/HomeDashboard";
import { HomeWelcome } from "@/components/home/HomeWelcome";
import { ActivityDay } from "@/components/home/RecentActivityCard";
import LoadingSpinner from "@/components/loadingSpinner";
import {
  addCalendarDays,
  formatPtMonthLabel,
  formatPtSessionLabel,
  formatPtWeekLabel,
  getPtMonthBounds,
  getPtWeekBounds,
  ptEndOfDay,
  ptStartOfDay,
  toPtDateString,
} from "@/lib/ptDate";

interface HomePageProps {
  searchParams: Promise<{ view?: string; date?: string }>;
}

const VALID_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function resolveViewType(view?: string): HomeViewType {
  if (view === "weekly" || view === "monthly") return view;
  return "session";
}

async function HomeContent({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <HomeWelcome
        message="Welcome to the DILF Squad! Please log in to view session recaps, match logs, and squad comparisons."
        showLoginButton
      />
    );
  }

  const player = await getPlayerByUserId(user.id);
  if (!player) {
    return (
      <HomeWelcome
        message="Welcome to the DILF Squad! Your account is not linked to a player profile yet."
        showLoginButton={false}
      />
    );
  }

  const viewType = resolveViewType(params.view);
  const requestedDate =
    params.date && VALID_DATE_RE.test(params.date) ? params.date : null;
  const todayPt = toPtDateString(new Date());

  const [sessionDates, streaks, allPlayersAverages, gameHistory] =
    await Promise.all([
      getPlayerSessionDates(player.id),
      getPlayerWinStreaks(player.id),
      getAllPlayersAverages(),
      getPlayerGameHistory(player.id),
    ]);

  const latestSessionDate = sessionDates[0] ?? null;

  let startStr = todayPt;
  let endStr = todayPt;
  let periodLabel = "";
  let prevUrl: string | null = null;
  let nextUrl: string | null = null;

  if (viewType === "session") {
    const activeSessionDate =
      requestedDate && sessionDates.includes(requestedDate)
        ? requestedDate
        : latestSessionDate;

    if (activeSessionDate) {
      startStr = activeSessionDate;
      endStr = activeSessionDate;
      periodLabel = formatPtSessionLabel(activeSessionDate);

      const idx = sessionDates.indexOf(activeSessionDate);
      const prevDate = idx >= 0 ? sessionDates[idx + 1] ?? null : null;
      const nextDate = idx > 0 ? sessionDates[idx - 1] ?? null : null;

      prevUrl = prevDate ? `/?view=session&date=${prevDate}` : null;
      nextUrl = nextDate
        ? nextDate === latestSessionDate
          ? "/"
          : `/?view=session&date=${nextDate}`
        : null;
    } else {
      periodLabel = "No sessions yet";
    }
  } else if (viewType === "weekly") {
    const baseDate = requestedDate ?? todayPt;
    const { startStr: wStart, endStr: wEnd } = getPtWeekBounds(baseDate);
    const { startStr: currentWeekStart } = getPtWeekBounds(todayPt);

    startStr = wStart;
    endStr = wEnd;
    periodLabel = formatPtWeekLabel(wStart, wEnd);

    const prevWeekDate = addCalendarDays(wStart, -7);
    const nextWeekDate = addCalendarDays(wStart, 7);
    prevUrl = `/?view=weekly&date=${prevWeekDate}`;
    nextUrl =
      wStart < currentWeekStart
        ? nextWeekDate === currentWeekStart
          ? "/?view=weekly"
          : `/?view=weekly&date=${nextWeekDate}`
        : null;
  } else {
    const baseDate = requestedDate ?? todayPt;
    const { startStr: mStart, endStr: mEnd } = getPtMonthBounds(baseDate);
    const { startStr: currentMonthStart } = getPtMonthBounds(todayPt);

    startStr = mStart;
    endStr = mEnd;
    periodLabel = formatPtMonthLabel(mStart);

    const [y, m] = mStart.split("-").map(Number);
    const prevMonth = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
    const nextMonth = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    prevUrl = `/?view=monthly&date=${prevMonth}`;
    nextUrl =
      mStart < currentMonthStart
        ? nextMonth === currentMonthStart
          ? "/?view=monthly"
          : `/?view=monthly&date=${nextMonth}`
        : null;
  }

  const periodGames =
    viewType === "session" && !latestSessionDate
      ? []
      : await getPlayerGamesInRange(
          player.id,
          ptStartOfDay(startStr),
          ptEndOfDay(endStr),
        );

  const killStealStats = getKillStealingStats(periodGames);

  const lifetime = allPlayersAverages.find((p) => p.playerId === player.id) ?? {
    playerId: player.id,
    playerName: player.name,
    playerColor: player.color,
    gamesPlayed: 0,
    kills: 0,
    damage: 0,
    winRate: 0,
    assists: 0,
    rescues: 0,
    recalls: 0,
  };

  // Build rolling 14-day PT activity grid
  const countsByPtDay = new Map<string, { games: number; wins: number }>();
  for (const entry of gameHistory) {
    if (!entry.playedAt) continue;
    const dayStr = toPtDateString(entry.playedAt);
    const existing = countsByPtDay.get(dayStr);
    if (existing) {
      existing.games += 1;
      if (entry.isWin) existing.wins += 1;
    } else {
      countsByPtDay.set(dayStr, {
        games: 1,
        wins: entry.isWin ? 1 : 0,
      });
    }
  }

  const activityDays: ActivityDay[] = [];
  for (let offset = -13; offset <= 0; offset++) {
    const dateStr = addCalendarDays(todayPt, offset);
    const counts = countsByPtDay.get(dateStr) ?? { games: 0, wins: 0 };
    activityDays.push({
      dateStr,
      label: formatPtSessionLabel(dateStr),
      games: counts.games,
      wins: counts.wins,
    });
  }

  return (
    <HomeDashboard
      player={player}
      currentStreak={streaks.currentStreak}
      viewType={viewType}
      periodLabel={periodLabel}
      prevUrl={prevUrl}
      nextUrl={nextUrl}
      latestSessionDate={
        latestSessionDate ? formatPtSessionLabel(latestSessionDate) : null
      }
      games={periodGames}
      killStealStats={killStealStats}
      lifetime={lifetime}
      allPlayersAverages={allPlayersAverages}
      activityDays={activityDays}
    />
  );
}

export default function Home({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
