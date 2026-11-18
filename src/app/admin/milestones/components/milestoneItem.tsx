"use client";

import { milestonesSelectType } from "@/db/schema";
import { Button } from "@heroui/react";
import { BiEdit, BiTrash } from "react-icons/bi";

interface milestoneItemProps {
  milestone: milestonesSelectType;
}

export default function MilestoneItem({ milestone }: milestoneItemProps) {
  return (
    <div className="w-full bg-content2 p-5 rounded-2xl flex justify-between">
      <div className="flex gap-2">
        <p>Measure: {milestone.measure}</p>
        <p>Threshold: {milestone.threshold}</p>
        <p>Is team level: {milestone.isTeamLevel ? "yes" : "no"}</p>
        <p>Is player level: {milestone.isPlayerLevel ? "yes" : "no"}</p>
        <p>
          Is team player level: {milestone.isTeamPlayerLevel ? "yes" : "no"}
        </p>
      </div>
      <div>
        <Button isIconOnly aria-label="edit milestone" color="primary" className="mr-3">
          <BiEdit />
        </Button>
        <Button isIconOnly aria-label="delete milestone" color="danger">
          <BiTrash />
        </Button>
      </div>
    </div>
  );
}
