import TeamView from "@/app/team/[teamId]/components/teamView";
import MilestonesTab from "./components/milestonesTab/milestonesTab";

type Params = Promise<{ teamId: string }>;

export default async function TeamPage({ params }: { params: Params }) {
  const { teamId } = await params;

  return <TeamView teamId={teamId} milestonesTab={<MilestonesTab teamId={teamId} />} />;
}
