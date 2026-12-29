import { codeLabel } from '../../../shared/utils/labels.js';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeBankingApi } from '../api/banking.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { BankAccountSelect } from '../../../shared/components/forms/BankAccountSelect.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { ROUTES } from '../../../app/constants/routes.js';
import { Plus, Send, CircleCheck, Play, X } from 'lucide-react';
import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { usePagedList } from '../../../shared/paging/usePagedList.js';
import { Pagination } from '../../../shared/components/ui/Pagination.jsx';

export default function PaymentRunsPage() {
  const { http } = useApi();
  const api = useMemo(() => makeBankingApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ bankAccountId:'', executionDate:'', currencyCode:'', memo:'' });
  const { rows: runs, pager } = usePagedList({ queryKey:['treasury.paymentRuns'], list: (client)=> makeBankingApi(client).listPaymentRuns() });
  const create = useMutation({ mutationFn:(payload)=>api.createPaymentRun(payload), onSuccess:()=>{ toast.success('Payment run created'); setOpen(false); setForm({ bankAccountId:'', executionDate:'', currencyCode:'', memo:'' }); qc.invalidateQueries({queryKey:['treasury.paymentRuns']}); }, onError:(e)=> toast.error(e?.message) });
  const action = useMutation({ mutationFn: async ({ fn, id }) => api[fn](id), onSuccess:()=>{ qc.invalidateQueries({queryKey:['treasury.paymentRuns']}); toast.success('Action completed'); }, onError:(e)=> toast.error(e?.message) });
  return (<>
    <PageHeader title="Payment Runs" subtitle="Bundle and control outgoing payments." actions={<Button leftIcon={Plus} onClick={()=>setOpen(true)}>New payment run</Button>} />
    <ContentCard>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-gray-500"><th className="py-2">Code</th><th>Bank</th><th>Execution date</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Lines</th><th></th></tr></thead><tbody>{runs.map((r)=><tr key={r.id} className="border-t"><td className="py-2"><Link className="text-blue-600 hover:underline" to={ROUTES.paymentRunDetail(r.id)}>{r.code}</Link></td><td>{r.bank_account_code} · {r.bank_account_name}</td><td>{formatDateOrDash(r.execution_date)}</td><td>{codeLabel(r.status)}</td><td className="text-right">{formatMoney(r.total_amount || 0, r.currency_code)}</td><td className="text-right">{r.line_count ?? 0}</td><td className="text-right space-x-2">{r.status==='draft' && <Button iconOnly leftIcon={Send} size="sm" onClick={()=>action.mutate({fn:'submitPaymentRun', id:r.id})}>Submit</Button>}{r.status==='submitted' && <Button iconOnly leftIcon={CircleCheck} size="sm" variant="secondary" onClick={()=>action.mutate({fn:'approvePaymentRun', id:r.id})}>Approve</Button>}{r.status==='approved' && <Button iconOnly leftIcon={Play} size="sm" onClick={()=>action.mutate({fn:'executePaymentRun', id:r.id})}>Execute</Button>}</td></tr>)}{!runs.length && <tr><td className="py-3 text-gray-500" colSpan={7}>No payment runs yet.</td></tr>}</tbody></table></div>
      <Pagination {...pager} />
    </ContentCard>
    <Modal open={open} title="Create payment run" onClose={()=>setOpen(false)} footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={()=>setOpen(false)}>Cancel</Button><Button leftIcon={Plus} disabled={create.isPending} onClick={()=>create.mutate(form)}>{create.isPending?'Creating...':'Create'}</Button></div>}>
      <div className="grid md:grid-cols-2 gap-4">
        <BankAccountSelect label="Bank account" value={form.bankAccountId} onChange={(e, account)=>setForm(s=>({...s, bankAccountId:e.target.value, currencyCode:account?.currency_code || account?.currencyCode || ''}))} allowEmpty />
        <Input label="Execution date" type="date" value={form.executionDate} onChange={(e)=>setForm(s=>({...s, executionDate:e.target.value}))} />
        <Input label="Currency" value={form.currencyCode} disabled placeholder="Selected from bank account" />
        <Textarea label="Memo" value={form.memo} onChange={(e)=>setForm(s=>({...s, memo:e.target.value}))} className="md:col-span-2" />
      </div>
    </Modal>
  </>);
}
