import { milestonesInsertType, milestonesSelectType } from "@/db/schema";
import { insertMilestone, selectMilestones } from "@/repositories/milestonesRepository";

export const createMilestone = async (milestone: milestonesInsertType) => {
  await insertMilestone(milestone);
};

export const getMilestones = async (): Promise<milestonesSelectType[]> => {
  return await selectMilestones();
};
