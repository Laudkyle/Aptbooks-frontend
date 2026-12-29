import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInvoicesApi } from '../../transactions/api/invoices.api.js';
import { toOptions, NONE_OPTION } from '../../../shared/utils/options.js';
import { moneyString, moneyUnits } from '../../../shared/finance/money.js';
import { readPrefill } from '../../../shared/navigation/prefill.js';
import { partnersLookup } from '../../../shared/query/lookups.js';

function rowsOf(d) {
  return Array.isArray(d?.items) ? d.items : Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : [];
}

function moneyLike(v) {
  if (v === null || v === undefined || v === '') return '';
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function docNumber(row) {
  return row.invoice_no ?? row.invoiceNo ?? row.document_no ?? row.documentNo ?? row.number ?? row.code ?? row.reference_no ?? row.referenceNo ?? row.id;
}

function amountLike(row) {
  return row.total_amount ?? row.totalAmount ?? row.amount_total ?? row.amountTotal ?? row.amount ?? row.balance_due ?? row.balanceDue ?? row.open_amount ?? row.openAmount;
}

function openBalanceLike(row) {
  return row.outstanding ?? row.open_amount ?? row.openAmount ?? row.balance_due ?? row.balanceDue ?? row.amount_due ?? row.amountDue ?? row.remaining_amount ?? row.remainingAmount ?? null;
}

/** What is still owed on a chosen invoice, ready for an amount field. */
export function openAmountOf(record) {
  const open = record ? openBalanceLike(record.row) : null;
  return open !== null && open !== '' && moneyUnits(open) > 0n ? moneyString(open) : '';
}

function statusLike(row) {
  return row.status ?? row.workflow_status ?? row.workflowStatus ?? row.state;
}

function normalizedStatus(value) {
  return String(value ?? '').trim().toLowerCase();
}

function isPositiveOpenItem(row) {
  const openBalance = openBalanceLike(row);
  if (openBalance === null || openBalance === undefined || openBalance === '') return true;
  const n = Number(openBalance);
  return !Number.isFinite(n) || n > 0;
}

function isCollectibleStatus(row) {
  const s = normalizedStatus(statusLike(row));
  return !['paid', 'closed', 'settled', 'cancelled', 'canceled', 'voided', 'void'].includes(s);
}

/** `formOpen`: the invoices are only read once the form that picks one is open, or a page was opened from an invoice. */
export function useArEntityOptions({ action, customerId = '', includeInactive = false, formOpen = true } = {}) {
  const { http } = useApi();
  const [searchParams] = useSearchParams();
  const needsInvoices = formOpen || readPrefill(searchParams).type === 'invoice';
  const invoicesApi = useMemo(() => makeInvoicesApi(http), [http]);

  const partnersQ = useQuery(partnersLookup(http, 'customer'));
  const invoicesQ = useQuery({ queryKey: ['ar-form-invoices'], queryFn: () => invoicesApi.list(), staleTime: 30_000, enabled: needsInvoices });

  const partners = rowsOf(partnersQ.data);
  const invoices = rowsOf(invoicesQ.data);

  const partnerMap = useMemo(() => new Map(partners.map((p) => [String(p.id), p])), [partners]);

  const customerOptions = useMemo(
    () => [NONE_OPTION, ...toOptions(partners, { valueKey: 'id', label: (p) => `${p.code ?? ''} ${p.name ?? p.business_name ?? ''}`.trim() || String(p.id) })],
    [partners]
  );

  const allRecords = useMemo(() => {
    const build = (type, rows) =>
      rows.map((row) => {
        const id = String(row.id ?? '');
        const partnerId = String(row.customer_id ?? row.customerId ?? row.partner_id ?? row.partnerId ?? '');
        const partner = partnerMap.get(partnerId);
        const partnerLabel = partner ? `${partner.code ?? ''} ${partner.name ?? partner.business_name ?? ''}`.trim() : partnerId;
        const amount = moneyLike(amountLike(row));
        const openBalance = moneyLike(openBalanceLike(row));
        const status = statusLike(row);
        return {
          type,
          id,
          partnerId,
          row,
          status: normalizedStatus(status),
          documentNumber: docNumber(row),
          value: `${type}:${id}`,
          label: `Invoice · ${docNumber(row)}${partnerLabel ? ` · ${partnerLabel}` : ''}${openBalance ? ` · Open ${openBalance}` : amount ? ` · ${amount}` : ''}${status ? ` · ${status}` : ''}`
        };
      }).filter((x) => x.id);

    // Disputes, write-offs and payment plans are recorded against invoices on
    // the receivables side; the database refuses credit and debit notes.
    return build('invoice', invoices);
  }, [invoices, partnerMap]);

  const filteredRecords = useMemo(() => {
    return allRecords.filter((record) => {
      if (customerId && String(record.partnerId) !== String(customerId)) return false;
      if (!includeInactive) {
        if ((action === 'payment_plan' || action === 'writeoff') && !isPositiveOpenItem(record.row)) return false;
        if ((action === 'payment_plan' || action === 'writeoff') && !isCollectibleStatus(record.row)) return false;
        if (action === 'dispute' && ['voided', 'void', 'cancelled', 'canceled'].includes(record.status)) return false;
      }
      return true;
    });
  }, [allRecords, action, customerId, includeInactive]);

  const entityMap = useMemo(() => new Map(allRecords.map((record) => [record.value, record])), [allRecords]);

  const isLoading = partnersQ.isLoading || invoicesQ.isLoading;

  return {
    isLoading,
    partners,
    partnerMap,
    customerOptions,
    entityRecords: filteredRecords,
    allEntityRecords: allRecords,
    entityMap,
    entityOptions: [NONE_OPTION, ...filteredRecords.map((x) => ({ value: x.value, label: x.label }))],
    getEntityByValue: (value) => entityMap.get(value) ?? null
  };
}
