import {
  MilestoneMeasure,
  MilestoneProgress,
} from "@/services/milestoneService";
import { capitalize } from "@/utils/stringUtils";
import {
  BiCalendar,
  BiFlag,
  BiPlusMedical,
  BiRadar,
  BiSolidCheckCircle,
  BiSolidTrophy,
  BiTargetLock,
} from "react-icons/bi";
import { FaFire, FaHandshakeSimple } from "react-icons/fa6";

export interface MilestoneProgressBarProps {
  milestoneProgress: MilestoneProgress;
  measure: MilestoneMeasure;
  currentStat: number;
  pace: number;
}

const MEASURE_COLOR: Record<
  MilestoneMeasure,
  { bg: string; gr: string; icon: string }
> = {
  kills: {
    bg: "bg-primary-100",
    gr: "bg-linear-to-r from-success to-primary",
    icon: "text-primary-600",
  },
  damage: {
    bg: "bg-warning-100",
    gr: "bg-linear-to-r from-primary to-warning",
    icon: "text-warning-600",
  },
  assists: {
    bg: "bg-success-100",
    gr: "bg-linear-to-r from-primary to-success",
    icon: "text-success-600",
  },
  rescues: {
    bg: "bg-danger-100",
    gr: "bg-linear-to-r from-primary to-danger",
    icon: "text-danger-600",
  },
  recalls: {
    bg: "bg-secondary-100",
    gr: "bg-linear-to-r from-warning to-secondary",
    icon: "text-secondary-600",
  },
  wins: {
    bg: "bg-amber-500/15",
    gr: "bg-linear-to-r from-secondary to-amber-400",
    icon: "text-amber-500",
  },
  gamesPlayed: {
    bg: "bg-cyan-500/15",
    gr: "bg-linear-to-r from-primary to-cyan-400",
    icon: "text-cyan-500",
  },
};

export default function MilestoneProgressBar({
  milestoneProgress,
  measure,
  currentStat,
  pace,
}: MilestoneProgressBarProps) {
  const sortedProgress = [...milestoneProgress].sort(
    (a, b) => a.threshold - b.threshold,
  );
  const metMilestonesIndexes = sortedProgress
    .filter((m) => m.isMet)
    .map((_, i) => i);

  const highestMetIndex =
    metMilestonesIndexes.length > 0
      ? metMilestonesIndexes[metMilestonesIndexes.length - 1]
      : -1;
  const prevThreshold =
    highestMetIndex >= 0 ? sortedProgress[highestMetIndex].threshold : 0;
  const nextMilestone =
    highestMetIndex + 1 < sortedProgress.length
      ? sortedProgress[highestMetIndex + 1]
      : sortedProgress[Math.max(0, highestMetIndex)];

  const span = nextMilestone.threshold - prevThreshold;
  const progressToNextMilestone =
    span > 0
      ? Math.min(100, Math.max(0, ((currentStat - prevThreshold) / span) * 100))
      : 100;

  const pointsToNextMilestone = Math.max(0, nextMilestone.threshold - currentStat);
  const eta = pace > 0 ? pointsToNextMilestone / pace : 0;

  const getProgressColor = (progress: number) => {
    if (progress > 70) return "text-success";
    if (progress > 40) return "text-warning";
    return "text-danger";
  };

  const getIcon = () => {
    const className = `${MEASURE_COLOR[measure].icon} text-xl`;
    switch (measure) {
      case "kills":
        return <BiTargetLock className={className} />;
      case "damage":
        return <FaFire className={className} />;
      case "assists":
        return <FaHandshakeSimple className={className} />;
      case "rescues":
        return <BiPlusMedical className={className} />;
      case "recalls":
        return <BiRadar className={className} />;
      case "wins":
        return <BiSolidTrophy className={className} />;
      case "gamesPlayed":
        return <BiCalendar className={className} />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full flex flex-col bg-content2 p-5 rounded-2xl">
      <div className="flex justify-between mb-10">
        <div className="flex gap-3">
          <div
            className={`${MEASURE_COLOR[measure].bg} p-4 rounded-2xl max-h-13`}
          >
            {getIcon()}
          </div>
          <p className="text-2xl text-bold">
            {measure === "gamesPlayed" ? "Games" : capitalize(measure)}
          </p>
        </div>
        <div className="flex gap-2 text-center">
          <div>
            <p className="text-sm text-default-600">Milestone Progress</p>
            <p>
              <span className="text-xl">{currentStat.toLocaleString()}</span> /{" "}
              {nextMilestone.threshold.toLocaleString()}
            </p>
          </div>
          <div className="text-xs border-l-1 border-default-600 pl-2 flex flex-col justify-center">
            <p className={`${getProgressColor(progressToNextMilestone)}`}>
              {progressToNextMilestone.toFixed(1)}%
            </p>
            <p>{pointsToNextMilestone.toLocaleString()} Left</p>
          </div>
        </div>
      </div>
      <div>
        <div className="flex justify-between text-center">
          <BiSolidCheckCircle className="text-3xl text-success-500" />
          <BiFlag className="text-3xl" />
        </div>
        <div className="h-[10px] bg-default-200 rounded-lg w-full">
          <div
            className={`h-full ${MEASURE_COLOR[measure].gr} rounded-lg`}
            style={{ width: `${progressToNextMilestone}%` }}
          />
        </div>
        <div className="flex justify-between text-center mt-1">
          <p>{prevThreshold.toLocaleString()}</p>
          <p>{nextMilestone.threshold.toLocaleString()}</p>
        </div>
      </div>
      <div className="flex justify-between text-default-600 mt-2">
        <p>
          Pace: {pace.toFixed(1)} {measure === "gamesPlayed" ? "games" : measure} / game
        </p>
        <p>ETA: {eta.toFixed(1)} games</p>
      </div>
    </div>
  );
}
