"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "For You", href: "#" },
  { name: "Local", href: "#" },
  { name: "Blindspot", href: "#" },
];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="w-full relative z-40">
      {/* ── Top utility bar ── */}
      <div className="bg-text-primary text-bg-primary overflow-hidden">
        <div className="container flex items-center justify-between h-8 text-[11px]">
          {/* Left side (hidden on small screens to prevent overflow overlap) */}
          <div className="hidden md:flex items-center gap-4">
            <span className="opacity-80 hover:opacity-100 cursor-pointer transition-opacity whitespace-nowrap">
              Browser Extension
            </span>
            <div className="flex items-center gap-1.5 opacity-80 whitespace-nowrap">
              <span>Theme:</span>
              <button className="font-semibold underline underline-offset-2 cursor-pointer hover:opacity-80">
                Light
              </button>
              <button className="cursor-pointer hover:opacity-80">Dark</button>
              <button className="cursor-pointer hover:opacity-80">Auto</button>
            </div>
          </div>

          {/* Right side (responsively truncated for mobile) */}
          <div className="flex items-center gap-3 sm:gap-4 ml-auto whitespace-nowrap">
            <span className="opacity-80 hidden sm:inline">Monday, June 1, 2026</span>
            <span className="opacity-80 hover:opacity-100 cursor-pointer transition-opacity hidden xs:inline">
              Set Location
            </span>
            <div className="flex items-center gap-1.5">
              <Icon name="globe" size={12} className="opacity-70 flex-shrink-0" />
              <span className="opacity-80 truncate">International Edition</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main navigation bar ── */}
      <div className="bg-bg-primary border-b border-border">
        <div className="container flex items-center justify-between h-14">
          {/* Left: Hamburger + Logo + Nav */}
          <div className="flex items-center gap-4 sm:gap-6">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="cursor-pointer hover:opacity-70 transition-opacity p-1 -ml-1"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <Icon name={mobileMenuOpen ? "x-social" : "menu"} size={22} />
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-baseline gap-0.5 group">
              <span className="text-[24px] sm:text-[26px] font-bold leading-none tracking-tight text-text-primary">
                BiasLens
              </span>
              <span className="text-[11px] font-medium text-text-secondary leading-none self-end mb-[2px] ml-0.5">
                News
              </span>
            </Link>

            {/* Nav links (desktop) */}
            <nav className="hidden md:flex items-center gap-5 ml-2">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  className="text-[14px] font-medium text-text-primary hover:text-text-secondary transition-colors"
                >
                  {link.name}
                </a>
              ))}
            </nav>
          </div>

          {/* Right: Subscribe + Login/UserButton */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="primary" size="sm" className="px-3 sm:px-4 text-[12px] sm:text-[13px]">
              Subscribe
            </Button>
            <Show when="signed-out">
              <SignInButton mode="modal">
                <Button variant="outline" size="sm" className="px-3 sm:px-4 text-[12px] sm:text-[13px]">
                  Login
                </Button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <UserButton />
            </Show>
          </div>
        </div>
      </div>

      {/* ── Mobile Drawer Menu ── */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-bg-primary border-b border-border shadow-lg animate-in slide-in-from-top duration-200">
          <div className="container py-4 flex flex-col gap-4">
            {/* Main Nav Links */}
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[15px] font-medium text-text-primary hover:text-text-secondary py-1.5 transition-colors border-b border-border/40 last:border-0"
                >
                  {link.name}
                </a>
              ))}
            </nav>

            {/* Mobile Utility Controls */}
            <div className="pt-2 border-t border-border flex flex-col gap-3 text-[13px] text-text-secondary">
              <div className="flex items-center justify-between">
                <span>Theme</span>
                <div className="flex items-center gap-2">
                  <button className="px-2 py-0.5 text-[12px] font-medium bg-text-primary text-bg-primary rounded">
                    Light
                  </button>
                  <button className="px-2 py-0.5 text-[12px] font-medium hover:bg-bg-secondary rounded">
                    Dark
                  </button>
                  <button className="px-2 py-0.5 text-[12px] font-medium hover:bg-bg-secondary rounded">
                    Auto
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>Location</span>
                <button className="text-text-primary font-medium hover:underline">
                  Set Location
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span>Browser Extension</span>
                <button className="text-text-primary font-medium hover:underline">
                  Get Extension
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
