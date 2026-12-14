import type { DailyCashPaymentDTO, FinancialReportDTO, OrderBalanceDTO, OrderResponseDTO, ProductResponseDTO, SpringPage } from '../types';
import type { AxiosInstance } from 'axios';
import { cashMovementDirection } from './cashMovement.ts';
import { dailyCashTotals } from './dailyCashTotals.ts';
import { toLocalDateParam } from './format.ts';

export const REPORT_PERIODS = {
  daily: 'Diário',
  weekly: 'Semanal',
  monthly: 'Mensal',
};

export type ReportPeriod = keyof typeof REPORT_PERIODS;

export function reportDates(reference: string, period: ReportPeriod) {
  const start = new Date(`${reference}T12:00:00`);
  const end = new Date(start);
  if (period === 'weekly') {
    const daysSinceMonday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - daysSinceMonday);
    end.setDate(end.getDate() + 6 - daysSinceMonday);
  } else if (period === 'monthly') {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  }
  const dates = [];
  for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
    dates.push(toLocalDateParam(day));
  }
  return dates;
}

async function readPages<T>(http: AxiosInstance, url: string, params: object, signal: AbortSignal) {
  const rows: T[] = [];
  for (let page = 0; ; page++) {
    const { data } = await http.get<SpringPage<T>>(url, { params: { ...params, size: 200, page }, signal });
    rows.push(...data.content);
    if (page + 1 >= data.totalPages) return rows;
  }
}

async function readDailyCash(http: AxiosInstance, dates: string[], signal: AbortSignal) {
  const payments: DailyCashPaymentDTO[] = [];
  const financial: FinancialReportDTO[] = [];
  // Bound concurrent requests to the local API even for a full month.
  for (let offset = 0; offset < dates.length; offset += 3) {
    const batch = await Promise.all(dates.slice(offset, offset + 3).map(async date => {
      const [receipts, performance] = await Promise.all([
        http.get<DailyCashPaymentDTO[]>('/payments/daily', { params: { date, includeBalance: true }, signal }),
        http.get<FinancialReportDTO>('/reports/performance/daily', { params: { date }, signal }),
      ]);
      return { payments: receipts.data, financial: performance.data };
    }));
    for (const day of batch) {
      payments.push(...day.payments);
      financial.push(day.financial);
    }
  }
  return { payments, financial };
}

export async function loadPrintableOrderReport(http: AxiosInstance, dates: string[], signal: AbortSignal) {
  const start = dates[0];
  const end = dates[dates.length - 1];
  const [sales, products, daily] = await Promise.all([
    readPages<OrderResponseDTO>(http, '/orders', { start, end, status: 'DELIVERED', sort: 'id,asc' }, signal)
      .then(async orders => {
        const delivered = orders.filter(order => order.status === 'DELIVERED' && !order.manualDebt);
        const openOrders = delivered.filter(order => order.paymentStatus === 'PENDING' || order.paymentStatus === 'PARTIAL');
        let debtCents = 0;
        for (let offset = 0; offset < openOrders.length; offset += 6) {
          const balances = await Promise.all(openOrders.slice(offset, offset + 6).map(order =>
            http.get<OrderBalanceDTO>(`/payments/orders/${order.id}/balance`, { signal })));
          for (const { data } of balances) debtCents += Math.max(0, Math.round(data.remainingBalance * 100));
        }
        return { orders: delivered, outstandingDebt: debtCents / 100 };
      }),
    readPages<ProductResponseDTO>(http, '/products', { sort: 'id,asc' }, signal),
    readDailyCash(http, dates, signal),
  ]);
  return buildPrintableOrderReport(sales.orders, products, sales.outstandingDebt, daily.payments, daily.financial);
}

function buildPrintableOrderReport(
  orders: OrderResponseDTO[], products: ProductResponseDTO[], outstandingDebt: number,
  payments: DailyCashPaymentDTO[], financial: FinancialReportDTO[],
) {
  const productTypes = new Map(products.map(product => [product.id, product.type]));
  const water = new Map<string, { id: string; name: string; quantity: number }>();
  let gasSold = 0;
  for (const order of orders) {
    for (const item of order.items) {
      const type = productTypes.get(item.productId);
      if (type === 'GAS') gasSold += item.quantity;
      if (item.bottleMode === 'EXPIRED' || order.waterCredit) continue;
      if (!item.waterProductId && type !== 'WATER' && type !== 'FULL_BOTTLE') continue;
      const id = item.waterProductId ?? item.productId;
      const row = water.get(id) ?? { id, name: item.waterProductName ?? item.productName, quantity: 0 };
      row.quantity += item.quantity;
      water.set(id, row);
    }
  }

  const sumMoney = <T,>(rows: T[], amount: (row: T) => number) =>
    rows.reduce((total, row) => total + Math.round(amount(row) * 100), 0) / 100;
  const manual = financial.flatMap(day => day.cashMovements);
  const gas = financial.flatMap(day => day.gasSettlementMovements);
  const outgoing = [
    ...manual.filter(movement => cashMovementDirection(movement) === 'OUT').map(movement => ({
      id: `manual-${movement.id}`, date: movement.occurredAt, amount: movement.amount,
      method: movement.paymentMethod ?? 'DINHEIRO',
      description: movement.note || (movement.type === 'ADJUSTMENT' ? 'Ajuste de caixa' : 'Retirada'),
    })),
    ...gas.filter(movement => movement.direction === 'OUT').map(movement => ({
      id: `gas-${movement.id}`, date: movement.settledDate, amount: movement.amount,
      method: movement.paymentMethod,
      description: `Repasse de gás · ${movement.supplierName}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return {
    outstandingDebt,
    deliveredCount: orders.length,
    waterSold: [...water.values()].reduce((total, row) => total + row.quantity, 0),
    water: [...water.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    gasSold,
    sales: sumMoney(financial, day => day.totalInvoiced),
    receipts: dailyCashTotals(payments),
    inflow: sumMoney(financial, day => day.totalReceived + day.totalEntries + day.gasSettlementsIn)
      + sumMoney(manual.filter(movement => movement.type === 'ADJUSTMENT' && movement.direction === 'IN'), movement => movement.amount),
    outflow: sumMoney(outgoing, movement => movement.amount),
    net: sumMoney(financial, day => day.finalBalance),
    cash: sumMoney(financial, day => day.cashBalance),
    pix: sumMoney(financial, day => day.pixBalance),
    unclassifiedGasCount: financial.reduce((total, day) => total + day.unclassifiedGasCount, 0),
    unclassifiedGasNet: sumMoney(financial, day => day.unclassifiedGasNet),
    pixPayments: payments.filter(payment => payment.paymentMethod === 'PIX')
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    outgoing,
  };
}
