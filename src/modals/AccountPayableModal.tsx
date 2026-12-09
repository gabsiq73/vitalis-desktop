import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Modal } from '../components/Modal';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import type { AccountPayableCategory, AccountPayablePaymentRequestDTO, AccountPayableRequestDTO, AccountPayableResponseDTO } from '../types';
import { formatBRL, toLocalDateParam } from '../utils/format';
import { parseApiError } from '../utils/parseApiError';

interface Props {
  category: AccountPayableCategory;
  account?: AccountPayableResponseDTO;
  onClose: () => void;
  onSuccess: () => void;
}

const inputClass = 'mt-1 w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

export function AccountPayableModal({ category, account, onClose, onSuccess }: Props) {
  const { http } = useAuth();
  const { notify } = useNotification();
  const [today] = useState(() => toLocalDateParam(new Date()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!http || submitting.current) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') ?? '').trim();
    const supplier = String(fields.get('supplier') ?? '').trim();
    if (!account && !supplier) {
      setError('Informe o fornecedor da conta.');
      return;
    }

    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      if (account) {
        const payload: AccountPayablePaymentRequestDTO = {
          paidDate: String(fields.get('paidDate')),
          paymentDescription: String(fields.get('paymentDescription')).trim() || undefined,
        };
        await http.put(`/accounts-payable/${account.id}/payment`, payload);
      } else {
        const payload: AccountPayableRequestDTO = {
          name: name || undefined,
          supplier,
          category,
          amount: Number(fields.get('amount')),
          purchaseDate: String(fields.get('purchaseDate')),
          dueDate: String(fields.get('dueDate')),
        };
        await http.post('/accounts-payable', payload);
      }
      notify(account ? 'Pagamento registrado.' : 'Conta cadastrada.', 'success');
      onSuccess();
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal open title={account ? 'Marcar como paga' : category === 'PURCHASE' ? 'Registrar compra' : 'Registrar custo fixo'} maxWidth="max-w-lg"
      onClose={() => { if (!submitting.current) onClose(); }}>
      <form onSubmit={submit} className="space-y-4 overflow-y-auto p-6">
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <fieldset disabled={saving} className="space-y-4 text-sm text-slate-700">
          {account ? (
            <>
              <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-3 font-semibold">
                <span className="break-all">{account.name}</span>
                <span>{formatBRL(account.amount)}</span>
              </div>
              <label className="block">Data do pagamento
                <input name="paidDate" required type="date" defaultValue={today} className={inputClass} />
              </label>
              <label className="block">Descrição do pagamento (opcional)
                <textarea name="paymentDescription" rows={3} maxLength={2000} className={inputClass} />
              </label>
            </>
          ) : (
            <>
              <label className="block">Fornecedor
                <input name="supplier" required maxLength={255} className={inputClass} />
              </label>
              <label className="block">Nome da conta (opcional)
                <input name="name" maxLength={255} className={inputClass} />
              </label>
              <label className="block">Valor (R$)
                <input name="amount" required type="number" min="0.01" max="9999999999.99" step="0.01" className={inputClass} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">Data da compra
                  <input name="purchaseDate" required type="date" defaultValue={today} className={inputClass} />
                </label>
                <label className="block">Vencimento
                  <input name="dueDate" required type="date" className={inputClass} />
                </label>
              </div>
            </>
          )}
        </fieldset>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-200 px-4 py-2.5 disabled:opacity-50">
            Cancelar
          </button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2.5 font-bold text-white disabled:opacity-50">
            {saving ? 'Salvando...' : account ? 'Registrar pagamento' : 'Salvar conta'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
