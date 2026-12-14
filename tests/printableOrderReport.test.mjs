import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadPrintableOrderReport, reportDates } from '../src/utils/printableOrderReport.ts';

test('weekly and monthly reports respect calendar boundaries', () => {
  assert.deepEqual(reportDates('2026-01-01', 'weekly'), [
    '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04',
  ]);
  const february = reportDates('2028-02-20', 'monthly');
  assert.equal(february.length, 29);
  assert.equal(february[0], '2028-02-01');
  assert.equal(february.at(-1), '2028-02-29');
  assert.deepEqual(reportDates('2026-12-11', 'daily'), ['2026-12-11']);
});

test('consolidates paginated sales, open balances, receipts and movements', async () => {
  const item = { productId: 'water', productName: 'Água', quantity: 2 };
  const order = { id: 'first', status: 'DELIVERED', paymentStatus: 'PARTIAL', items: [item] };
  const pix = { id: 'pix', paymentMethod: 'PIX', amount: 15, paymentDate: '2026-12-11T10:00:00', clientName: 'Cliente' };
  const endpoints = {
    '/products': () => ({ content: [{ id: 'water', type: 'WATER' }], totalPages: 1 }),
    '/orders': ({ page, status }) => {
      assert.equal(status, 'DELIVERED');
      return {
        content: page === 0 ? [order] : [{ ...order, id: 'second', paymentStatus: 'PAID', items: [{ ...item, quantity: 3 }] }],
        totalPages: 2,
      };
    },
    '/payments/orders/first/balance': () => ({ remainingBalance: 7.5 }),
    '/payments/daily': () => [pix, { id: 'credit', paymentMethod: 'SALDO', amount: 8 }],
    '/reports/performance/daily': () => ({
      totalInvoiced: 60, totalReceived: 15, totalEntries: 2, gasSettlementsIn: 4, finalBalance: 16,
      cashBalance: 1, pixBalance: 15, unclassifiedGasNet: 0, unclassifiedGasCount: 0,
      cashMovements: [
        { id: 'adjustment', type: 'ADJUSTMENT', direction: 'IN', amount: 1, occurredAt: '2026-12-11' },
        { id: 'withdrawal', type: 'WITHDRAWAL', amount: 4, occurredAt: '2026-12-11' },
      ],
      gasSettlementMovements: [{ id: 'gas', direction: 'OUT', amount: 2, settledDate: '2026-12-11' }],
    }),
  };
  const http = { get: async (url, { params }) => ({ data: endpoints[url](params) }) };
  const report = await loadPrintableOrderReport(http, ['2026-12-11'], new AbortController().signal);
  assert.equal(report.deliveredCount, 2);
  assert.equal(report.waterSold, 5);
  assert.deepEqual(report.water, [{ id: 'water', name: 'Água', quantity: 5 }]);
  assert.deepEqual([report.inflow, report.outflow, report.net, report.outstandingDebt], [22, 6, 16, 7.5]);
  assert.deepEqual(report.pixPayments, [pix]);
  assert.equal(report.receipts.SALDO.amount, 8);
});
