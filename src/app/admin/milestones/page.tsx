import { getMilestones } from "@/services/milestoneService";
import MilestoneModal from "./components/milestoneModal";
import MilestoneItem from "./components/milestoneItem";

export default async function MilestonesAdminPage() {
  const milestones = await getMilestones();

  return (
    <div className="p-3 flex flex-col gap-2">
      <div className="flex justify-between">
        <h2 className="text-4xl">Milestone Admin</h2>
        <MilestoneModal />
      </div>
      <h3 className="text-2xl">Milestones</h3>
      {milestones.length ? (
        milestones.map((milestone) => (
          <MilestoneItem milestone={milestone} key={milestone.id} />
        ))
      ) : (
        <p>No milestones yet!</p>
      )}
    </div>
  );
}
