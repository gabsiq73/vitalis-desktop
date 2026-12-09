import { useEffect, useState } from 'react';
import { TopBar } from '../components/TopBar';
import { useAuth } from '../hooks/useAuth';
import { AccountPayableModal } from '../modals/AccountPayableModal';
import type { AccountPayableCategory, AccountPayableResponseDTO, SpringPage } from '../types';
import { formatBRL, toLocalDateParam } from '../utils/format';
import { parseApiError } from '../utils/parseApiError';

const headers = ['Conta', 'Fornecedor', 'Data da compra', 'Valor', 'Vencimento', 'Situação', 'Data do pagamento', 'Descrição', 'Ações'];
const categories = [
  { id: 'PURCHASE', label: 'Compras' },
  { id: 'FIXED_COST', label: 'Custos fixos' },
] as const;
const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' });
const cell = 'px-4 py-3.5';

export function AccountsPayablePage() {
  const [category, setCategory] = useState<AccountPayableCategory>('PURCHASE');

  return (
    <>
      <TopBar />
      <div className="mx-auto w-full max-w-7xl space-y-5 p-6">
        <h1 className="text-h1 text-slate-800">Contas a pagar</h1>
        <div role="group" aria-label="Categorias de contas a pagar" className="flex gap-4 border-b border-slate-200">
          {categories.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}
              className={`border-b-2 px-3 py-2 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-primary ${category === id
                ? 'border-primary text-primary' : 'border-transparent text-slate-600 hover:text-primary'}`}>
              {label}
            </button>
          ))}
        </div>
        <AccountsPayablePanel key={category} category={category} />
      </div>
    </>
  );
}

function AccountsPayablePanel({ category }: { category: AccountPayableCategory }) {
  const { http } = useAuth();
  const [result, setResult] = useState<SpringPage<AccountPayableResponseDTO>>();
  const [openTotal, setOpenTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<'new' | AccountPayableResponseDTO | null>(null);

  useEffect(() => {
    if (!http) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      http.get<SpringPage<AccountPayableResponseDTO>>('/accounts-payable', { params: { category, page, size: 15 } }),
      http.get<number>('/accounts-payable/open-total', { params: { category } }),
    ])
      .then(([list, total]) => {
        if (!active) return;
        setResult(list.data);
        setOpenTotal(total.data);
      })
      .catch(err => { if (active) setError(parseApiError(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, http, page, revision]);

  const today = toLocalDateParam(new Date());
  const rows = result?.content ?? [];
  const totalPages = result?.totalPages ?? 0;

  return (
    <section aria-label={category === 'PURCHASE' ? 'Compras' : 'Custos fixos'}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div aria-live="polite" className="rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-card">
            <p className="text-sm font-medium text-slate-600">Total em aberto</p>
            <p className="text-xl font-bold tabular-nums text-slate-800">{loading || error ? '—' : formatBRL(openTotal)}</p>
          </div>
          <button type="button" onClick={() => setModal('new')}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-[13px] font-bold text-white hover:brightness-110">
            <span className="material-symbols-outlined" aria-hidden="true">add</span>
            {category === 'PURCHASE' ? 'Registrar compra' : 'Registrar custo fixo'}
          </button>
        </div>
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}{' '}
            <button type="button" onClick={() => setRevision(value => value + 1)} className="font-semibold underline">
              Tentar novamente
            </button>
          </div>
        )}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-slate-700" aria-label="Contas a pagar" aria-busy={loading}>
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>{headers.map(label => <th key={label} scope="col" className="whitespace-nowrap px-4 py-3">{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading || error || rows.length === 0 ? (
                  <tr>
                    <td colSpan={headers.length} className="px-4 py-12 text-center text-slate-500">
                      {loading ? 'Carregando...' : error ? 'Não foi possível carregar as contas.' : 'Nenhuma conta cadastrada.'}
                    </td>
                  </tr>
                ) : rows.map(account => {
                  const late = !account.paidDate && account.dueDate < today;
                  const status = account.paidDate
                    ? { label: 'Paga', color: 'bg-green-50 text-green-700' }
                    : late
                      ? { label: 'Vencida', color: 'bg-red-50 text-red-700' }
                      : { label: 'Pendente', color: 'bg-amber-50 text-amber-800' };

                  return (
                    <tr key={account.id} className="hover:bg-slate-50">
                      <th scope="row" className={`${cell} break-words font-semibold [overflow-wrap:anywhere]`}>{account.name}</th>
                      <td className={`${cell} [overflow-wrap:anywhere]`}>{account.supplier ?? '—'}</td>
                      <td className={`${cell} tabular-nums`}>{dateFormatter.format(new Date(account.purchaseDate))}</td>
                      <td className={`${cell} whitespace-nowrap font-semibold tabular-nums`}>{formatBRL(account.amount)}</td>
                      <td className={`${cell} tabular-nums`}>{dateFormatter.format(new Date(account.dueDate))}</td>
                      <td className={cell}>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status.color}`}>{status.label}</span>
                      </td>
                      <td className={`${cell} tabular-nums`}>{account.paidDate ? dateFormatter.format(new Date(account.paidDate)) : '—'}</td>
                      <td className={`${cell} max-w-xs whitespace-pre-wrap [overflow-wrap:anywhere]`}>{account.paymentDescription ?? '—'}</td>
                      <td className={cell}>
                        {!account.paidDate && (
                          <button type="button" onClick={() => setModal(account)}
                            aria-label={`Marcar ${account.name} como paga`}
                            className="whitespace-nowrap rounded-lg border border-green-200 px-3 py-1.5 font-semibold text-green-700 hover:bg-green-50">
                            Marcar como paga
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!error && totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              <button type="button" disabled={loading || page === 0} onClick={() => setPage(value => value - 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Anterior</button>
              <span>Página {page + 1} de {totalPages}</span>
              <button type="button" disabled={loading || page + 1 >= totalPages} onClick={() => setPage(value => value + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Próxima</button>
            </div>
          )}
        </div>
      </div>
      {modal && (
        <AccountPayableModal category={category} account={modal === 'new' ? undefined : modal}
          onClose={() => setModal(null)}
          onSuccess={() => {
            setModal(null);
            setRevision(value => value + 1);
          }} />
      )}
    </section>
  );
}
