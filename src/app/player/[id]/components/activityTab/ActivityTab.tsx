import { getPlayerGameHistory } from "@/services/gameService";
import ActivityView from "./ActivityView";

interface ActivityTabProps {
  playerId: string;
}

export default async function ActivityTab({ playerId }: ActivityTabProps) {
  const games = await getPlayerGameHistory(playerId);

  return <ActivityView games={games} />;
}
