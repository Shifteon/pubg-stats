"use client";

import Link from "next/link";
import { Button } from "@heroui/react";

interface HomeWelcomeProps {
  message: string;
  showLoginButton: boolean;
}

export function HomeWelcome({ message, showLoginButton }: HomeWelcomeProps) {
  return (
    <div className="mt-14 mx-4 lg:mx-20">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl mb-4">
          DILF Squad
        </h1>
        <p className="text-xl text-default-500 max-w-2xl mx-auto mb-8">
          {message}
        </p>
        {showLoginButton && (
          <Button
            as={Link}
            href="/login"
            color="primary"
            size="lg"
            variant="shadow"
          >
            Log in
          </Button>
        )}
      </div>
    </div>
  );
}
