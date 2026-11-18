"use server";

import { milestonesInsertSchema } from "@/db/schema";
import { createMilestone } from "@/services/milestoneService";
import { revalidatePath } from "next/cache";
import z, { success } from "zod";

const createMilestoneActionSchema = milestonesInsertSchema.extend({
  threshold: milestonesInsertSchema.shape.threshold.min(1),
});

export async function createMilestoneAction(prevState: any, formData: FormData) {
  const measure = formData.get("measure") as string;
  const threshold = Number(formData.get("threshold"));
  const level = formData.getAll("level") as string[];

  const parsedData = createMilestoneActionSchema.safeParse({
    measure: measure,
    threshold: threshold,
    isTeamLevel: level.includes("team"),
    isPlayerLevel: level.includes("player"),
    isTeamPlayerLevel: level.includes("team_player"),
  });

  if (!parsedData.success) {
    return {
      success: false,
      errors: z.flattenError(parsedData.error).fieldErrors,
      values: {
        measure: measure,
        threshold: threshold,
        level: level,
      },
    };
  }

  await createMilestone(parsedData.data);

  revalidatePath('/admin/milestones');
  revalidatePath('/milestones');

  return {
    errors: {},
    success: true,
    values: {
      measure: measure,
      threshold: threshold,
      level: level,
    },
  };
}
