import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ShoppingBag, XCircle, Undo2 } from 'lucide-react';
import { useApi } from '../../../shared/hooks/useApi.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { makeCommerceApi } from '../api/commerce.api.js';
import { FulfilOrder } from '../components/FulfilOrder.jsx';
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';
import { Badge, Panel, SimpleTable, dateish, money, rowsOf } from './_commerceUi';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { usePagedList } from '../../../shared/paging/usePagedList.js';


export default function CommerceOrders() {
  const { http } = useApi();
  const api = useMemo(() => makeCommerceApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [channel, setChannel] = useState('');

  const { rows: orders, pager } = usePagedList({
    queryKey: ['commerce.orders', status, channel],
    list: (client) => makeCommerceApi(client).orders.list({ status: status || undefined, channel: channel || undefined })
  });
  const channelsQ = useQuery({ queryKey: ['commerce.orderChannels'], queryFn: () => api.orders.channels() });
  const channels = rowsOf(channelsQ.data);
  const refresh = () => qc.invalidateQueries({ queryKey: ['commerce.orders'] });

  const action = useMutation({
    mutationFn: async ({ type, id }) => {
      if (type === 'pay') return api.orders.pay(id, {});
      if (type === 'cancel') return api.orders.cancel(id, { reason: 'Cancelled from order workspace' });
      if (type === 'refund') return api.orders.refund(id, { reason: 'Refund requested from order workspace' });
      return null;
    },
    onSuccess: () => { refresh(); toast.success?.('Order updated.'); },
    onError: (e) => toast.error?.(e?.response?.data?.message ?? e?.message ?? 'The order could not be changed.'),
  });

  const ask = async (type, id, message, confirmText) => {
    if (await confirmAction(message, { confirmText, danger: true })) action.mutate({ type, id });
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={ShoppingBag} title="Online Orders" subtitle="Track website, WhatsApp, marketplace and manual online orders through payment and fulfilment." />
      <Panel title="Order filters" subtitle="Show only the orders you are working on.">
        <div className="grid gap-3 md:grid-cols-3">
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option><option value="pending_payment">Pending payment</option><option value="paid">Paid</option><option value="processing">Processing</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option><option value="refunded">Refunded</option></Select>
          <Select label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)}><option value="">All</option>{channels.map((code) => <option key={code} value={code}>{codeLabel(code)}</option>)}</Select>
        </div>
      </Panel>
      <Panel title="Orders" subtitle="Mark an order paid when the money arrives, then fulfil it to record the sale and take the stock out.">
        <SimpleTable rows={orders} pager={pager} columns={[
          { key: 'orderNo', label: 'Order', render: (r) => r.orderNo || '—' },
          { key: 'channelCode', label: 'Channel', render: (r) => codeLabel(r.channelCode) },
          { key: 'customerName', label: 'Customer', render: (r) => r.customerName || 'Guest' },
          { key: 'totalAmount', label: 'Total', render: (r) => money(r.totalAmount) },
          { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
          { key: 'createdAt', label: 'Date', render: (r) => dateish(r.createdAt) },
          { key: 'actions', label: 'Actions', render: (r) => <div className="flex flex-wrap gap-2">{['pending_payment', 'payment_failed'].includes(String(r.status)) ? <Button iconOnly size="sm" variant="outline" leftIcon={CheckCircle2} onClick={() => action.mutate({ type: 'pay', id: r.id })}>Mark paid</Button> : null}{['paid', 'processing'].includes(String(r.status)) ? <FulfilOrder order={r} onDone={refresh} /> : null}{!['cancelled', 'fulfilled', 'refunded'].includes(String(r.status)) ? <Button iconOnly size="sm" variant="danger" leftIcon={XCircle} onClick={() => ask('cancel', r.id, `Cancel order ${r.orderNo ?? ''}? This cannot be undone.`, 'Cancel order')}>Cancel</Button> : null}{['paid', 'fulfilled'].includes(String(r.status)) ? <Button iconOnly size="sm" variant="outline" leftIcon={Undo2} onClick={() => ask('refund', r.id, `Refund order ${r.orderNo ?? ''}? The customer gets back what is left of the payment.`, 'Refund order')}>Refund</Button> : null}</div> },
        ]} />
      </Panel>
    </div>
  );
}
