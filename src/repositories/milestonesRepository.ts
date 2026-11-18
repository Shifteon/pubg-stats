import { db as connection } from "@/db";
import { milestones, milestonesInsertType, milestonesSelectType } from "@/db/schema";

const db = connection;

// TODO: Make a new type that explicitly omits the id?
export const insertMilestone = async (milestone: milestonesInsertType) => {
  // TODO: If all the calls are this simple maybe I don't need a repository lol
  // perhaps the selects will be more complex
  await db.insert(milestones).values(milestone);
};

export const selectMilestones = async (): Promise<milestonesSelectType[]> => {
  return await db.select().from(milestones);
}
