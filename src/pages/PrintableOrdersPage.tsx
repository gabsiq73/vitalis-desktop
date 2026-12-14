import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TopBar } from '../components/TopBar';
import { useAuth } from '../hooks/useAuth';
import { formatBRL, formatDateTime, toLocalDateParam } from '../utils/format';
import { parseApiError } from '../utils/parseApiError';
import { loadPrintableOrderReport, REPORT_PERIODS, reportDates, type ReportPeriod } from '../utils/printableOrderReport';

type Report = Awaited<ReturnType<typeof loadPrintableOrderReport>>;
const buttonClass = 'rounded-lg px-4 py-2 text-sm font-semibold bg-primary text-white disabled:opacity-50';
const inputClass = 'block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm';

function ReportTable({ title, headers, rows, empty }: {
  title: string; headers: string[]; rows: { id: string; cells: ReactNode[] }[]; empty: string;
}) {
  return (
    <section className="space-y-2">
      <h2 className="font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="text-sm text-slate-600">{empty}</p> : (
        <table className="w-full border-collapse text-left text-sm">
          <thead><tr>{headers.map(header => <th key={header} scope="col" className="border-b border-slate-300 p-2">{header}</th>)}</tr></thead>
          <tbody>
            {rows.map(row => <tr key={row.id}>
              {row.cells.map((cell, index) => <td key={headers[index]} className="border-b border-slate-200 p-2">{cell}</td>)}
            </tr>)}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function PrintableOrdersPage() {
  const { http } = useAuth();
  const [query] = useSearchParams();
  const requestedDate = query.get('date') ?? '';
  const [reference, setReference] = useState(() =>
    /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && Number.isFinite(Date.parse(requestedDate))
      ? requestedDate : toLocalDateParam(new Date()));
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{ key: string; report?: Report; error?: string }>();
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState('');
  const key = `${reference}/${period}/${refresh}`;
  const dates = reportDates(reference, period);
  const report = result?.key === key ? result.report : undefined;
  const error = result?.key === key ? result.error : undefined;

  useEffect(() => {
    if (!http) return;
    const controller = new AbortController();
    loadPrintableOrderReport(http, reportDates(reference, period), controller.signal)
      .then(report => { if (!controller.signal.aborted) setResult({ key, report }); })
      .catch(error => {
        if (controller.signal.aborted) return;
        setResult({ key, error: parseApiError(error) });
        controller.abort();
      });
    return () => controller.abort();
  }, [http, key, period, reference]);

  async function printReport() {
    setPrinting(true);
    setPrintError('');
    try {
      if (window.vitalis?.printOrderReport) await window.vitalis.printOrderReport();
      else window.print();
    } catch {
      setPrintError('Não foi possível imprimir o relatório. Confira a impressora e tente novamente.');
    } finally {
      setPrinting(false);
    }
  }

  const dateLabel = (date: string) => date.split('-').reverse().join('/');
  const dateRange = dates.length === 1 ? dateLabel(dates[0]) : `${dateLabel(dates[0])} a ${dateLabel(dates[dates.length - 1])}`;

  return (
    <div className="printable-orders-page">
      <div className="print:hidden"><TopBar title="Relatório de Pedidos e Caixa" /></div>
      <main className="mx-auto w-full max-w-5xl space-y-4 p-6 print:max-w-none print:p-0">
        <div className="flex flex-wrap items-end gap-3 print:hidden">
          <label className="space-y-1 text-sm font-medium">
            <span>Período</span>
            <select className={inputClass} value={period} disabled={printing} onChange={event => setPeriod(event.target.value as ReportPeriod)}>
              {Object.entries(REPORT_PERIODS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm font-medium">
            <span>Data de referência</span>
            <input className={inputClass} type="date" value={reference} disabled={printing}
              onChange={event => { if (event.target.value && event.target.validity.valid) setReference(event.target.value); }} />
          </label>
          <button type="button" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm" disabled={printing}
            onClick={() => setRefresh(value => value + 1)}>Atualizar</button>
          <button type="button" className={`ml-auto ${buttonClass}`} disabled={!report || printing} onClick={printReport}>
            <span className="material-symbols-outlined mr-2 text-base" aria-hidden="true">print</span>
            Imprimir relatório
          </button>
        </div>
        {printError && <p role="alert" className="text-sm text-error print:hidden">{printError}</p>}
        {error && <p role="alert" className="text-sm text-error print:hidden">Não foi possível carregar o relatório. {error}</p>}
        {!report && !error && <p role="status" className="text-sm text-slate-600">Carregando relatório de {dateRange}…</p>}
        {report && (
          <article className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 print:rounded-none print:border-0 print:p-0">
            <header>
              <h1 className="text-xl font-bold">Vitalis · Relatório de Pedidos e Caixa</h1>
              <p className="text-sm text-slate-600">{REPORT_PERIODS[period]} · {dateRange}</p>
            </header>
            <section className="space-y-2">
              <h2 className="font-semibold">Vendas por data da entrega</h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 print:grid-cols-4">
                {[
                  ['Pedidos entregues', report.deliveredCount],
                  ['Águas vendidas', report.waterSold],
                  ['Gás vendido', report.gasSold],
                  ['Valor bruto entregue', formatBRL(report.sales)],
                ].map(([label, value]) => <div key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
              </dl>
            </section>
            <ReportTable title="Água vendida por produto" headers={['Produto', 'Unidades']}
              rows={report.water.map(row => ({ id: row.id, cells: [row.name, row.quantity] }))}
              empty="Nenhuma venda de água no período." />
            <section className="space-y-2">
              <h2 className="font-semibold">Caixa por data da movimentação</h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3">
                {[
                  ['Total de entradas', report.inflow],
                  ['Total de saídas', report.outflow],
                  ['Saldo do período', report.net],
                  ['Recebimentos em dinheiro', report.receipts.DINHEIRO.amount],
                  ['Recebimentos em PIX', report.receipts.PIX.amount],
                  ['Crédito de cliente utilizado', report.receipts.SALDO.amount],
                  ['Saldo em dinheiro', report.cash],
                  ['Saldo em PIX', report.pix],
                  ['Fiado em aberto', report.outstandingDebt],
                ].map(([label, value]) => <div key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="font-semibold">{formatBRL(Number(value))}</dd></div>)}
              </dl>
              <p className="text-xs text-slate-600">O fiado mostra o saldo ainda em aberto dos pedidos entregues no período. Os recebimentos incluem crédito adicionado por clientes.</p>
              {report.unclassifiedGasCount > 0 && (
                <p className="text-xs text-slate-600">{report.unclassifiedGasCount} acerto(s) de gás sem meio informado somam {formatBRL(report.unclassifiedGasNet)} no saldo do período.</p>
              )}
            </section>
            <ReportTable title="Quem pagou por PIX" headers={['Data', 'Cliente', 'Referência', 'Valor']}
              rows={report.pixPayments.map(payment => ({
                id: payment.id,
                cells: [formatDateTime(payment.paymentDate), payment.clientName,
                  payment.entryType === 'CLIENT_CREDIT' ? 'Crédito de cliente' : payment.orderRef, formatBRL(payment.amount)],
              }))}
              empty="Nenhum recebimento em PIX no período." />
            <ReportTable title="Detalhamento das saídas" headers={['Data', 'Descrição', 'Meio', 'Valor']}
              rows={report.outgoing.map(row => ({
                id: row.id,
                cells: [formatDateTime(row.date), row.description,
                  row.method === 'DINHEIRO' ? 'Dinheiro' : row.method ?? 'Sem meio informado', formatBRL(row.amount)],
              }))}
              empty="Nenhuma saída no período." />
          </article>
        )}
      </main>
    </div>
  );
}
