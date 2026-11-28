"use client";

import * as React from "react";
import { Check, Copy, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface SecretItem {
  label: string;
  value: string;
}

interface SecretModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  secrets: SecretItem[];
}

export function SecretModal({
  open,
  onClose,
  title,
  description,
  secrets,
}: SecretModalProps) {
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  if (!open) return null;

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API may fail outside secure contexts; user can still select text.
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-xl border border-sage-200">
        <h3 className="text-lg font-bold text-sage-950">{title}</h3>
        {description && (
          <p className="mt-1 text-sm text-sage-600">{description}</p>
        )}

        <div className="mt-4 space-y-3">
          {secrets.map((item) => (
            <div
              key={item.label}
              className="rounded-md bg-sage-50 border border-sage-200 p-3"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium uppercase tracking-wider text-sage-500">
                  {item.label}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(item.label, item.value)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sage-700 hover:text-sage-950 cursor-pointer"
                >
                  {copiedKey === item.label ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <code className="block font-mono text-xs break-all text-sage-950 select-all">
                {item.value}
              </code>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-md border-l-4 border-amber-500 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            This credential is shown only once and cannot be retrieved again.
            Store it securely before closing this dialog.
          </span>
        </div>

        <div className="mt-5 flex justify-end">
          <Button onClick={onClose}>I have saved these credentials</Button>
        </div>
      </div>
    </div>
  );
}
