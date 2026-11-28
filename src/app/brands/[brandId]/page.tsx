"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CreditCard,
  Download,
  KeyRound,
  Loader2,
  Package,
  RefreshCw,
  Settings,
} from "lucide-react";
import { adminApiUrl, buildQuery, get, patch, post } from "@/api/client";
import type {
  AdminBrandDetail,
  BrandStatus,
  CursorPage,
  LedgerEntryItem,
  LedgerResponse,
  OrderListItem,
  RotateApiKeyResponse,
  RotateWebhookSecretResponse,
  WebhookDeliveryItem,
} from "@/api/types";
import { SecretModal, type SecretItem } from "@/components/secret-modal";
import { Alert } from "@/components/ui/alert";
import { AlertDialog } from "@/components/ui/alert-dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WalletAdjustmentModal } from "@/components/wallet-adjustment-modal";
import { useAuth } from "@/context/auth-context";
import { formatDateTime, formatInrFromPaise } from "@/lib/utils";

type TabKey = "settings" | "keys" | "orders" | "webhooks" | "wallet";

function isTabKey(value: string | null): value is TabKey {
  return (
    value === "settings" ||
    value === "keys" ||
    value === "orders" ||
    value === "webhooks" ||
    value === "wallet"
  );
}

export default function BrandDetailPage() {
  const { brandId } = useParams<{ brandId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { admin } = useAuth();
  const isAdmin = admin?.role === "admin";

  const tabParam = searchParams.get("tab");
  const activeTab: TabKey = isTabKey(tabParam) ? tabParam : "settings";
  const [brand, setBrand] = React.useState<AdminBrandDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Settings form
  const [settingsName, setSettingsName] = React.useState("");
  const [settingsTagline, setSettingsTagline] = React.useState("");
  const [settingsReturnUrl, setSettingsReturnUrl] = React.useState("");
  const [settingsWebhookUrl, setSettingsWebhookUrl] = React.useState("");
  const [settingsCodFee, setSettingsCodFee] = React.useState("0");
  const [settingsStatus, setSettingsStatus] =
    React.useState<BrandStatus>("active");
  const [savingSettings, setSavingSettings] = React.useState(false);
  const [settingsMsg, setSettingsMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Keys confirmation & secret modal
  const [confirmAction, setConfirmAction] = React.useState<
    null | "rotateKey" | "revokeKey" | "rotateWebhook"
  >(null);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [secretsModal, setSecretsModal] = React.useState<{
    title: string;
    description: string;
    secrets: SecretItem[];
  } | null>(null);

  // Orders tab
  const [orders, setOrders] = React.useState<OrderListItem[]>([]);
  const [ordersCursor, setOrdersCursor] = React.useState<string | null>(null);
  const [ordersLoading, setOrdersLoading] = React.useState(false);

  // Webhooks tab
  const [deliveries, setDeliveries] = React.useState<WebhookDeliveryItem[]>([]);
  const [deliveriesCursor, setDeliveriesCursor] = React.useState<string | null>(
    null,
  );
  const [deliveriesLoading, setDeliveriesLoading] = React.useState(false);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);

  // Wallet & Ledger tab
  const [ledger, setLedger] = React.useState<LedgerEntryItem[]>([]);
  const [ledgerCursor, setLedgerCursor] = React.useState<string | null>(null);
  const [ledgerBalancePaise, setLedgerBalancePaise] = React.useState(0);
  const [ledgerType, setLedgerType] = React.useState("");
  const [ledgerLoading, setLedgerLoading] = React.useState(false);
  const [showAdjustModal, setShowAdjustModal] = React.useState(false);

  const syncFormFromBrand = React.useCallback((b: AdminBrandDetail) => {
    setSettingsName(b.name);
    setSettingsTagline(b.tagline || "");
    setSettingsReturnUrl(b.returnUrl || "");
    setSettingsWebhookUrl(b.webhookUrl || "");
    setSettingsCodFee(String(b.codFee ?? 0));
    setSettingsStatus(b.status);
    setLedgerBalancePaise(b.wallet?.balancePaise ?? 0);
  }, []);

  const applyBrandResponse = React.useCallback(
    (res: Awaited<ReturnType<typeof get<AdminBrandDetail>>>) => {
      if (res.error || !res.data) {
        setError(res.error?.message || "Failed to load brand");
      } else {
        setBrand(res.data);
        syncFormFromBrand(res.data);
      }
      setIsLoading(false);
    },
    [syncFormFromBrand],
  );

  const loadBrand = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const res = await get<AdminBrandDetail>(`/brands/${brandId}`);
    applyBrandResponse(res);
  }, [brandId, applyBrandResponse]);

  React.useEffect(() => {
    let cancelled = false;
    get<AdminBrandDetail>(`/brands/${brandId}`).then((res) => {
      if (!cancelled) {
        applyBrandResponse(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [brandId, applyBrandResponse]);

  const applyOrdersResponse = React.useCallback(
    (
      res: Awaited<ReturnType<typeof get<CursorPage<OrderListItem>>>>,
      cursor?: string,
    ) => {
      if (!res.error && res.data) {
        setOrders((prev) =>
          cursor ? [...prev, ...res.data!.data] : res.data!.data,
        );
        setOrdersCursor(res.data.nextCursor);
      }
      setOrdersLoading(false);
    },
    [],
  );

  const loadOrders = React.useCallback(
    async (cursor?: string) => {
      setOrdersLoading(true);
      const qs = buildQuery({ brandId, cursor, limit: 25 });
      const res = await get<CursorPage<OrderListItem>>(`/orders${qs}`);
      applyOrdersResponse(res, cursor);
    },
    [brandId, applyOrdersResponse],
  );

  const applyDeliveriesResponse = React.useCallback(
    (
      res: Awaited<ReturnType<typeof get<CursorPage<WebhookDeliveryItem>>>>,
      cursor?: string,
    ) => {
      if (!res.error && res.data) {
        setDeliveries((prev) =>
          cursor ? [...prev, ...res.data!.data] : res.data!.data,
        );
        setDeliveriesCursor(res.data.nextCursor);
      }
      setDeliveriesLoading(false);
    },
    [],
  );

  const loadDeliveries = React.useCallback(
    async (cursor?: string) => {
      setDeliveriesLoading(true);
      const qs = buildQuery({ brandId, cursor, limit: 25 });
      const res = await get<CursorPage<WebhookDeliveryItem>>(
        `/webhook-deliveries${qs}`,
      );
      applyDeliveriesResponse(res, cursor);
    },
    [brandId, applyDeliveriesResponse],
  );

  const applyLedgerResponse = React.useCallback(
    (res: Awaited<ReturnType<typeof get<LedgerResponse>>>, cursor?: string) => {
      if (!res.error && res.data) {
        setLedger((prev) =>
          cursor ? [...prev, ...res.data!.data] : res.data!.data,
        );
        setLedgerCursor(res.data.nextCursor);
        setLedgerBalancePaise(res.data.balancePaise);
      }
      setLedgerLoading(false);
    },
    [],
  );

  const loadLedger = React.useCallback(
    async (cursor?: string) => {
      setLedgerLoading(true);
      const qs = buildQuery({
        type: ledgerType || undefined,
        cursor,
        limit: 25,
      });
      const res = await get<LedgerResponse>(
        `/brands/${brandId}/wallet/ledger${qs}`,
      );
      applyLedgerResponse(res, cursor);
    },
    [brandId, ledgerType, applyLedgerResponse],
  );

  React.useEffect(() => {
    if (!brand) return;
    let cancelled = false;
    if (activeTab === "orders") {
      const qs = buildQuery({ brandId, limit: 25 });
      get<CursorPage<OrderListItem>>(`/orders${qs}`).then((res) => {
        if (!cancelled) applyOrdersResponse(res);
      });
    } else if (activeTab === "webhooks") {
      const qs = buildQuery({ brandId, limit: 25 });
      get<CursorPage<WebhookDeliveryItem>>(`/webhook-deliveries${qs}`).then(
        (res) => {
          if (!cancelled) applyDeliveriesResponse(res);
        },
      );
    } else if (activeTab === "wallet") {
      const qs = buildQuery({
        type: ledgerType || undefined,
        limit: 25,
      });
      get<LedgerResponse>(`/brands/${brandId}/wallet/ledger${qs}`).then(
        (res) => {
          if (!cancelled) applyLedgerResponse(res);
        },
      );
    }
    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    brand,
    brandId,
    ledgerType,
    applyOrdersResponse,
    applyDeliveriesResponse,
    applyLedgerResponse,
  ]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);

    const res = await patch<AdminBrandDetail>(`/brands/${brandId}`, {
      name: settingsName.trim(),
      tagline: settingsTagline.trim() || null,
      returnUrl: settingsReturnUrl.trim() || null,
      webhookUrl: settingsWebhookUrl.trim() || null,
      codFee: Number(settingsCodFee),
      status: settingsStatus,
    });

    setSavingSettings(false);

    if (res.error || !res.data) {
      setSettingsMsg({
        type: "error",
        text: res.error?.message || "Failed to update settings",
      });
      return;
    }

    setBrand(res.data);
    syncFormFromBrand(res.data);
    setSettingsMsg({ type: "success", text: "Brand settings updated." });
  };

  const handleKeyConfirm = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      if (confirmAction === "rotateKey") {
        const res = await post<RotateApiKeyResponse>(
          `/brands/${brandId}/api-key/rotate`,
          {},
        );
        if (res.error || !res.data) {
          setError(res.error?.message || "Failed to rotate API key");
          return;
        }
        setSecretsModal({
          title: "New Brand API Key",
          description: res.data.message,
          secrets: [{ label: "API Key", value: res.data.apiKey }],
        });
        await loadBrand();
      } else if (confirmAction === "revokeKey") {
        const res = await post<{ revoked: boolean }>(
          `/brands/${brandId}/api-key/revoke`,
          {},
        );
        if (res.error) {
          setError(res.error.message);
          return;
        }
        await loadBrand();
      } else if (confirmAction === "rotateWebhook") {
        const res = await post<RotateWebhookSecretResponse>(
          `/brands/${brandId}/webhook-secret/rotate`,
          {},
        );
        if (res.error || !res.data) {
          setError(res.error?.message || "Failed to rotate webhook secret");
          return;
        }
        setSecretsModal({
          title: "New Webhook Secret",
          description: res.data.message,
          secrets: [{ label: "Webhook Secret", value: res.data.webhookSecret }],
        });
        await loadBrand();
      }
    } finally {
      setActionBusy(false);
      setConfirmAction(null);
    }
  };

  const handleRetryDelivery = async (id: string) => {
    setRetryingId(id);
    const res = await post(`/webhook-deliveries/${id}/retry`, {});
    setRetryingId(null);
    if (res.error) {
      setError(res.error.message);
      return;
    }
    await loadDeliveries();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-sage-600 text-sm">
        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
        Loading brand details...
      </div>
    );
  }

  if (error && !brand) {
    return (
      <div className="space-y-4">
        <Link
          href="/brands"
          className="inline-flex items-center gap-1.5 text-sm text-sage-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to brands
        </Link>
        <Alert variant="error">{error}</Alert>
      </div>
    );
  }

  if (!brand) {
    return <div className="p-8 text-center text-sage-600">Brand not found</div>;
  }

  const exportUrl = adminApiUrl(
    `/brands/${brandId}/wallet/ledger/export${buildQuery({ type: ledgerType || undefined })}`,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/brands"
            className="inline-flex items-center gap-1 text-xs font-medium text-sage-600 hover:text-sage-900 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to brands
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-sage-950">{brand.name}</h1>
            <span
              className={
                brand.status === "active"
                  ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                  : "inline-flex rounded-full bg-clay-100 px-2.5 py-0.5 text-xs font-medium text-clay-700"
              }
            >
              {brand.status}
            </span>
          </div>
          <p className="text-xs text-sage-500 mt-1">
            {brand.city}, {brand.state} {brand.pincode} · {brand.orderCount}{" "}
            orders · Wallet {formatInrFromPaise(ledgerBalancePaise)}
          </p>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="bg-white rounded-lg border border-sage-200 p-6 shadow-xs">
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            const next = val as TabKey;
            if (next === "orders") setOrdersLoading(true);
            if (next === "webhooks") setDeliveriesLoading(true);
            if (next === "wallet") setLedgerLoading(true);
            router.replace(`/brands/${brandId}?tab=${next}`, { scroll: false });
          }}
        >
          <TabsList>
            <TabsTrigger value="settings">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
            <TabsTrigger value="keys">
              <KeyRound className="h-4 w-4" />
              Keys &amp; Secrets
            </TabsTrigger>
            <TabsTrigger value="orders">
              <Package className="h-4 w-4" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="webhooks">
              <Activity className="h-4 w-4" />
              Webhooks
            </TabsTrigger>
            <TabsTrigger value="wallet">
              <CreditCard className="h-4 w-4" />
              Wallet &amp; Ledger
            </TabsTrigger>
          </TabsList>

          {/* Settings */}
          <TabsContent value="settings">
            {settingsMsg && (
              <Alert
                variant={settingsMsg.type === "success" ? "success" : "error"}
                className="mb-4"
              >
                {settingsMsg.text}
              </Alert>
            )}

            <form
              onSubmit={(e) => void handleSaveSettings(e)}
              className="space-y-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Brand Name
                  </label>
                  <Input
                    value={settingsName}
                    onChange={(e) => setSettingsName(e.target.value)}
                    disabled={!isAdmin}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Status
                  </label>
                  <select
                    value={settingsStatus}
                    onChange={(e) =>
                      setSettingsStatus(e.target.value as BrandStatus)
                    }
                    disabled={!isAdmin}
                    className="w-full px-3 py-2 text-sm border border-sage-300 rounded-md bg-white text-sage-950 disabled:opacity-50"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Tagline
                  </label>
                  <Input
                    value={settingsTagline}
                    onChange={(e) => setSettingsTagline(e.target.value)}
                    disabled={!isAdmin}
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
                    value={settingsCodFee}
                    onChange={(e) => setSettingsCodFee(e.target.value)}
                    disabled={!isAdmin}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Return URL (https)
                  </label>
                  <Input
                    value={settingsReturnUrl}
                    onChange={(e) => setSettingsReturnUrl(e.target.value)}
                    disabled={!isAdmin}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sage-700 mb-1">
                    Webhook URL (https)
                  </label>
                  <Input
                    value={settingsWebhookUrl}
                    onChange={(e) => setSettingsWebhookUrl(e.target.value)}
                    disabled={!isAdmin}
                  />
                </div>
              </div>

              {isAdmin && (
                <Button type="submit" disabled={savingSettings}>
                  {savingSettings ? "Saving..." : "Save Settings"}
                </Button>
              )}
            </form>

            {brand.pickupAddresses.length > 0 && (
              <div className="mt-8 pt-6 border-t border-sage-200">
                <h3 className="text-sm font-semibold text-sage-900 mb-3">
                  Pickup Addresses
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {brand.pickupAddresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-md border border-sage-200 bg-sage-50/50 p-3 text-xs text-sage-700"
                    >
                      <div className="font-semibold text-sage-950">
                        {addr.label} {addr.isDefault ? "(Default)" : ""}
                      </div>
                      <div className="mt-1">
                        {addr.house}
                        {addr.landmark ? `, ${addr.landmark}` : ""}
                      </div>
                      <div>
                        {addr.city}, {addr.state} — {addr.pincode}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Keys & Secrets */}
          <TabsContent value="keys">
            <div className="space-y-6 max-w-2xl">
              <div className="rounded-md border border-sage-200 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-sage-950">
                    API Key
                  </div>
                  <div className="text-xs text-sage-600 mt-1 font-mono">
                    {brand.hasApiKey && brand.apiKeyPrefix
                      ? `Prefix: ${brand.apiKeyPrefix}...`
                      : "No active API key (revoked)"}
                  </div>
                </div>
                {isAdmin && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmAction("rotateKey")}
                    >
                      Rotate API Key
                    </Button>
                    {brand.hasApiKey && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setConfirmAction("revokeKey")}
                      >
                        Revoke API Key
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-md border border-sage-200 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-sage-950">
                    Webhook Signing Secret
                  </div>
                  <div className="text-xs text-sage-600 mt-1">
                    {brand.hasWebhookSecret
                      ? "Configured (secret value is never shown again after generation)"
                      : "Not configured"}
                  </div>
                </div>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmAction("rotateWebhook")}
                  >
                    Rotate Webhook Secret
                  </Button>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Orders */}
          <TabsContent value="orders">
            <div className="space-y-4">
              {ordersLoading && orders.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-sage-600 py-8">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading orders...
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>AWB</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="text-center text-sage-500 py-8"
                        >
                          No orders found for this brand.
                        </TableCell>
                      </TableRow>
                    ) : (
                      orders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-xs font-medium">
                            {order.orderId}
                          </TableCell>
                          <TableCell>
                            <div>{order.customerName}</div>
                            <div className="text-xs text-sage-500">
                              {order.customerPhone}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatInrFromPaise(order.amountPaise)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {order.paymentMode}
                          </TableCell>
                          <TableCell>
                            <span className="rounded-full bg-sage-100 px-2 py-0.5 text-xs font-medium text-sage-800">
                              {order.status}
                            </span>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-sage-600">
                            {order.awb || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-sage-500">
                            {formatDateTime(order.createdAt)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}

              {ordersCursor && (
                <div className="flex justify-center">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={ordersLoading}
                    onClick={() => void loadOrders(ordersCursor)}
                  >
                    Load More Orders
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Webhooks */}
          <TabsContent value="webhooks">
            <div className="space-y-4">
              {deliveriesLoading && deliveries.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-sage-600 py-8">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading webhook deliveries...
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead>URL</TableHead>
                      <TableHead>Attempt</TableHead>
                      <TableHead>HTTP</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      {isAdmin && (
                        <TableHead className="text-right">Action</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliveries.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={isAdmin ? 7 : 6}
                          className="text-center text-sage-500 py-8"
                        >
                          No webhook deliveries recorded.
                        </TableCell>
                      </TableRow>
                    ) : (
                      deliveries.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="font-mono text-xs font-medium">
                            {d.eventType}
                          </TableCell>
                          <TableCell className="text-xs max-w-xs truncate">
                            {d.url}
                          </TableCell>
                          <TableCell>#{d.attemptNumber}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {d.httpStatus ?? "—"}
                          </TableCell>
                          <TableCell>
                            {d.deliveredAt ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                                Delivered
                              </span>
                            ) : (
                              <span
                                className="rounded-full bg-clay-100 px-2 py-0.5 text-xs text-clay-700"
                                title={d.errorMessage || undefined}
                              >
                                Failed
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-sage-500">
                            {formatDateTime(d.createdAt)}
                          </TableCell>
                          {isAdmin && (
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={retryingId === d.id}
                                onClick={() => void handleRetryDelivery(d.id)}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                {retryingId === d.id ? "Retrying..." : "Retry"}
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}

              {deliveriesCursor && (
                <div className="flex justify-center">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={deliveriesLoading}
                    onClick={() => void loadDeliveries(deliveriesCursor)}
                  >
                    Load More Deliveries
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Wallet & Ledger */}
          <TabsContent value="wallet">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-sage-50 border border-sage-200 p-4">
                <div>
                  <div className="text-xs uppercase tracking-wider text-sage-500 font-medium">
                    Current Balance
                  </div>
                  <div className="text-2xl font-bold font-mono text-sage-950 mt-0.5">
                    {formatInrFromPaise(ledgerBalancePaise)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={ledgerType}
                    onChange={(e) => {
                      setLedgerLoading(true);
                      setLedgerType(e.target.value);
                    }}
                    className="px-3 py-1.5 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
                  >
                    <option value="">All entry types</option>
                    <option value="credit">Credit</option>
                    <option value="debit">Debit</option>
                    <option value="refund">Refund</option>
                    <option value="adjustment_credit">Adjustment Credit</option>
                    <option value="adjustment_debit">Adjustment Debit</option>
                  </select>
                  <a href={exportUrl}>
                    <Button size="sm" variant="outline">
                      <Download className="h-4 w-4" />
                      Export CSV
                    </Button>
                  </a>
                  <Button size="sm" onClick={() => setShowAdjustModal(true)}>
                    Adjust Wallet
                  </Button>
                </div>
              </div>

              {ledgerLoading && ledger.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-sage-600 py-8">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading ledger...
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ledger.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="text-center text-sage-500 py-8"
                        >
                          No ledger entries found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      ledger.map((entry) => {
                        const isCredit = [
                          "credit",
                          "refund",
                          "adjustment_credit",
                        ].includes(entry.type);
                        return (
                          <TableRow key={entry.id}>
                            <TableCell className="text-xs font-mono">
                              {entry.type}
                            </TableCell>
                            <TableCell
                              className={
                                isCredit
                                  ? "font-mono text-xs font-semibold text-emerald-700"
                                  : "font-mono text-xs font-semibold text-clay-700"
                              }
                            >
                              {isCredit ? "+" : "-"}
                              {formatInrFromPaise(entry.amountPaise)}
                            </TableCell>
                            <TableCell className="text-xs">
                              {entry.reason}
                            </TableCell>
                            <TableCell className="text-xs text-sage-500">
                              {entry.adminEmail || "System"}
                            </TableCell>
                            <TableCell className="text-xs text-sage-500">
                              {formatDateTime(entry.createdAt)}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              )}

              {ledgerCursor && (
                <div className="flex justify-center">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={ledgerLoading}
                    onClick={() => void loadLedger(ledgerCursor)}
                  >
                    Load More Ledger Entries
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <AlertDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={
          confirmAction === "rotateKey"
            ? "Rotate Brand API Key?"
            : confirmAction === "revokeKey"
              ? "Revoke Brand API Key?"
              : "Rotate Webhook Secret?"
        }
        description={
          confirmAction === "rotateKey"
            ? "The existing API key will stop working immediately. A new key will be shown once."
            : confirmAction === "revokeKey"
              ? "The brand will immediately lose API access until a new key is generated."
              : "Outbound webhook signatures will immediately switch to the new secret."
        }
        confirmText={
          confirmAction === "revokeKey" ? "Revoke Key" : "Rotate Now"
        }
        destructive={confirmAction === "revokeKey"}
        loading={actionBusy}
        onConfirm={handleKeyConfirm}
      />

      <WalletAdjustmentModal
        open={showAdjustModal}
        onClose={() => setShowAdjustModal(false)}
        brandId={brand.id}
        brandName={brand.name}
        currentBalancePaise={ledgerBalancePaise}
        onSuccess={(nextBalance) => {
          setLedgerBalancePaise(nextBalance);
          void loadLedger();
        }}
      />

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
