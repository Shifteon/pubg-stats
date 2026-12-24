"use client";

import React from 'react';
import { useTeamDashboard } from '@/contexts/TeamDashboardContext';
import { SharedHeadToHeadCard } from '@/components/dashboard/SharedHeadToHeadCard';

export function TeamHeadToHeadCard() {
  const { periodGames, teamOverview } = useTeamDashboard();

  return (
    <SharedHeadToHeadCard
      periodGames={periodGames}
      players={teamOverview.players}
    />
  );
}
