import React from "react";
import Icon from "@/components/ui/Icon";

const companyLinks = ["About", "Careers", "Press", "Contact"];
const helpLinks = ["Help Center", "Guides", "Privacy Policy", "Terms of Service"];

const socialIcons: { name: "x-social" | "linkedin" | "instagram" | "youtube"; label: string }[] = [
  { name: "x-social", label: "X (Twitter)" },
  { name: "linkedin", label: "LinkedIn" },
  { name: "instagram", label: "Instagram" },
  { name: "youtube", label: "YouTube" },
];

export default function Footer() {
  return (
    <footer className="bg-text-primary text-bg-primary">
      {/* Main footer content */}
      <div className="container py-8 sm:py-12">
        <div className="grid grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-8">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-1 flex flex-col gap-2">
            <div className="flex items-baseline gap-0.5">
              <span className="text-[24px] sm:text-[26px] font-bold leading-none tracking-tight">
                BiasLens
              </span>
              <span className="text-[11px] font-medium text-[#9CA3AF] leading-none self-end mb-[2px] ml-0.5">
                News
              </span>
            </div>
            <p className="text-[13px] text-[#9CA3AF] leading-relaxed mt-1">
              Balanced news coverage, powered by AI.
            </p>
          </div>

          {/* Company column */}
          <div>
            <h4 className="text-[14px] font-semibold mb-3 sm:mb-4">Company</h4>
            <ul className="flex flex-col gap-2 sm:gap-2.5">
              {companyLinks.map((link) => (
                <li key={link}>
                  <a
                    href="#"
                    className="text-[13px] text-[#9CA3AF] hover:text-bg-primary transition-colors"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Help column */}
          <div>
            <h4 className="text-[14px] font-semibold mb-3 sm:mb-4">Help</h4>
            <ul className="flex flex-col gap-2 sm:gap-2.5">
              {helpLinks.map((link) => (
                <li key={link}>
                  <a
                    href="#"
                    className="text-[13px] text-[#9CA3AF] hover:text-bg-primary transition-colors"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect column */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="text-[14px] font-semibold mb-3 sm:mb-4">Connect</h4>
            <div className="flex items-center gap-4">
              {socialIcons.map((icon) => (
                <a
                  key={icon.name}
                  href="#"
                  aria-label={icon.label}
                  className="text-[#9CA3AF] hover:text-bg-primary transition-colors p-1 -ml-1 sm:ml-0"
                >
                  <Icon name={icon.name} size={18} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom copyright bar */}
      <div className="border-t border-[#2A2A2A]">
        <div className="container py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p className="text-[12px] text-[#9CA3AF]">
            © 2026 BiasLens News. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
