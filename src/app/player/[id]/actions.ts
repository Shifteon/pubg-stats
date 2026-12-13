"use server";

import { getGameById } from "@/services/gameService";
import { Game } from "@/types";

export async function fetchGameDetails(
  gameId: string,
  gameNumber = 1,
): Promise<Game | null> {
  return getGameById(gameId, gameNumber);
}
