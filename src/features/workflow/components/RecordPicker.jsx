import React from 'react';
import { useQuery } from '@tanstack/react-query';

import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { endpoints } from '../../../shared/api/endpoints.js';
import { useApi } from '../../../shared/hooks/useApi.js';

const { invoices, bills, creditNotes, debitNotes, customerReceipts, vendorPayments } = endpoints.modules.transactions;
const LIMIT = { limit: 200 };

/** Where the records of each kind are listed, and which fields name one. */
const LISTS = {
  invoice: { path: invoices.list(LIMIT), names: ['invoice_no', 'invoiceNo', 'customer_name', 'partner_name'] },
  bill: { path: bills.list(LIMIT), names: ['bill_no', 'billNo', 'vendor_name', 'partner_name'] },
  credit_note: { path: creditNotes.list(LIMIT), names: ['credit_note_no', 'customer_name', 'partner_name'] },
  debit_note: { path: debitNotes.list(LIMIT), names: ['debit_note_no', 'vendor_name', 'partner_name'] },
  payment_in: { path: customerReceipts.list(LIMIT), names: ['receipt_no', 'customer_name', 'partner_name'] },
  payment_out: { path: vendorPayments.list(LIMIT), names: ['payment_no', 'vendor_name', 'partner_name'] },
  journal_entry: { path: endpoints.accounting.journals.list(LIMIT), names: ['entry_no', 'memo'] },
  budget: { path: '/reporting/budgets', names: ['name'] },
  forecast: { path: '/reporting/forecasts', names: ['name'] },
  project: { path: '/reporting/projects', names: ['code', 'name'] },
  fixed_asset: { path: '/modules/assets/fixed-assets', names: ['code', 'name'] }
};
LISTS.tax_invoice = LISTS.invoice;
LISTS.tax_credit = LISTS.credit_note;
LISTS.receipt = LISTS.payment_in;

const listOf = (data) => [data, data?.data, data?.items, data?.rows, data?.data?.items].find(Array.isArray) ?? [];

/** Picks the record a document belongs to. A kind with no list still takes a typed ID. */
export function RecordPicker({ type, value, onChange }) {
  const { http } = useApi();
  const list = LISTS[type];
  const { data, isLoading, isError } = useQuery({
    queryKey: ['document-records', type],
    queryFn: async () => (await http.get(list.path)).data,
    enabled: Boolean(list)
  });

  if (type && (!list || isError)) {
    return <Input label="Record ID" value={value} onChange={(e) => onChange(e.target.value, '')} helperText="Copy it from the address bar while the record is open." />;
  }
  const names = (record) => [...new Set(list.names.map((key) => record[key]).filter(Boolean).map(String))];
  const records = list ? listOf(data) : [];
  const placeholder = !type ? 'First choose what it is about' : isLoading ? 'Loading…' : 'Select the record';
  return (
    <Select
      label="Record"
      value={value}
      disabled={!type}
      onChange={(e) => onChange(e.target.value, names(records.find((record) => record.id === e.target.value) ?? {})[0] ?? '')}
      options={[{ value: '', label: placeholder }, ...records.map((record) => ({ value: record.id, label: names(record).join(' · ') || 'Record without a number' }))]}
    />
  );
}
