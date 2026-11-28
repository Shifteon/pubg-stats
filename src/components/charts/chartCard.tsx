"use client";

import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  Tooltip,
  useDisclosure,
} from "@heroui/react";
import React from "react";

const ExpandIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    aria-hidden="true"
    focusable="false"
    height="1em"
    role="presentation"
    viewBox="0 0 24 24"
    width="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M15 3h6v6" />
    <path d="M9 21H3v-6" />
    <path d="M21 3l-7 7" />
    <path d="M3 21l7-7" />
  </svg>
);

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
  const { isOpen, onOpen, onOpenChange } = useDisclosure();

  return (
    <>
      <div className="bg-content2 border border-divider rounded-xl p-4 flex flex-col gap-3 w-full">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-semibold text-base text-foreground">{title}</h2>
            {subtitle && <p className="text-xs text-default-500">{subtitle}</p>}
          </div>
          {!isEmpty && (
            <Tooltip content="Expand chart">
              <Button
                isIconOnly
                size="sm"
                variant="light"
                aria-label={`Expand ${title}`}
                onPress={onOpen}
                className="text-default-400 hover:text-foreground shrink-0"
              >
                <ExpandIcon className="w-4 h-4" />
              </Button>
            </Tooltip>
          )}
        </div>
        {isEmpty ? (
          <div className="w-full flex items-center justify-center p-8 text-default-400 text-sm">
            {emptyMessage}
          </div>
        ) : (
          <div className="w-full flex justify-center">{children}</div>
        )}
      </div>

      {!isEmpty && (
        <Modal
          isOpen={isOpen}
          onOpenChange={onOpenChange}
          size="full"
          backdrop="blur"
          classNames={{
            base: "bg-content2 border border-divider",
          }}
        >
          <ModalContent>
            <ModalHeader className="flex flex-col gap-0.5">
              <span>{title}</span>
              {subtitle && (
                <span className="text-xs font-normal text-default-500">
                  {subtitle}
                </span>
              )}
            </ModalHeader>
            <ModalBody className="pb-6 flex items-center justify-center w-full">
              {children}
            </ModalBody>
          </ModalContent>
        </Modal>
      )}
    </>
  );
}
