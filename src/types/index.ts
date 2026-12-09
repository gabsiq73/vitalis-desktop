export type AccountPayableCategory = 'PURCHASE' | 'FIXED_COST';

export interface AccountPayableRequestDTO {
  name?: string;
  supplier: string;
  category: AccountPayableCategory;
  amount: number;
  purchaseDate: string;
  dueDate: string;
}

export interface AccountPayablePaymentRequestDTO {
  paidDate: string;
  paymentDescription?: string;
}

export interface AccountPayableResponseDTO extends Omit<AccountPayableRequestDTO, 'name' | 'supplier'> {
  id: string;
  name: string;
  supplier: string | null;
  paidDate: string | null;
  paymentDescription: string | null;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export type ClientType = 'RETAIL' | 'RESELLER' | 'AVULSO';
export type ClientStatus = 'PAID' | 'OVERDUE';

export interface ClientFinancialFilters {
  positiveBalance?: boolean;
  status?: ClientStatus;
}
export type OrderStatus = 'PENDING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'CANCELLED';
export type ProductType = 'WATER' | 'GAS' | 'FULL_BOTTLE' | 'EXPIRED_BOTTLE';
export type BottleMode = 'REFILL' | 'FULL' | 'EXPIRED';
// EXPIRED_BOTTLE + REFILL usa waterProductId e preserva o total de vasilhames.
export type PaymentMethod = 'PIX' | 'DINHEIRO' | 'SALDO';
export type GasPaymentMethod = Extract<PaymentMethod, 'PIX' | 'DINHEIRO'>;

export interface ClientResponseDTO {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  notes?: string;
  balance: number;
  clientType: ClientType;
  clientStatus: ClientStatus;
  orderCount?: number;
}

export interface ProductResponseDTO {
  id: string;
  name: string;
  basePrice: number;
  resellerPrice?: number;
  lastCostPrice?: number;
  type: ProductType;
  isActive: boolean;
  defaultSupplierId?: string;
  defaultSupplierName?: string;
}

export interface OrderItemResponseDTO {
  waterProductId?: string;
  waterProductName?: string;
  bottleMode?: BottleMode;
  promotionWaterValue?: number;
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subTotal: number;
  bottleExpiration?: string;
  supplierId?: string;
  supplierName?: string;
  gasCostPrice?: number;
  receivedByUs?: boolean | null;
  gasPaymentMethod?: PaymentMethod | null;
}

export interface OrderResponseDTO {
  waterCredit?: boolean;
  deferredWaterPromotion?: boolean;
  manualDebt?: boolean;
  id: string;
  deliveryDate?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  clientId: string;
  clientName: string;
  items: OrderItemResponseDTO[];
  totalValue: number;
  createDate: string;
  isDelivery?: boolean;
  loanedBottlesCount?: number;
  notes?: string;
}

export interface ManualDebtRequestDTO {
  clientId: string;
  amount: number;
  debtDate: string;
  notes?: string;
}

export interface ConfirmDeliveryRequestDTO {
  loanedBottleQuantity?: number;
  gasPayments: {
    orderItemId: string;
    receivedByUs: boolean;
    gasPaymentMethod: PaymentMethod | null;
  }[];
}

export type StockStatus = 'NORMAL' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface StockResponseDTO {
  productId: string;
  productName: string;
  /** Quantidade disponível após as reservas de pedidos em aberto. */
  quantityInStock: number;
  minimumStock: number;
  status: StockStatus;
}

export interface LoanedBottleResponseDTO {
  id: string;
  clientId: string;
  clientName: string;
  productId: string | null;
  productName: string | null;
  quantity: number;
  loanDate?: string;
  returnDate?: string;
  status: string;
  orderId?: string;
}

export interface PaymentResponseDTO {
  id: string;
  orderId: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface ClientRequestBody {
  name: string;
  phone: string;
  address: string;
  notes: string;
  clientType: ClientType;
  clientStatus: ClientStatus;
}

export interface GasSupplierResponseDTO {
  id: string;
  name: string;
  notes?: string;
}

export type SettlementType = 'YOU_OWE' | 'SUPPLIER_OWE';

export interface GasSettlementUpdateDTO {
  amount: number;
  settled: boolean;
  settledDate: string | null;
  paymentMethod: GasPaymentMethod | null;
  salePrice?: number;
  costPrice?: number;
}

export interface GasSettlementResponseDTO {
  paymentMethod: GasPaymentMethod | null;
  id: string;
  supplierName: string;
  amount: number;
  settled: boolean;
  settledDate?: string;
  settlementType: SettlementType;
  orderItemId?: string;
  createDate: string;
  clientName?: string;
  productName?: string;
  quantity?: number;
  salePrice?: number;
  costPrice?: number;
}

export interface GasSupplierRequestDTO {
  name: string;
  notes?: string;
}

export interface LoanedBottleRequestDTO {
  productId?: string;
  clientId: string;
  quantity: number;
  loanDate: string | null;
  orderId?: string;
}

export interface DepotBottleDebtRequestDTO {
  clientId: string;
  quantity: number;
  debtDate: string;
  notes?: string | null;
}

export interface DepotBottleDebtResponseDTO {
  id: string;
  clientId: string;
  clientName: string;
  quantity: number;
  debtDate: string;
  notes: string | null;
  status: 'PENDING' | 'COMPLETED';
  completionDate: string | null;
}

export type UserRole = 'ADMIN' | 'SELLER';

export interface UserResponseDTO {
  id: string;
  firstName: string;
  lastName?: string;
  username: string;
  email: string;
  userRole: UserRole;
}

export interface UserRequestDTO {
  firstName: string;
  lastName?: string;
  username: string;
  email: string;
  password: string;
  userRole: UserRole;
}

export interface UserUpdateDTO {
  firstName?: string;
  lastName?: string;
  username?: string;
  email?: string;
  password?: string;
  userRole?: UserRole;
}

export interface ProductRequestDTO {
  name: string;
  basePrice: number;
  resellerPrice?: number;
  lastCostPrice?: number;
  type: ProductType;
  defaultSupplierId?: string;
}

export interface ProductUpdateDTO {
  name?: string;
  basePrice?: number;
  resellerPrice?: number;
  type?: ProductType;
  lastCostPrice?: number;
  defaultSupplierId?: string;
}

export interface OrderBalanceDTO {
  orderId: string;
  totalValue: number;
  totalPaid: number;
  remainingBalance: number;
}

export interface SystemConfigDTO {
  pickupDiscountCents: number;
}

export interface PaymentRequestDTO {
  paymentDate: string;
  amount: number;
  orderId: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface ClientBalanceUpdateDTO {
  balance: number;
  expectedBalance: number;
}

export interface ClientCreditRequestDTO {
  amount: number;
  paymentMethod: GasPaymentMethod;
}

export interface WaterCreditResponseDTO {
  orderId: string;
  productId: string;
  productName: string;
  quantity: number;
  createDate: string;
  available: boolean;
}

export interface ClientPriceResponseDTO {
  id: string;
  productId: string;
  productName: string;
  customPrice: number;
}

export interface ClientPriceRequestDTO {
  productId: string;
  customPrice: number;
}

export interface DailyCashPaymentDTO {
  id: string;
  orderId: string | null;
  orderRef: string;
  clientName: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  entryType: 'PAYMENT' | 'CLIENT_CREDIT';
}

export interface DailyReportDTO {
  totalPix: number;
  totalCash: number;
  totalBalanceUsed: number;
  totalDebt: number;
  totalCreditGenerated: number;
  totalWaterSold: number;
  totalGasSold: number;
}

export interface BottleReportDTO {
  fullBottlesSold: number;
  brokenBottles: number;
  brokenValidBottles: number;
  brokenExpiredBottles: number;
}

export type CashMovementType = 'ENTRY' | 'ADJUSTMENT' | 'WITHDRAWAL';
export type CashMovementDirection = 'IN' | 'OUT';
export type WithdrawalKind = 'RETIRADA' | 'COMPRA' | 'DESPESA';
export type { MonthlyClosingDTO, ClosingValues, ClosingMetric } from './closing';

export type CashMovementRequestDTO = {
  withdrawalKind?: WithdrawalKind;
  paymentMethod?: GasPaymentMethod;
  amount: number;
  occurredAt: string;
  note: string | null;
} & (
  | { type: 'ENTRY' | 'WITHDRAWAL'; direction?: never }
  | { type: 'ADJUSTMENT'; direction: CashMovementDirection }
);

export interface CashMovementResponseDTO {
  withdrawalKind: WithdrawalKind;
  paymentMethod: GasPaymentMethod;
  id: string;
  type: CashMovementType;
  amount: number;
  direction: CashMovementDirection | null;
  occurredAt: string;
  note: string | null;
  createdAt: string;
}

export interface GasSettlementMovementDTO {
  paymentMethod: GasPaymentMethod | null;
  id: string;
  supplierName: string;
  type: SettlementType;
  direction: CashMovementDirection;
  amount: number;
  settledDate: string;
}

export interface FinancialReportDTO {
  depotDeliveredSales: number;
  cashBalance: number;
  pixBalance: number;
  unclassifiedGasNet: number;
  unclassifiedGasCount: number;
  totalInvoiced: number;
  totalReceived: number;
  gasGrossProfit: number;
  getBalance: number;
  totalEntries: number;
  totalAdjustments: number;
  totalWithdrawals: number;
  finalBalance: number;
  cashMovements: CashMovementResponseDTO[];
  gasSettlementsIn: number;
  gasSettlementsOut: number;
  gasSettlementMovements: GasSettlementMovementDTO[];
}

export interface OrderItemRequestBody {
  waterProductId?: string;
  itemId?: string;
  bottleMode?: BottleMode;
  productId: string;
  quantity: number;
  unitPrice?: number;
  gasCostPrice?: number;
  receivedByUs?: boolean;
  gasPaymentMethod?: GasPaymentMethod;
  bottleExpiration?: string;
  supplierId?: string;
}

export interface InitialPaymentRequestBody {
  amount: number;
  paymentMethod: PaymentMethod;
}

export interface OrderRequestBody {
  promotion?: { waterProductId: string; bundleUnitPrice: number; waterUnitValue: number; waterAsCredit?: boolean };
  clientId: string;
  items: OrderItemRequestBody[];
  initialPayments?: InitialPaymentRequestBody[];
  isDelivery: boolean;
  deliveryDate?: string;
  notes?: string;
}

export interface BottleInventoryResponseDTO {
  configured: boolean;
  validQuantity: number;
  expiredQuantity: number;
  filledQuantity: number;
  emptyValidQuantity: number;
  totalQuantity: number;
  brokenValidQuantity: number;
  brokenExpiredQuantity: number;
}

export type BottleValidity = 'VALID' | 'EXPIRED';
export interface BottlePurchaseRequestDTO {
  quantity: number;
  occurredAt?: string;
  notes?: string;
  waterProductId?: string;
}
export interface BottlePurchaseResponseDTO {
  id: string;
  quantity: number;
  occurredAt: string;
  notes: string | null;
  waterProductId: string | null;
  waterProductName: string | null;
  createdBy: string | null;
}
export interface BottleBreakageRequestDTO {
  validity: BottleValidity;
  quantity: number;
  occurredAt?: string;
  notes?: string;
  waterProductId?: string;
}
export interface BottleBreakageResponseDTO {
  id: string;
  validity: BottleValidity;
  quantity: number;
  occurredAt: string;
  notes: string | null;
  waterProductId: string | null;
  waterProductName: string | null;
  createdBy: string | null;
}
