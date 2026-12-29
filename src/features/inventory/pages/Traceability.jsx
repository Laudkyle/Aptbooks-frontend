import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { formatDate, formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { trimNumber } from '../../../shared/utils/labels.js';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { Tabs } from '../../../shared/components/ui/Tabs.jsx';
import { PackageCheck, Boxes, Barcode, Plus } from 'lucide-react';
import { usePagedList } from '../../../shared/paging/usePagedList.js';

function transactionLabel(txn) {
  const type = String(txn.txn_type || 'transaction').replaceAll('_', ' ');
  const date = formatDate(txn.txn_date) || 'No date';
  return txn.reference ? `${txn.reference} — ${type} — ${date}` : `${type} — ${date}`;
}

function lineLabel(line) {
  const item = line.sku ? `${line.sku} — ${line.name}` : line.name || 'Inventory item';
  return `${item} — Qty ${trimNumber(line.quantity)}`;
}

const EMPTY_BATCH = { batchNo: '', quantity: '', expiryDate: '' };

export default function Traceability() {
  const { http } = useApi();
  const api = useMemo(() => makeInventoryApi(http), [http]);
  const toast = useToast();
  const qc = useQueryClient();
  const [batchForm, setBatchForm] = useState({ transactionId: '', lineId: '', rows: [EMPTY_BATCH] });
  const [serialForm, setSerialForm] = useState({ transactionId: '', lineId: '', values: '' });

  const { rows: batches, pager: batchPager } = usePagedList({ queryKey: ['inventory.batches'], list: (client) => makeInventoryApi(client).listBatches() });
  const { rows: serials, pager: serialPager } = usePagedList({ queryKey: ['inventory.serials'], list: (client) => makeInventoryApi(client).listSerials() });
  const transactionsQ = useQuery({
    queryKey: ['inventory.transactions', 'traceability-receipts'],
    queryFn: () => api.listTransactions({ status2: 'posted' }),
    staleTime: 30_000,
  });

  const batchTxnQ = useQuery({
    queryKey: ['inventory.transaction', batchForm.transactionId],
    queryFn: () => api.getTransaction(batchForm.transactionId),
    enabled: Boolean(batchForm.transactionId),
  });
  const serialTxnQ = useQuery({
    queryKey: ['inventory.transaction', serialForm.transactionId],
    queryFn: () => api.getTransaction(serialForm.transactionId),
    enabled: Boolean(serialForm.transactionId),
  });

  const receivableTransactions = (transactionsQ.data ?? []).filter((txn) => ['receipt', 'adjustment'].includes(txn.txn_type));
  const transactionOptions = [
    { value: '', label: 'Select a posted receipt or adjustment' },
    ...receivableTransactions.map((txn) => ({ value: txn.id, label: transactionLabel(txn) })),
  ];
  const batchLineOptions = [
    { value: '', label: batchForm.transactionId ? 'Select an inventory line' : 'Select a transaction first' },
    ...(batchTxnQ.data?.lines ?? []).map((line) => ({ value: line.id, label: lineLabel(line) })),
  ];
  const serialLineOptions = [
    { value: '', label: serialForm.transactionId ? 'Select an inventory line' : 'Select a transaction first' },
    ...(serialTxnQ.data?.lines ?? []).map((line) => ({ value: line.id, label: lineLabel(line) })),
  ];

  const setBatchRow = (index, patch) => setBatchForm((state) => ({ ...state, rows: state.rows.map((row, at) => (at === index ? { ...row, ...patch } : row)) }));

  async function receiveBatches() {
    if (!batchForm.transactionId || !batchForm.lineId) {
      toast.error('Choose a posted transaction and inventory line first');
      return;
    }
    try {
      await api.receiveBatches({
        transactionId: batchForm.transactionId,
        lineId: batchForm.lineId,
        batches: batchForm.rows.filter((row) => row.batchNo.trim()).map((row) => ({ batchNo: row.batchNo.trim(), quantity: Number(row.quantity), expiryDate: row.expiryDate || null })),
      });
      await qc.invalidateQueries({ queryKey: ['inventory.batches'] });
      toast.success('Batches saved');
      setBatchForm({ transactionId: '', lineId: '', rows: [EMPTY_BATCH] });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to receive batches');
    }
  }

  async function receiveSerials() {
    if (!serialForm.transactionId || !serialForm.lineId) {
      toast.error('Choose a posted transaction and inventory line first');
      return;
    }
    try {
      const serialNumbers = serialForm.values.split('\n').map((value) => value.trim()).filter(Boolean);
      await api.receiveSerials({
        transactionId: serialForm.transactionId,
        lineId: serialForm.lineId,
        serialNumbers,
      });
      await qc.invalidateQueries({ queryKey: ['inventory.serials'] });
      toast.success('Serial numbers saved');
      setSerialForm({ transactionId: '', lineId: '', values: '' });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to receive serials');
    }
  }

  return (
    <>
      <PageHeader title="Batch & Serial Traceability" subtitle="Review traceability records and register batch or serial receipts against posted inventory lines." />
      <Tabs
        tabs={[
          {
            value: 'batches',
            label: 'Batches',
            content: (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <ContentCard className="xl:col-span-2">
                  <Table rows={batches} pager={batchPager} columns={[
                    { header: 'Warehouse', accessorKey: 'warehouse_code' },
                    { header: 'Item', render: (row) => row.sku ? `${row.sku} — ${row.item_name}` : row.item_name },
                    { header: 'Batch No', accessorKey: 'batch_no' },
                    { header: 'Qty', render: (row) => trimNumber(row.qty_on_hand) },
                    { header: 'Expiry', render: (row) => formatDateOrDash(row.expiry_date) },
                  ]} />
                </ContentCard>
                <ContentCard>
                  <div className="space-y-3">
                    <Select
                      label="Stock receipt"
                      value={batchForm.transactionId}
                      options={transactionOptions}
                      onChange={(e) => setBatchForm((state) => ({ ...state, transactionId: e.target.value, lineId: '' }))}
                    />
                    <Select
                      label="Item received"
                      value={batchForm.lineId}
                      options={batchLineOptions}
                      disabled={!batchForm.transactionId || batchTxnQ.isLoading}
                      onChange={(e) => setBatchForm((state) => ({ ...state, lineId: e.target.value }))}
                    />
                    {batchForm.rows.map((row, index) => (
                      <div key={index} className="space-y-2 rounded-xl border border-border-subtle p-3">
                        <Input label="Batch number" value={row.batchNo} onChange={(e) => setBatchRow(index, { batchNo: e.target.value })} />
                        <div className="grid grid-cols-2 gap-2">
                          <Input label="Batch quantity" type="number" min="0" step="any" value={row.quantity} onChange={(e) => setBatchRow(index, { quantity: e.target.value })} />
                          <Input label="Expiry date" type="date" value={row.expiryDate} onChange={(e) => setBatchRow(index, { expiryDate: e.target.value })} />
                        </div>
                      </div>
                    ))}
                    <p className="text-xs text-slate-500">The batch quantities must add up to the quantity on the line.</p>
                    <Button leftIcon={Plus} variant="secondary" onClick={() => setBatchForm((state) => ({ ...state, rows: [...state.rows, EMPTY_BATCH] }))}>Add another batch</Button>
                    <Button leftIcon={PackageCheck} onClick={receiveBatches}>Save batches</Button>
                  </div>
                </ContentCard>
              </div>
            ), icon: Boxes,
          },
          {
            value: 'serials',
            label: 'Serials',
            content: (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <ContentCard className="xl:col-span-2">
                  <Table rows={serials} pager={serialPager} columns={[
                    { header: 'Warehouse', accessorKey: 'warehouse_code' },
                    { header: 'Item', render: (row) => row.sku ? `${row.sku} — ${row.item_name}` : row.item_name },
                    { header: 'Serial No', accessorKey: 'serial_no' },
                    { header: 'Status', accessorKey: 'status' },
                  ]} />
                </ContentCard>
                <ContentCard>
                  <div className="space-y-3">
                    <Select
                      label="Stock receipt"
                      value={serialForm.transactionId}
                      options={transactionOptions}
                      onChange={(e) => setSerialForm((state) => ({ ...state, transactionId: e.target.value, lineId: '' }))}
                    />
                    <Select
                      label="Item received"
                      value={serialForm.lineId}
                      options={serialLineOptions}
                      disabled={!serialForm.transactionId || serialTxnQ.isLoading}
                      onChange={(e) => setSerialForm((state) => ({ ...state, lineId: e.target.value }))}
                    />
                    <Textarea label="Serial numbers (one per line)" value={serialForm.values} onChange={(e) => setSerialForm((state) => ({ ...state, values: e.target.value }))} />
                    <Button leftIcon={PackageCheck} onClick={receiveSerials}>Save serial numbers</Button>
                  </div>
                </ContentCard>
              </div>
            ), icon: Barcode,
          },
        ]}
      />
    </>
  );
}
