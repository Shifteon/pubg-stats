"use client";

import { AVATAR_SRC_MAP } from "@/constants";
import { capitalize } from "@/utils/stringUtils";
import { Avatar, Chip } from "@heroui/react";

const CloseIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    aria-hidden="true"
    focusable="false"
    height="1em"
    role="presentation"
    viewBox="0 0 24 24"
    width="1em"
    {...props}
  >
    <path
      d="M12 2a10 10 0 1010 10A10.011 10.011 0 0012 2zm4.3 14.3a.996.996 0 01-1.41 0L12 13.41l-2.89 2.89a.996.996 0 11-1.41-1.41L10.59 12 7.7 9.11a.996.996 0 111.41-1.41L12 10.59l2.89-2.89a.996.996 0 111.41 1.41L13.41 12l2.89 2.89a.996.996 0 010 1.41z"
      fill="currentColor"
    />
  </svg>
);

const PlusIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    aria-hidden="true"
    focusable="false"
    height="1em"
    role="presentation"
    viewBox="0 0 24 24"
    width="1em"
    {...props}
  >
    <path
      d="M12 2a10 10 0 1010 10A10.011 10.011 0 0012 2zm5 11h-4v4a1 1 0 01-2 0v-4H7a1 1 0 010-2h4V7a1 1 0 012 0v4h4a1 1 0 010 2z"
      fill="currentColor"
    />
  </svg>
);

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

  const handleToggle = (memberId: string) => {
    const nextIds = selectedIds.includes(memberId)
      ? selectedIds.filter((id) => id !== memberId)
      : [...selectedIds, memberId];
    onChange(nextIds);
  };

  return (
    <div className="p-2 mt-2">
      <p className="text-sm text-default-500 mb-2">Filter Members</p>
      <div className="flex flex-wrap gap-2">
        {members.map((member) => {
          const isSelected = selectedIds.includes(member.id);
          const displayName = capitalize(member.name);

          return (
            <Chip
              key={member.id}
              variant={isSelected ? "solid" : "bordered"}
              color={isSelected ? "primary" : "default"}
              avatar={
                <Avatar
                  name={displayName.charAt(0)}
                  src={AVATAR_SRC_MAP[member.name.toLowerCase()]?.src}
                />
              }
              endContent={isSelected ? <CloseIcon /> : <PlusIcon />}
              onClick={() => handleToggle(member.id)}
              className="cursor-pointer select-none"
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: member.color }}
                />
                {displayName}
              </span>
            </Chip>
          );
        })}
      </div>
    </div>
  );
}
