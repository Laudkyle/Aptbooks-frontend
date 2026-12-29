import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { makeBalancesApi } from '../api/balances.api.js';
import { makePeriodsApi } from '../../periods/api/periods.api.js';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { PrintArea } from '../../../../shared/print/PrintArea.jsx';
import { formatMoney } from '../../../../shared/utils/formatMoney.js';
import { moneyStringFromUnits, moneyUnits } from '../../../../shared/finance/money.js';
import { formatDate } from '../../../../shared/utils/formatDate.js';
import { Download, Printer, Calendar, Scale, TrendingUp, TrendingDown, FileSpreadsheet } from 'lucide-react';
import { FitText } from '../../../../shared/components/ui/FitText.jsx';

export default function TrialBalance() {
  const { http } = useApi();
  const api = useMemo(() => makeBalancesApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);
  
  
  const periodsQ = useQuery({ 
    queryKey: ['periods'], 
    queryFn: periodsApi.list, 
    staleTime: 10_000 
  });
  
  const [periodId, setPeriodId] = useState('');
  const [viewMode, setViewMode] = useState('net');// 'net' or 'debit-credit'
  
  const tbQ = useQuery({
    queryKey: ['trialBalance', periodId],
    queryFn: () => api.trialBalance({ periodId }),
    enabled: !!periodId
  });
  
  const periodOptions = [
    { value: '', label: 'Select period…' }
  ].concat((periodsQ.data ?? []).map((p) => ({ 
    value: p.id, 
    label: `${p.code}${p.name ? ` - ${p.name}` : ''}` 
  })));

  const selectedPeriod = periodsQ.data?.find(p => p.id === periodId);
  const rows = tbQ.data?.data ?? tbQ.data ?? [];

  const currencyCode = rows[0]?.base_currency_code || 'GHS';

  // Keep all balance decisions in scaled integer units. Formatting converts back
  // to decimal strings only at the presentation boundary.
  const totals = rows.reduce((acc, row) => ({
    debitUnits: acc.debitUnits + moneyUnits(row.debit ?? row.debit_total ?? '0'),
    creditUnits: acc.creditUnits + moneyUnits(row.credit ?? row.credit_total ?? '0')
  }), { debitUnits: 0n, creditUnits: 0n });

  const differenceUnits = totals.debitUnits - totals.creditUnits;
  const isBalanced = differenceUnits === 0n;
  const canPrint = Boolean(periodId && tbQ.data);
  const printSubtitle = selectedPeriod?.start_date && selectedPeriod?.end_date
    ? `${formatDate(selectedPeriod.start_date)} - ${formatDate(selectedPeriod.end_date)}`
    : selectedPeriod?.name || selectedPeriod?.code;

  const absUnits = (value) => value < 0n ? -value : value;
  const displayUnits = (value) => formatMoney(moneyStringFromUnits(value), currencyCode);

  // Calculate net balance for each row using exact scaled units.
  const getNetBalance = (row) => {
    const debitUnits = moneyUnits(row.debit ?? row.debit_total ?? '0');
    const creditUnits = moneyUnits(row.credit ?? row.credit_total ?? '0');
    const netUnits = debitUnits - creditUnits;
    return {
      amountUnits: absUnits(netUnits),
      type: netUnits >= 0n ? 'debit' : 'credit',
      netUnits
    };
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-800 to-blue-700 text-white">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <Scale className="w-8 h-8" />
                <div>
                  <h1 className="text-3xl font-bold">Trial Balance</h1>
                  <p className="text-blue-200 mt-1">Account balances verification report</p>
                </div>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button leftIcon={Printer} variant="secondary" size="sm" disabled={!canPrint} onClick={() => window.print()}>
                Print
              </Button>
              {/* The print dialog also saves as PDF. */}
              <Button leftIcon={Download} variant="secondary" size="sm" disabled={!canPrint} onClick={() => window.print()}>
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="space-y-6">
          {/* Filters and Controls */}
          <div className="bg-white rounded-lg shadow-sm border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Report Parameters</h2>
            </div>
            <div className="p-6">
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Period *
                  </label>
                  <Select 
                    value={periodId} 
                    onChange={(e) => setPeriodId(e.target.value)} 
                    options={periodOptions}
                  />
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Display Mode
                  </label>
                  <div className="flex gap-2">
                    <Button leftIcon={TrendingUp}
                      variant={viewMode === 'net' ? 'default' : 'secondary'}
                      onClick={() => setViewMode('net')}
                      className="flex-1"
                      size="sm"
                    >
                      Net Balance
                    </Button>
                    <Button leftIcon={FileSpreadsheet}
                      variant={viewMode === 'debit-credit' ? 'default' : 'secondary'}
                      onClick={() => setViewMode('debit-credit')}
                      className="flex-1"
                      size="sm"
                    >
                      Debit/Credit
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Balance Status Card */}
          {periodId && !tbQ.isLoading && !tbQ.isError && rows.length > 0 && (
            <div className={`rounded-lg shadow-sm border-2 p-6 ${isBalanced ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-full ${isBalanced ? 'bg-green-100' : 'bg-red-100'}`}>
                    <Scale className={`w-6 h-6 ${isBalanced ? 'text-green-600' : 'text-red-600'}`} />
                  </div>
                  <div>
                    <h3 className={`text-lg font-bold ${isBalanced ? 'text-green-900' : 'text-red-900'}`}>
                      {isBalanced ? 'Trial Balance is Balanced ✓' : 'Trial Balance is Out of Balance ✗'}
                    </h3>
                    <p className={`text-sm ${isBalanced ? 'text-green-700' : 'text-red-700'}`}>
                      {isBalanced 
                        ? 'Debits and credits are equal' 
                        : `Difference: ${displayUnits(absUnits(differenceUnits))} (${differenceUnits > 0n ? 'Debit Heavy' : 'Credit Heavy'})`
                      }
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Debit</div>
                  <FitText className="text-xl font-bold text-slate-900" size="xl">{displayUnits(totals.debitUnits)}</FitText>
                  <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mt-2">Total Credit</div>
                  <FitText className="text-xl font-bold text-slate-900" size="xl">{displayUnits(totals.creditUnits)}</FitText>
                </div>
              </div>
            </div>
          )}

          {/* Trial Balance Content */}
          {!periodId ? (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-12 text-center">
                <Calendar className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Select a Period</h3>
                <p className="text-sm text-slate-600">Choose a period above to view the trial balance</p>
              </div>
            </div>
          ) : tbQ.isLoading ? (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-12 text-center">
                <div className="text-slate-600">Loading trial balance...</div>
              </div>
            </div>
          ) : tbQ.isError ? (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-12 text-center">
                <div className="text-red-600">{tbQ.error?.message ?? 'Failed to load trial balance.'}</div>
              </div>
            </div>
          ) : (
            <PrintArea title="Trial Balance" subtitle={printSubtitle} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 text-center border-b border-slate-200 bg-slate-50 print:hidden">
                <h2 className="text-xl font-bold text-slate-900">Trial Balance</h2>
                <p className="text-sm text-slate-600 mt-1">
                  {selectedPeriod?.name || selectedPeriod?.code}
                </p>
                {selectedPeriod?.start_date && selectedPeriod?.end_date && (
                  <p className="text-xs text-slate-500 mt-1">
                    {formatDate(selectedPeriod.start_date, 'MMM DD, YYYY')} - {formatDate(selectedPeriod.end_date, 'MMM DD, YYYY')}
                  </p>
                )}
              </div>

              <div className="overflow-x-auto">
                {viewMode === 'debit-credit' ? (
                  // Debit/Credit View
                  <table className="w-full">
                    <thead className="bg-slate-100 border-b-2 border-slate-300">
                      <tr>
                        <th className="py-4 px-6 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Code
                        </th>
                        <th className="py-4 px-6 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Account Name
                        </th>
                        <th className="py-4 px-6 text-right text-xs font-bold text-slate-700 uppercase tracking-wider w-48">
                          Debit
                        </th>
                        <th className="py-4 px-6 text-right text-xs font-bold text-slate-700 uppercase tracking-wider w-48">
                          Credit
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="py-12 text-center text-slate-500">
                            No accounts found for this period
                          </td>
                        </tr>
                      ) : (
                        rows.map((row, idx) => {
                          const debitUnits = moneyUnits(row.debit ?? row.debit_total ?? '0');
                          const creditUnits = moneyUnits(row.credit ?? row.credit_total ?? '0');
                          return (
                            <tr key={row.accountId ?? row.account_id ?? idx} className="hover:bg-slate-50 transition-colors">
                              <td className="py-3 px-6">
                                <div className="text-sm font-medium text-slate-900">
                                  {row.code ?? row.account_code ?? '—'}
                                </div>
                              </td>
                              <td className="py-3 px-6">
                                <div className="text-sm text-slate-700">
                                  {row.name ?? row.account_name ?? '—'}
                                </div>
                              </td>
                              <td className="py-3 px-6 text-right">
                                <div className={`text-sm font-medium ${debitUnits > 0n ? 'text-green-700' : 'text-slate-400'}`}>
                                  {debitUnits > 0n ? displayUnits(debitUnits) : '—'}
                                </div>
                              </td>
                              <td className="py-3 px-6 text-right">
                                <div className={`text-sm font-medium ${creditUnits > 0n ? 'text-red-700' : 'text-slate-400'}`}>
                                  {creditUnits > 0n ? displayUnits(creditUnits) : '—'}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t-2 border-slate-300">
                      <tr>
                        <td colSpan="2" className="py-4 px-6 text-right text-sm font-bold text-slate-900 uppercase">
                          Total
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="text-base font-bold text-green-700">
                            {displayUnits(totals.debitUnits)}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="text-base font-bold text-red-700">
                            {displayUnits(totals.creditUnits)}
                          </div>
                        </td>
                      </tr>
                      <tr className="bg-slate-100">
                        <td colSpan="2" className="py-3 px-6 text-right text-sm font-semibold text-slate-700">
                          Difference
                        </td>
                        <td colSpan="2" className="py-3 px-6 text-right">
                          <div className={`text-sm font-bold ${isBalanced ? 'text-green-600' : 'text-red-600'}`}>
                            {isBalanced ? '✓ Balanced' : `✗ ${displayUnits(absUnits(differenceUnits))} (${differenceUnits > 0n ? 'DR' : 'CR'})`}
                          </div>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                ) : (
                  // Net Balance View - Shows single net amount per account
                  <table className="w-full">
                    <thead className="bg-slate-100 border-b-2 border-slate-300">
                      <tr>
                        <th className="py-4 px-6 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Code
                        </th>
                        <th className="py-4 px-6 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Account Name
                        </th>
                        <th className="py-4 px-6 text-right text-xs font-bold text-slate-700 uppercase tracking-wider w-64">
                          Net Balance
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan="3" className="py-12 text-center text-slate-500">
                            No accounts found for this period
                          </td>
                        </tr>
                      ) : (
                        rows.map((row, idx) => {
                          const netBalance = getNetBalance(row);
                          return (
                            <tr key={row.accountId ?? row.account_id ?? idx} className="hover:bg-slate-50 transition-colors">
                              <td className="py-3 px-6">
                                <div className="text-sm font-medium text-slate-900">
                                  {row.code ?? row.accountCode ?? '—'}
                                </div>
                              </td>
                              <td className="py-3 px-6">
                                <div className="text-sm text-slate-700">
                                  {row.name ?? row.accountName ?? '—'}
                                </div>
                              </td>
                              <td className="py-3 px-6 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <span className={`text-sm font-medium ${netBalance.amountUnits > 0n ? (netBalance.type === 'debit' ? 'text-green-700' : 'text-red-700') : 'text-slate-400'}`}>
                                    {netBalance.amountUnits > 0n ? displayUnits(netBalance.amountUnits) : '—'}
                                  </span>
                                  {netBalance.amountUnits > 0n && (
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${netBalance.type === 'debit' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                      {netBalance.type === 'debit' ? 'DR' : 'CR'}
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t-2 border-slate-300">
                      <tr>
                        <td colSpan="2" className="py-4 px-6 text-right text-sm font-bold text-slate-900 uppercase">
                          Net Totals
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="space-y-1">
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-sm text-slate-600">Debit:</span>
                              <span className="text-base font-bold text-green-700">{displayUnits(totals.debitUnits)}</span>
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-sm text-slate-600">Credit:</span>
                              <span className="text-base font-bold text-red-700">{displayUnits(totals.creditUnits)}</span>
                            </div>
                          </div>
                        </td>
                      </tr>
                      <tr className="bg-slate-100">
                        <td colSpan="2" className="py-3 px-6 text-right text-sm font-semibold text-slate-700">
                          Balance Check
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className={`text-sm font-bold ${isBalanced ? 'text-green-600' : 'text-red-600'}`}>
                            {isBalanced ? '✓ Balanced' : `✗ Out of balance by ${displayUnits(absUnits(differenceUnits))}`}
                          </div>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>
            </PrintArea>
          )}
        </div>
      </div>
    </div>
  );
}