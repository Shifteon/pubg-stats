import { getMilestones } from "@/services/milestoneService";

export default async function MilestonesTab() {
  const milestones = await getMilestones();

  return (
    <div>
      {milestones.length ? <p>yep</p> : <p>No milestones yet!</p>}
    </div>
  );
}
