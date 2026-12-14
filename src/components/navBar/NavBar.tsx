"use client";

import React from "react";
import {
  Link,
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavbarMenuToggle,
} from "@heroui/react";
import { useNavBar } from "./useNavBar";
import { Logo } from "./components/NavIcons";
import { DesktopNav } from "./components/DesktopNav";
import { MobileNavDrawer } from "./components/MobileNavDrawer";

export default function NavBar() {
  const nav = useNavBar();

  return (
    <Navbar
      position="static"
      maxWidth="xl"
      isMenuOpen={nav.isMenuOpen}
      onMenuOpenChange={nav.setIsMenuOpen}
      className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md"
    >
      {/* Left: Mobile toggle + Brand */}
      <NavbarContent justify="start">
        <NavbarMenuToggle
          aria-label={nav.isMenuOpen ? "Close menu" : "Open menu"}
          className="sm:hidden text-zinc-700 dark:text-zinc-200"
        />
        <NavbarBrand>
          <Link
            href="/"
            color="foreground"
            className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            <Logo />
            <span>DILF Squad</span>
          </Link>
        </NavbarBrand>
      </NavbarContent>

      <DesktopNav nav={nav} />
      <MobileNavDrawer nav={nav} />
    </Navbar>
  );
}
