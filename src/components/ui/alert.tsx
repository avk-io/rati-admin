import * as React from "react";
import { cn } from "@/lib/utils";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "warning" | "error" | "success";
}

const variantClasses: Record<NonNullable<AlertProps["variant"]>, string> = {
  info: "bg-sage-50 border-sage-400 text-sage-900",
  warning: "bg-amber-50 border-amber-500 text-amber-900",
  error: "bg-clay-50 border-clay-600 text-clay-900",
  success: "bg-emerald-50 border-emerald-600 text-emerald-900",
};

export function Alert({
  variant = "info",
  className,
  children,
  ...props
}: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "border-l-4 rounded-md p-4 text-sm",
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function AlertTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h4 className={cn("font-semibold mb-1", className)} {...props}>
      {children}
    </h4>
  );
}

export function AlertDescription({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-sm opacity-90", className)} {...props}>
      {children}
    </p>
  );
}
