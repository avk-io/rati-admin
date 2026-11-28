import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  default: "bg-sage-700 text-white hover:bg-sage-800 active:bg-sage-900",
  destructive: "bg-clay-600 text-white hover:bg-clay-700 active:bg-clay-800",
  outline:
    "border border-sage-300 text-sage-800 bg-white hover:bg-sage-50 active:bg-sage-100",
  secondary:
    "bg-sage-100 text-sage-900 hover:bg-sage-200 active:bg-sage-300",
  ghost: "text-sage-700 hover:bg-sage-100 active:bg-sage-200",
  link: "underline-offset-4 hover:underline text-sage-700",
};

const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  default: "h-9 px-4 py-2 text-sm",
  sm: "h-8 px-3 text-xs",
  lg: "h-10 px-6 text-base",
  icon: "h-9 w-9",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
