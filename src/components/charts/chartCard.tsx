"use client";

import React from "react";

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
}

export default function ChartCard({
  title,
  subtitle,
  isEmpty = false,
  emptyMessage = "No Data Available",
  children,
}: ChartCardProps) {
  return (
    <div className="bg-content2 border border-divider rounded-xl p-4 flex flex-col gap-3 w-full">
      <div className="flex flex-col gap-0.5">
        <h2 className="font-semibold text-base text-foreground">{title}</h2>
        {subtitle && <p className="text-xs text-default-500">{subtitle}</p>}
      </div>
      {isEmpty ? (
        <div className="w-full flex items-center justify-center p-8 text-default-400 text-sm">
          {emptyMessage}
        </div>
      ) : (
        <div className="w-full flex justify-center">{children}</div>
      )}
    </div>
  );
}
