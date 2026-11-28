import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: "default" | "outline" | "underlined";
}

const variants: Record<NonNullable<InputProps["variant"]>, string> = {
  default:
    "w-full px-3 py-2 text-sm text-sage-950 border border-sage-300 rounded-md shadow-xs placeholder:text-sage-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 bg-white transition-colors disabled:opacity-50 disabled:pointer-events-none",
  outline:
    "w-full px-3 py-2 text-sm text-sage-950 border border-sage-500 rounded-md shadow-xs placeholder:text-sage-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 bg-white transition-colors disabled:opacity-50 disabled:pointer-events-none",
  underlined:
    "w-full px-3 py-2 text-sm text-sage-950 border-0 border-b-2 border-sage-500 rounded-none placeholder:text-sage-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 bg-white transition-colors disabled:opacity-50 disabled:pointer-events-none",
};

export function Input({
  className,
  variant = "default",
  ...props
}: InputProps) {
  return <input className={cn(variants[variant], className)} {...props} />;
}
