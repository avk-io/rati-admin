"use client";

import * as React from "react";
import { generateIdempotencyKey, post } from "@/api/client";
import type { WalletAdjustmentResponse } from "@/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatInrFromPaise } from "@/lib/utils";

interface WalletAdjustmentModalProps {
  open: boolean;
  onClose: () => void;
  brandId: string;
  brandName: string;
  currentBalancePaise: number;
  onSuccess: (nextBalancePaise: number) => void;
}

export function WalletAdjustmentModal(props: WalletAdjustmentModalProps) {
  if (!props.open) return null;
  return <WalletAdjustmentForm key={props.brandId} {...props} />;
}

function WalletAdjustmentForm({
  onClose,
  brandId,
  brandName,
  currentBalancePaise,
  onSuccess,
}: WalletAdjustmentModalProps) {
  const [type, setType] = React.useState<"credit" | "debit">("credit");
  const [amountRupees, setAmountRupees] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [idempotencyKey, setIdempotencyKey] = React.useState(() =>
    generateIdempotencyKey(),
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const parsedRupees = Number(amountRupees);
  const amountPaise = Number.isFinite(parsedRupees)
    ? Math.round(parsedRupees * 100)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(amountPaise) || amountPaise < 1) {
      setError("Enter a valid amount greater than ₹0.00.");
      return;
    }
    if (reason.trim().length < 10) {
      setError("Reason must be at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await post<WalletAdjustmentResponse>(
        `/brands/${brandId}/wallet/adjustments`,
        {
          type,
          amountPaise,
          reason: reason.trim(),
          idempotencyKey,
        },
        { idempotencyKey },
      );

      if (result.error || !result.data) {
        setError(result.error?.message || "Wallet adjustment failed");
        return;
      }

      onSuccess(result.data.balancePaise);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl border border-sage-200">
        <h3 className="text-lg font-bold text-sage-950">Adjust Wallet</h3>
        <p className="mt-1 text-sm text-sage-600">
          Brand: <span className="font-medium text-sage-900">{brandName}</span>{" "}
          (Current balance: {formatInrFromPaise(currentBalancePaise)})
        </p>

        {error && (
          <Alert variant="error" className="mt-4">
            {error}
          </Alert>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-sage-700 mb-1">
              Adjustment Type
            </label>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as "credit" | "debit");
                setIdempotencyKey(generateIdempotencyKey());
              }}
              className="w-full px-3 py-2 text-sm border border-sage-300 rounded-md bg-white text-sage-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
            >
              <option value="credit">Credit (Add funds)</option>
              <option value="debit">Debit (Deduct funds)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-sage-700 mb-1">
              Amount (INR ₹)
            </label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g. 500.00"
              value={amountRupees}
              onChange={(e) => {
                setAmountRupees(e.target.value);
                setIdempotencyKey(generateIdempotencyKey());
              }}
              required
            />
            {amountPaise > 0 && (
              <p className="mt-1 text-xs text-sage-500">
                Equivalent to {amountPaise.toLocaleString("en-IN")} paise
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-sage-700 mb-1">
              Reason (minimum 10 characters, recorded in audit log)
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setIdempotencyKey(generateIdempotencyKey());
              }}
              placeholder="e.g. Manual NEFT top-up UTR 1234567890"
              className="w-full px-3 py-2 text-sm border border-sage-300 rounded-md bg-white text-sage-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
              required
              minLength={10}
              maxLength={500}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={type === "debit" ? "destructive" : "default"}
              disabled={submitting}
            >
              {submitting
                ? "Applying..."
                : type === "credit"
                  ? "Credit Wallet"
                  : "Debit Wallet"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
