"use client";

import { AVATAR_SRC_MAP } from "@/constants";
import { capitalize } from "@/utils/stringUtils";
import { Avatar, Button, Chip, Tooltip } from "@heroui/react";

export interface MemberFilterOption {
  id: string;
  name: string;
  color: string;
}

export interface MemberFilterProps {
  members: MemberFilterOption[];
  selectedIds: string[];
  onChange: (selectedIds: string[]) => void;
}

export default function MemberFilter({
  members,
  selectedIds,
  onChange,
}: MemberFilterProps) {
  if (members.length === 0) return null;

  const allSelected = members.every((member) =>
    selectedIds.includes(member.id),
  );

  const handleToggle = (memberId: string) => {
    const nextIds = selectedIds.includes(memberId)
      ? selectedIds.filter((id) => id !== memberId)
      : [...selectedIds, memberId];
    onChange(nextIds);
  };

  const handleSelectAll = () => {
    onChange(members.map((member) => member.id));
  };

  return (
    <div className="sticky top-2 z-20 bg-content2/95 backdrop-blur-md border border-divider rounded-xl p-4 mt-2 flex flex-col gap-3 w-full shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-base text-foreground">
          Filter Members
        </p>
        <Tooltip
          content="All members are already selected"
          isDisabled={!allSelected}
        >
          <span className="inline-flex">
            <Button
              size="sm"
              color="primary"
              variant="flat"
              isDisabled={allSelected}
              onPress={handleSelectAll}
            >
              Select All
            </Button>
          </span>
        </Tooltip>
      </div>
      <div className="flex flex-wrap gap-2">
        {members.map((member) => {
          const isSelected = selectedIds.includes(member.id);
          const displayName = capitalize(member.name);

          return (
            <Chip
              key={member.id}
              variant="bordered"
              avatar={
                <Avatar
                  name={displayName.charAt(0)}
                  src={AVATAR_SRC_MAP[member.name.toLowerCase()]?.src}
                />
              }
              onClick={() => handleToggle(member.id)}
              style={
                isSelected
                  ? {
                      borderColor: member.color,
                      backgroundColor: `color-mix(in srgb, ${member.color} 18%, transparent)`,
                    }
                  : undefined
              }
              className={`cursor-pointer select-none transition-all ${
                isSelected
                  ? "text-foreground hover:brightness-125 hover:scale-[1.02] hover:shadow-sm"
                  : "border-divider text-default-400 opacity-60 hover:opacity-90"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {displayName}
              </span>
            </Chip>
          );
        })}
      </div>
    </div>
  );
}
