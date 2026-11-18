"use client";

import { createMilestoneAction } from "@/actions/milestoneActions";
import { Button, Form, NumberInput, Select, SelectItem } from "@heroui/react";
import { useActionState } from "react";

/**
 * In this form I basically just need to get the measure,
 * the threshold, the name, and the level.
 *
 * Measure - select dropdown
 * Title - text input (default will be the measure and threshold and level)
 * Threshold - number input (must be positive)
 * Level - multiselect or check boxes (at least one should be selected)
 *
 * All of these fields must be filled with at least one level
 */

const measures = [
  { key: "kills", label: "Kills" },
  { key: "damage", label: "Damage" },
  { key: "assists", label: "Assists" },
  { key: "rescues", label: "Rescues" },
  { key: "recalls", label: "Recalls" },
  { key: "wins", label: "Wins" },
];

const levels = [
  { key: "team", label: "Team" },
  { key: "player", label: "Player" },
  { key: "team_player", label: "Team Player" },
];

interface milestoneFormProps {
  onSuccess?: () => void;
}

export default function MilestoneForm({ onSuccess }: milestoneFormProps) {
  const [{ errors, values }, formAction, isPending] = useActionState(
    async (prevState: any, formData: FormData) => {
      const result = await createMilestoneAction(prevState, formData);

      if (result.success && onSuccess) {
        onSuccess();
      }

      return result;
    },
    {
      success: false,
      errors: {},
      values: {
        measure: "",
        threshold: 1,
        level: [],
      },
    },
  );

  return (
    <Form validationErrors={errors} action={formAction}>
      <Select
        required
        label="Measure"
        name="measure"
        disabled={isPending}
        defaultSelectedKeys={[values.measure]}
        key={`measure-${values.measure}`}
      >
        {measures.map((measure) => (
          <SelectItem key={measure.key}>{measure.label}</SelectItem>
        ))}
      </Select>
      <NumberInput
        required
        minValue={1}
        label="Threshold"
        name="threshold"
        disabled={isPending}
        defaultValue={Number(values.threshold)}
      />
      <Select
        required
        label="Level"
        selectionMode="multiple"
        name="level"
        disabled={isPending}
        defaultSelectedKeys={values.level}
        key={`level-${values.level}`}
      >
        {levels.map((level) => (
          <SelectItem key={level.key}>{level.label}</SelectItem>
        ))}
      </Select>
      <div className="flex justify-end w-full">
        <Button type="submit" color="primary" isLoading={isPending}>
          Submit
        </Button>
      </div>
    </Form>
  );
}
