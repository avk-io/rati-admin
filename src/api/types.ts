export type AdminRole = "admin" | "finance";
export type AdminStatus = "active" | "disabled";
export type BrandStatus = "active" | "suspended";

export interface PublicAdmin {
  id: string;
  email: string;
  role: AdminRole;
  status: AdminStatus;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponse {
  admin: PublicAdmin;
  mustChangePassword: boolean;
  expiresAt: string;
}

export interface MeResponse {
  admin: PublicAdmin | null;
}

export interface CreateAdminResponse {
  admin: PublicAdmin;
  temporaryPassword: string;
}

export interface ResetPasswordResponse {
  admin: PublicAdmin;
  temporaryPassword: string;
}

export interface OverviewResponse {
  brands: {
    total: number;
    active: number;
    suspended: number;
  };
  orders: {
    total: number;
    today: number;
    last7Days: number;
    byStatus: Array<{ status: string; count: number }>;
  };
  wallets: {
    totalBalancePaise: number;
  };
  webhookDeliveries: {
    failedLast24Hours: number;
  };
  auditLogs: {
    last24Hours: number;
  };
  admins: {
    active: number;
  };
  generatedAt: string;
}

export interface AdminBrandListItem {
  id: string;
  name: string;
  city: string;
  state: string;
  pincode: string;
  status: BrandStatus;
  apiKeyPrefix: string | null;
  hasApiKey: boolean;
  hasWebhookSecret: boolean;
  webhookUrl: string | null;
  returnUrl: string | null;
  codFee: number;
  wallet: { id: string; balancePaise: number } | null;
  orderCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PickupAddress {
  id: string;
  brandId: string;
  label: string;
  house: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  createdAt: string;
}

export interface BrandCheckoutConfig {
  prepaidDiscountPct: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  couponsEnabled: boolean;
  addonsEnabled: boolean;
  allowedOrigins: string;
}

export interface CreatePickupAddressPayload {
  label: string;
  house: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface AdminBrandDetail extends AdminBrandListItem {
  tagline: string | null;
  pickupAddresses: PickupAddress[];
  checkoutConfig: BrandCheckoutConfig;
}

export interface CreateBrandPayload {
  name: string;
  city: string;
  state: string;
  pincode: string;
  tagline?: string;
  returnUrl?: string;
  webhookUrl?: string;
  codFee?: number;
  initialBalanceRupees?: number;
  pickup?: {
    label?: string;
    house?: string;
    landmark?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
}

export interface CreateBrandResponse {
  brand: AdminBrandListItem;
  wallet: { id: string; brandId: string; balancePaise: number };
  apiKey: string;
  webhookSecret: string;
  message: string;
}

export interface UpdateBrandPayload {
  name?: string;
  tagline?: string | null;
  returnUrl?: string | null;
  webhookUrl?: string | null;
  codFee?: number;
  status?: BrandStatus;
  checkoutConfig?: Partial<BrandCheckoutConfig>;
}

export interface RotateApiKeyResponse {
  apiKey: string;
  apiKeyPrefix: string;
  message: string;
}

export interface RotateWebhookSecretResponse {
  webhookSecret: string;
  message: string;
}

export interface WalletListItem {
  id: string;
  brandId: string;
  brandName: string | null;
  brandStatus: BrandStatus | null;
  balancePaise: number;
  createdAt: string;
  updatedAt: string;
}

export interface WalletListResponse {
  data: WalletListItem[];
  nextCursor: string | null;
  totalBalancePaise: number;
  lowBalanceCount?: number;
}

export interface ReconcileWalletsResponse {
  checked: number;
  mismatches: Array<{ id: string; cached: number; ledger: number }>;
}

export type LedgerEntryType =
  | "credit"
  | "debit"
  | "refund"
  | "adjustment_credit"
  | "adjustment_debit";

export interface LedgerEntryItem {
  id: string;
  type: LedgerEntryType;
  amountPaise: number;
  reason: string;
  reference: string | null;
  adminId: string | null;
  adminEmail: string | null;
  idempotencyKey: string;
  createdAt: string;
}

export interface LedgerResponse {
  data: LedgerEntryItem[];
  nextCursor: string | null;
  balancePaise: number;
}

export interface WalletAdjustmentPayload {
  type: "credit" | "debit";
  amountPaise: number;
  reason: string;
  idempotencyKey?: string;
}

export interface WalletAdjustmentResponse {
  entry: LedgerEntryItem;
  balancePaise: number;
  idempotent: boolean;
}

export interface OrderListItem {
  id: string;
  orderId: string;
  brandId: string;
  brandName: string | null;
  customerName: string;
  customerPhone: string;
  city: string;
  state: string;
  pincode: string;
  amountPaise: number;
  codAmountPaise: number | null;
  paymentMode: string;
  status: string;
  courier: string | null;
  awb: string | null;
  pickupDate?: string | null;
  expectedDelivery?: string | null;
  ndrReason?: string | null;
  ndrAttempts?: number;
  isOnHold?: boolean;
  incompleteAddress?: boolean;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemLine {
  name?: string;
  sku?: string;
  quantity?: number;
  price?: number;
  unitPricePaise?: number;
}

export interface ShipmentScan {
  status: string;
  location: string;
  time: string;
}

export interface OrderShipmentInfo {
  id: string;
  awb: string | null;
  courier: string;
  provider: string;
  service: string;
  serviceCode?: string | null;
  pickupDate: string;
  expectedDelivery: string;
  status: string;
  scans?: ShipmentScan[];
  quotedAmountPaise?: number | null;
  rtoAmountPaise?: number | null;
  isDemo?: boolean;
}

export interface OrderDetail {
  id: string;
  orderId: string;
  brand: { id: string; name: string; status: BrandStatus } | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  city: string;
  state: string;
  pincode: string;
  addressHouse: string | null;
  addressLandmark: string | null;
  addressType: string | null;
  items: OrderItemLine[] | unknown;
  amountPaise: number;
  codAmountPaise: number | null;
  paymentMode: string;
  status: string;
  courier: string | null;
  awb: string | null;
  pickupDate?: string | null;
  expectedDelivery?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  ndrReason?: string | null;
  ndrAttempts?: number;
  isOnHold?: boolean;
  incompleteAddress?: boolean;
  source: string;
  createdAt: string;
  updatedAt: string;
  shipment: OrderShipmentInfo | null;
  ndrCase?: {
    id: string;
    awb: string;
    reason: string;
    attempts: number;
    status: string;
  } | null;
  returnCase?: {
    id: string;
    awb: string;
    status: string;
    expectedReturnDate: string;
    rtoCharge: number;
  } | null;
}

export interface ShipmentListItem {
  id: string;
  awb: string | null;
  orderDbId: string;
  orderId: string;
  brandId: string | null;
  brandName: string | null;
  customerName: string;
  customerPhone: string;
  destination: string;
  courier: string;
  provider: string;
  service: string;
  status: string;
  pickupDate: string;
  expectedDelivery: string;
  quotedAmountPaise: number | null;
  rtoAmountPaise: number | null;
  isDemo: boolean;
  scansCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NdrCaseListItem {
  id: string;
  orderDbId: string;
  orderId: string;
  brandId: string | null;
  brandName: string | null;
  customerName: string;
  customerPhone: string;
  destination: string;
  awb: string;
  reason: string;
  attempts: number;
  status: "pending" | "resolved" | "returned";
  paymentMode: string;
  amountPaise: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnCaseListItem {
  id: string;
  orderDbId: string;
  orderId: string;
  brandId: string | null;
  brandName: string | null;
  customerName: string;
  customerPhone: string;
  destination: string;
  awb: string;
  status: "pending" | "in_transit" | "returned";
  expectedReturnDate: string;
  rtoChargePaise: number;
  paymentMode: string;
  amountPaise: number;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsResponse {
  windowDays: 7 | 14 | 30;
  summary: {
    totalOrders: number;
    totalGmvPaise: number;
    deliveredOrders: number;
    deliveredGmvPaise: number;
    avgOrderValuePaise: number;
    prepaidOrders: number;
    prepaidGmvPaise: number;
    codOrders: number;
    codGmvPaise: number;
    prepaidSharePct: number;
    ndrCount: number;
    ndrRatePct: number;
    rtoCount: number;
    rtoRatePct: number;
    windowOrders: number;
    windowGmvPaise: number;
  };
  funnel: {
    sessionsCreated: number;
    sessionsCompleted: number;
    sessionsActive: number;
    sessionsExpired: number;
    otpRequested: number;
    otpVerified: number;
    conversionRatePct: number;
    otpVerificationRatePct: number;
  };
  dailySeries: Array<{
    date: string;
    orders: number;
    gmvPaise: number;
    prepaidOrders: number;
    codOrders: number;
  }>;
  topBrands: Array<{
    id: string;
    name: string;
    status: BrandStatus;
    city: string;
    state: string;
    walletBalancePaise: number;
    ordersCount: number;
    gmvPaise: number;
    prepaidCount: number;
    codCount: number;
    rtoCount: number;
  }>;
  alerts: {
    lowWalletBrands: Array<{
      id: string;
      name: string;
      balancePaise: number;
    }>;
    pendingNdrCount: number;
    activeReturnCount: number;
    failedWebhooks24h: number;
    suspendedBrandsCount: number;
  };
  generatedAt: string;
}

export interface WebhookDeliveryItem {
  id: string;
  deliveryId: string;
  brandId: string;
  brandName: string | null;
  eventType: string;
  url: string;
  attemptNumber: number;
  httpStatus: number | null;
  deliveredAt: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  adminId: string | null;
  adminEmail: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: unknown;
  ip: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: string;
}

export interface CursorPage<T> {
  data: T[];
  nextCursor: string | null;
}
