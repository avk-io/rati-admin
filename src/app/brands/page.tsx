"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, Loader2, Plus, Search } from "lucide-react";
import { buildQuery, get, patch, post } from "@/api/client";
import type {
  AdminBrandListItem,
  BrandStatus,
  CreateBrandPayload,
  CreateBrandResponse,
  CursorPage,
} from "@/api/types";
import { SecretModal, type SecretItem } from "@/components/secret-modal";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/auth-context";
import { formatDateTime, formatInrFromPaise } from "@/lib/utils";

interface CreateFormState {
  name: string;
  city: string;
  state: string;
  pincode: string;
  tagline: string;
  returnUrl: string;
  webhookUrl: string;
  codFee: string;
  initialBalanceRupees: string;
  pickupLabel: string;
  pickupHouse: string;
}

const EMPTY_FORM: CreateFormState = {
  name: "",
  city: "",
  state: "",
  pincode: "",
  tagline: "",
  returnUrl: "",
  webhookUrl: "",
  codFee: "0",
  initialBalanceRupees: "0",
  pickupLabel: "",
  pickupHouse: "",
};

export default function BrandsPage() {
  const { admin } = useAuth();
  const isAdmin = admin?.role === "admin";

  const [brands, setBrands] = React.useState<AdminBrandListItem[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"" | BrandStatus>("");
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [form, setForm] = React.useState<CreateFormState>(EMPTY_FORM);
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  const [secretsModal, setSecretsModal] = React.useState<{
    title: string;
    description: string;
    secrets: SecretItem[];
  } | null>(null);

  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  const applyBrandsResponse = React.useCallback(
    (
      res: Awaited<ReturnType<typeof get<CursorPage<AdminBrandListItem>>>>,
      cursor?: string,
    ) => {
      if (res.error || !res.data) {
        setError(res.error?.message || "Failed to load brands");
      } else {
        setBrands((prev) =>
          cursor ? [...prev, ...res.data!.data] : res.data!.data,
        );
        setNextCursor(res.data.nextCursor);
      }
      setIsLoading(false);
      setLoadingMore(false);
    },
    [],
  );

  const loadBrands = React.useCallback(
    async (cursor?: string) => {
      if (cursor) {
        setLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const qs = buildQuery({
        q: searchQuery || undefined,
        status: statusFilter || undefined,
        cursor,
        limit: 25,
      });

      const res = await get<CursorPage<AdminBrandListItem>>(`/brands${qs}`);
      applyBrandsResponse(res, cursor);
    },
    [searchQuery, statusFilter, applyBrandsResponse],
  );

  React.useEffect(() => {
    let cancelled = false;
    const qs = buildQuery({
      q: searchQuery || undefined,
      status: statusFilter || undefined,
      limit: 25,
    });
    get<CursorPage<AdminBrandListItem>>(`/brands${qs}`).then((res) => {
      if (!cancelled) {
        applyBrandsResponse(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [searchQuery, statusFilter, applyBrandsResponse]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setCreateError("Pincode must be exactly 6 digits.");
      return;
    }

    const payload: CreateBrandPayload = {
      name: form.name.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    };
    if (form.tagline.trim()) payload.tagline = form.tagline.trim();
    if (form.returnUrl.trim()) payload.returnUrl = form.returnUrl.trim();
    if (form.webhookUrl.trim()) payload.webhookUrl = form.webhookUrl.trim();
    if (form.codFee.trim()) payload.codFee = Number(form.codFee);
    if (form.initialBalanceRupees.trim()) {
      payload.initialBalanceRupees = Number(form.initialBalanceRupees);
    }
    if (form.pickupLabel.trim() || form.pickupHouse.trim()) {
      payload.pickup = {
        label: form.pickupLabel.trim() || undefined,
        house: form.pickupHouse.trim() || undefined,
      };
    }

    setCreating(true);
    try {
      const res = await post<CreateBrandResponse>("/brands", payload);
      if (res.error || !res.data) {
        setCreateError(res.error?.message || "Failed to create brand");
        return;
      }

      setShowCreateModal(false);
      setForm(EMPTY_FORM);
      setSecretsModal({
        title: `Credentials for ${res.data.brand.name}`,
        description: res.data.message,
        secrets: [
          { label: "API Key", value: res.data.apiKey },
          { label: "Webhook Secret", value: res.data.webhookSecret },
        ],
      });
      await loadBrands();
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (brand: AdminBrandListItem) => {
    const nextStatus: BrandStatus =
      brand.status === "active" ? "suspended" : "active";
    setTogglingId(brand.id);
    setError(null);
    try {
      const res = await patch<AdminBrandListItem>(`/brands/${brand.id}`, {
        status: nextStatus,
      });
      if (res.error) {
        setError(res.error.message);
        return;
      }
      setBrands((prev) =>
        prev.map((item) =>
          item.id === brand.id ? { ...item, status: nextStatus } : item,
        ),
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-sage-950">Brands</h1>
          <p className="text-sm text-sage-500">
            Manage onboarded brand tenants, API keys, and account status
          </p>
        </div>

        {isAdmin && (
          <Button
            onClick={() => {
              setCreateError(null);
              setShowCreateModal(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create Brand
          </Button>
        )}
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const nextSearch = searchInput.trim();
          if (nextSearch === searchQuery) {
            void loadBrands();
          } else {
            setIsLoading(true);
            setError(null);
            setSearchQuery(nextSearch);
          }
        }}
        className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-lg border border-sage-200"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Input
            placeholder="Search brand name..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setIsLoading(true);
            setError(null);
            setStatusFilter(e.target.value as "" | BrandStatus);
          }}
          className="px-3 py-2 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <Button type="submit" variant="outline">
          <Search className="h-4 w-4" />
          Search
        </Button>
      </form>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          Loading brands...
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead>API Key</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Wallet</TableHead>
                <TableHead>Orders</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brands.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-sage-500 py-8"
                  >
                    No brands match your filters.
                  </TableCell>
                </TableRow>
              ) : (
                brands.map((brand) => (
                  <TableRow key={brand.id}>
                    <TableCell>
                      <Link
                        href={`/brands/${brand.id}`}
                        className="font-medium text-sage-950 hover:underline flex items-center gap-2"
                      >
                        <Building2 className="h-4 w-4 text-sage-500 shrink-0" />
                        <span>{brand.name}</span>
                      </Link>
                      <div className="text-xs text-sage-500">
                        {brand.city}, {brand.state} {brand.pincode}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-sage-600">
                      {brand.hasApiKey && brand.apiKeyPrefix
                        ? `${brand.apiKeyPrefix}...`
                        : "Revoked / None"}
                    </TableCell>
                    <TableCell>
                      <span
                        className={
                          brand.status === "active"
                            ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                            : "inline-flex rounded-full bg-clay-100 px-2.5 py-0.5 text-xs font-medium text-clay-700"
                        }
                      >
                        {brand.status}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {brand.wallet
                        ? formatInrFromPaise(brand.wallet.balancePaise)
                        : "—"}
                    </TableCell>
                    <TableCell>{brand.orderCount}</TableCell>
                    <TableCell className="text-xs text-sage-500">
                      {formatDateTime(brand.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link href={`/brands/${brand.id}`}>
                          <Button size="sm" variant="outline">
                            Details
                          </Button>
                        </Link>
                        {isAdmin && (
                          <Button
                            size="sm"
                            variant={
                              brand.status === "active"
                                ? "destructive"
                                : "secondary"
                            }
                            disabled={togglingId === brand.id}
                            onClick={() => void handleToggleStatus(brand)}
                          >
                            {togglingId === brand.id
                              ? "..."
                              : brand.status === "active"
                                ? "Suspend"
                                : "Activate"}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {nextCursor && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadBrands(nextCursor)}
              >
                {loadingMore ? "Loading..." : "Load More"}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Create Brand Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-lg p-6 w-full max-w-xl shadow-xl border border-sage-200 my-8">
            <h3 className="text-lg font-bold text-sage-950">Create Brand</h3>
            <p className="text-xs text-sage-500 mt-1">
              Creates a brand, wallet, default pickup address, API key, and
              webhook secret.
            </p>

            {createError && (
              <Alert variant="error" className="mt-4">
                {createError}
              </Alert>
            )}

            <form
              onSubmit={(e) => void handleCreateSubmit(e)}
              className="mt-4 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Brand Name *
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Tagline
                  </label>
                  <Input
                    value={form.tagline}
                    onChange={(e) =>
                      setForm({ ...form, tagline: e.target.value })
                    }
                    maxLength={200}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    City *
                  </label>
                  <Input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    required
                    maxLength={80}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    State *
                  </label>
                  <Input
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value })
                    }
                    required
                    maxLength={80}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Pincode (6 digits) *
                  </label>
                  <Input
                    value={form.pincode}
                    onChange={(e) =>
                      setForm({ ...form, pincode: e.target.value })
                    }
                    pattern="\d{6}"
                    maxLength={6}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    COD Fee (INR)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    max="10000"
                    step="0.01"
                    value={form.codFee}
                    onChange={(e) =>
                      setForm({ ...form, codFee: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Opening Wallet Balance (INR)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    max="10000000"
                    step="0.01"
                    value={form.initialBalanceRupees}
                    onChange={(e) =>
                      setForm({ ...form, initialBalanceRupees: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Pickup Warehouse Label
                  </label>
                  <Input
                    placeholder="Main Warehouse"
                    value={form.pickupLabel}
                    onChange={(e) =>
                      setForm({ ...form, pickupLabel: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-sage-700 mb-1">
                  Pickup Street / House
                </label>
                <Input
                  placeholder="Plot 14, Industrial Estate"
                  value={form.pickupHouse}
                  onChange={(e) =>
                    setForm({ ...form, pickupHouse: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Return URL (https://...)
                  </label>
                  <Input
                    type="url"
                    placeholder="https://brand.com/checkout/return"
                    value={form.returnUrl}
                    onChange={(e) =>
                      setForm({ ...form, returnUrl: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Webhook URL (https://...)
                  </label>
                  <Input
                    type="url"
                    placeholder="https://brand.com/webhooks/rati"
                    value={form.webhookUrl}
                    onChange={(e) =>
                      setForm({ ...form, webhookUrl: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={creating}
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create Brand"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {secretsModal && (
        <SecretModal
          open={true}
          onClose={() => setSecretsModal(null)}
          title={secretsModal.title}
          description={secretsModal.description}
          secrets={secretsModal.secrets}
        />
      )}
    </div>
  );
}
