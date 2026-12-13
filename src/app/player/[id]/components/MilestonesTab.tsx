import MilestoneProgressBar from "@/components/milestones/MilestoneProgressBar";
import {
  getPlayerMilestonesMet,
  MilestoneMeasure,
} from "@/services/milestoneService";

interface MilestonesTabProps {
  playerId: string;
}

export default async function MilestonesTab({ playerId }: MilestonesTabProps) {
  const { milestonesMet, currentStats } = await getPlayerMilestonesMet(playerId);
  const gamesPlayed = currentStats.gamesPlayed;

  const measures = Object.keys(milestonesMet) as MilestoneMeasure[];

  return (
    <div className="w-full flex flex-col gap-3">
      {measures.map((measure) => {
        const pace =
          measure === "gamesPlayed"
            ? 1
            : gamesPlayed > 0
              ? currentStats[measure] / gamesPlayed
              : 0;

        return (
          <MilestoneProgressBar
            key={measure}
            measure={measure}
            milestoneProgress={milestonesMet[measure]}
            currentStat={currentStats[measure] || 0}
            pace={pace}
          />
        );
      })}
    </div>
  );
}
