import React from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "text";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: [
    "bg-text-primary text-bg-primary",
    "hover:bg-[#1a2a2c]",
    "disabled:bg-[#D1D5DB] disabled:text-[#9CA3AF] disabled:cursor-not-allowed",
  ].join(" "),
  secondary: [
    "bg-bg-secondary text-text-primary border border-border",
    "hover:bg-[#E5E5E5]",
    "disabled:bg-[#F3F4F6] disabled:text-[#9CA3AF] disabled:cursor-not-allowed",
  ].join(" "),
  outline: [
    "bg-transparent text-text-primary border border-text-primary",
    "hover:bg-text-primary hover:text-bg-primary",
    "disabled:border-[#D1D5DB] disabled:text-[#9CA3AF] disabled:cursor-not-allowed",
  ].join(" "),
  text: [
    "bg-transparent text-text-primary underline underline-offset-2",
    "hover:text-[#1D4ED8]",
    "disabled:text-[#9CA3AF] disabled:no-underline disabled:cursor-not-allowed",
  ].join(" "),
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-4 py-1.5 text-[13px]",
  md: "px-5 py-2 text-[14px]",
  lg: "px-6 py-2.5 text-[15px]",
};

const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  children,
  className = "",
  ...props
}) => {
  return (
    <button
      className={[
        "inline-flex items-center justify-center gap-2",
        "font-medium rounded-full",
        "transition-all duration-200 ease-in-out",
        "cursor-pointer select-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary",
        sizeStyles[size],
        variantStyles[variant],
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
