import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { makeStatementsApi } from '../api/statements.api.js';
import { makePeriodsApi } from '../../periods/api/periods.api.js';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { Input } from '../../../../shared/components/ui/Input.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { PrintArea } from '../../../../shared/print/PrintArea.jsx';
import { formatMoney } from '../../../../shared/utils/formatMoney.js';
import { divideRoundHalfUp } from '../../../../shared/finance/fixedPoint.js';
import { moneyStringFromUnits, moneyUnits } from '../../../../shared/finance/money.js';
import { formatDate } from '../../../../shared/utils/formatDate.js';
import { TrendingUp, TrendingDown, Download, Printer, Calendar, FileText, ChevronDown, ChevronRight } from 'lucide-react';
import { FitText } from '../../../../shared/components/ui/FitText.jsx';

export default function PnL() {
  const { http } = useApi();
  const api = useMemo(() => makeStatementsApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);
  
  
  const periodsQ = useQuery({ 
    queryKey: ['periods'], 
    queryFn: periodsApi.list, 
    staleTime: 10_000 
  });
  
  const [periodId, setPeriodId] = useState('');
  const [comparePeriodId, setComparePeriodId] = useState('');
  const [mode, setMode] = useState('');
  const [expandedSections, setExpandedSections] = useState(new Set());
  
  const q = useQuery({
    queryKey: ['pnl', { periodId, comparePeriodId, mode }],
    queryFn: () => api.incomeStatement({ 
      periodId, 
      comparePeriodId: comparePeriodId || '', 
      mode: mode || '' 
    }),
    enabled: !!periodId
  });
  
  const periodOptions = [
    { value: '', label: 'Select period…' }
  ].concat((periodsQ.data ?? []).map((p) => ({ 
    value: p.id, 
    label: `${p.code}${p.name ? ` - ${p.name}` : ''}` 
  })));

  const selectedPeriod = periodsQ.data?.find(p => p.id === periodId);
  const comparePeriod = periodsQ.data?.find(p => p.id === comparePeriodId);

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  // Calculate statement amounts in scaled integer units so comparisons and
  // totals never pass through binary floating point.
  const calculateSectionTotal = (section) => {
    if (!section.children || section.children.length === 0) {
      return moneyUnits(section.amount ?? '0');
    }
    return section.children.reduce((sum, child) => sum + moneyUnits(child.amount ?? '0'), 0n);
  };

  const absUnits = (value) => value < 0n ? -value : value;
  const percentText = (numeratorUnits, denominatorUnits) => {
    if (denominatorUnits === 0n) return '0.0';
    const tenthsOfPercent = divideRoundHalfUp(
      numeratorUnits * 1000n,
      absUnits(denominatorUnits)
    );
    const negative = tenthsOfPercent < 0n;
    const absolute = absUnits(tenthsOfPercent);
    return `${negative ? '-' : ''}${absolute / 10n}.${absolute % 10n}`;
  };

  const sectionCodeOf = (line) => line?.sectionCode || line?.section_code || null;
  const lineTypeOf = (line) => line?.lineType || line?.line_type || null;
  const aliases = {
    REV: ['REV', 'REVENUE'],
    COGS: ['COGS', 'COST_OF_SALES', 'COST_OF_GOODS_SOLD'],
    OPEX: ['OPEX', 'OPERATING_EXPENSES', 'EXPENSES'],
    OTHER: ['OTHER', 'OTHER_INCOME', 'OTHER_EXP'],
    NET_INCOME: ['NET_INCOME', 'NET_PROFIT', 'PROFIT_LOSS'],
  };

  // Find section by section code, supporting both legacy short codes and backend canonical codes.
  const findSectionByCode = (lines, sectionCode) => {
    const wanted = new Set(aliases[sectionCode] || [sectionCode]);
    for (const line of lines || []) {
      if (wanted.has(sectionCodeOf(line))) return line;
      const found = findSectionByCode(line.children || [], sectionCode);
      if (found) return found;
    }
    return null;
  };

  // Find line in compare data
  const getCompareLine = (lineId, compareLines) => {
    const findLineRecursive = (lines, id) => {
      for (const line of lines) {
        if (line.id === id) return line;
        if (line.children && line.children.length > 0) {
          const found = findLineRecursive(line.children, id);
          if (found) return found;
        }
      }
      return null;
    };
    return findLineRecursive(compareLines || [], lineId);
  };

  // Get compare amount for a line
  const getCompareAmount = (line, compareLines) => {
    const compareLine = getCompareLine(line.id, compareLines);
    if (compareLine) {
      if (lineTypeOf(compareLine) === 'section') {
        return calculateSectionTotal(compareLine);
      }
      return moneyUnits(compareLine.amount ?? '0');
    }
    return 0n;
  };

  // Render a single line with proper styling
  const renderLine = (line, level = 0, compareLines = null, parentId = '') => {
    const isSection = lineTypeOf(line) === 'section';
    const isFormula = lineTypeOf(line) === 'formula';
    const isAccount = lineTypeOf(line) === 'account';
    const hasChildren = line.children && line.children.length > 0;
    
    const sectionKey = `${parentId}-${line.id}`;
    const isExpanded = expandedSections.has(sectionKey);
    
    // Calculate amounts based on line type
    const amountUnits = isSection
      ? calculateSectionTotal(line)
      : moneyUnits(line.amount ?? '0');

    const compareAmountUnits = compareLines ? getCompareAmount(line, compareLines) : 0n;
    const varianceUnits = compareLines ? amountUnits - compareAmountUnits : 0n;
    const variancePercent = compareLines && compareAmountUnits !== 0n
      ? percentText(absUnits(varianceUnits), compareAmountUnits)
      : '0.0';

    // Special styling for Other section
    const isOtherSection = sectionCodeOf(line) === 'OTHER';
    const isOtherIncome = sectionCodeOf(line) === 'OTHER_INCOME';
    const isOtherExpense = sectionCodeOf(line) === 'OTHER_EXP';

    return (
      <React.Fragment key={line.id}>
        <tr className={`
          ${isFormula ? 'bg-slate-800 text-white font-bold border-t-4 border-slate-900' : ''}
          ${isSection && !isOtherSection ? 'bg-slate-100 hover:bg-slate-200 font-semibold border-t-2 border-slate-300' : ''}
          ${isOtherSection ? 'bg-blue-50 hover:bg-blue-100 font-semibold border-t-2 border-blue-300' : ''}
          ${isAccount ? 'hover:bg-slate-50' : ''}
          ${isOtherIncome ? 'text-green-700 hover:bg-green-50' : ''}
          ${isOtherExpense ? 'text-red-700 hover:bg-red-50' : ''}
          transition-colors
        `}>
          <td className={`py-3 px-4 ${isFormula ? 'text-white' : ''}`} style={{ paddingLeft: `${level * 32 + 16}px` }}>
            <div className="flex items-center gap-2">
              {isSection && hasChildren && !isFormula && (
                <button 
                  onClick={() => toggleSection(sectionKey)}
                  className={`${isOtherSection ? 'text-blue-600 hover:text-blue-900' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              )}
              <div className={`text-sm 
                ${isSection ? 'font-semibold uppercase tracking-wide' : ''}
                ${isOtherSection ? 'text-blue-900' : isFormula ? 'font-bold text-white uppercase' : 'text-slate-700'}
                ${isOtherIncome ? 'text-green-900' : ''}
                ${isOtherExpense ? 'text-red-900' : ''}
              `}>
                {line.label}
              </div>
            </div>
            {sectionCodeOf(line) && !isFormula && (
              <div className={`text-xs ml-6 ${isOtherSection ? 'text-blue-600' : 'text-slate-500'}`}>
                {sectionCodeOf(line)}
              </div>
            )}
          </td>
          
          <td className={`py-3 px-4 text-right ${isFormula ? 'text-white' : ''}`}>
            <div className={`
              ${isFormula ? 'text-xl' : 'text-sm'}
              ${isSection || isFormula ? 'font-bold' : ''}
              ${isOtherIncome ? 'text-green-600 font-medium' : ''}
              ${isOtherExpense ? 'text-red-600 font-medium' : ''}
              ${!isOtherIncome && !isOtherExpense && !isFormula ? 'text-slate-700' : ''}
            `}>
              {formatMoney(moneyStringFromUnits(amountUnits), currencyCode)}
            </div>
          </td>
          
          {compareLines && (
            <>
              <td className={`py-3 px-4 text-right ${isFormula ? 'text-white' : ''}`}>
                <div className={`
                  ${isFormula ? 'text-xl' : 'text-sm'}
                  ${isSection || isFormula ? 'font-bold' : ''}
                  ${isOtherIncome ? 'text-green-600 font-medium' : ''}
                  ${isOtherExpense ? 'text-red-600 font-medium' : ''}
                  ${!isOtherIncome && !isOtherExpense && !isFormula ? 'text-slate-700' : ''}
                `}>
                  {formatMoney(moneyStringFromUnits(compareAmountUnits), currencyCode)}
                </div>
              </td>
              
              <td className={`py-3 px-4 text-right ${isFormula ? 'text-white' : ''}`}>
                <div className={`text-sm font-bold ${
                  isFormula 
                    ? 'text-white' 
                    : varianceUnits >= 0n 
                      ? 'text-green-600' 
                      : 'text-red-600'
                }`}>
                  {varianceUnits >= 0n ? '+' : ''}
                  {formatMoney(moneyStringFromUnits(varianceUnits), currencyCode)}
                </div>
              </td>
              
              <td className={`py-3 px-4 text-right ${isFormula ? 'text-white' : ''}`}>
                {compareAmountUnits !== 0n && (
                  <div className="flex items-center justify-end gap-1">
                    {!isFormula && (
                      varianceUnits >= 0n ? (
                        <TrendingUp className="w-4 h-4 text-green-600" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-red-600" />
                      )
                    )}
                    <span className={`text-sm font-bold ${
                      isFormula 
                        ? 'text-white' 
                        : varianceUnits >= 0n 
                          ? 'text-green-600' 
                          : 'text-red-600'
                    }`}>
                      {variancePercent}%
                    </span>
                  </div>
                )}
              </td>
            </>
          )}
        </tr>
        
        {/* Render children if section is expanded */}
        {isSection && hasChildren && isExpanded && 
          line.children.map(child => renderLine(child, level + 1, compareLines, sectionKey))
        }
      </React.Fragment>
    );
  };

  const statementData = q.data?.data || q.data;
  const currencyCode = statementData?.base_currency_code || 'GHS';
  const lines = statementData?.lines || [];
  const compareLines = statementData?.compare?.lines;
  const hasComparison = !!compareLines && comparePeriodId;
  const canPrint = Boolean(periodId && q.data);

  // Calculate key metrics based on the data structure
  const revenueSection = findSectionByCode(lines, 'REV');
  const cogsSection = findSectionByCode(lines, 'COGS');
  const opexSection = findSectionByCode(lines, 'OPEX');
  const otherSection = findSectionByCode(lines, 'OTHER');
  
  // Find specific accounts within the Other section
  let otherIncomeAccount = null;
  let otherExpenseAccount = null;
  if (otherSection && otherSection.children) {
    otherIncomeAccount = otherSection.children.find(child => sectionCodeOf(child) === 'OTHER_INCOME');
    otherExpenseAccount = otherSection.children.find(child => sectionCodeOf(child) === 'OTHER_EXP');
  }
  
  const netIncomeLine = findSectionByCode(lines, 'NET_INCOME');

  const revenueAmount = revenueSection ? calculateSectionTotal(revenueSection) : 0n;
  const cogsAmount = cogsSection ? calculateSectionTotal(cogsSection) : 0n;
  const opexAmount = opexSection ? calculateSectionTotal(opexSection) : 0n;
  const otherIncomeAmount = otherIncomeAccount ? moneyUnits(otherIncomeAccount.amount ?? '0') : 0n;
  const otherExpenseAmount = otherExpenseAccount ? moneyUnits(otherExpenseAccount.amount ?? '0') : 0n;
  const netIncomeAmount = netIncomeLine ? moneyUnits(netIncomeLine.amount ?? '0') : 0n;

  const grossProfit = revenueAmount - cogsAmount;
  const grossMargin = percentText(grossProfit, revenueAmount);
  const operatingProfit = grossProfit - opexAmount;
  const operatingMargin = percentText(operatingProfit, revenueAmount);
  const totalOtherIncome = otherIncomeAmount - otherExpenseAmount;
  const netMargin = percentText(netIncomeAmount, revenueAmount);
  const displayUnits = (value) => formatMoney(moneyStringFromUnits(value), currencyCode);

  // Format period display
  const formatPeriodDisplay = (period) => {
    if (!period) return '';
    if (period.start_date && period.end_date) {
      return `${formatDate(period.start_date, 'MMM DD, YYYY')} - ${formatDate(period.end_date, 'MMM DD, YYYY')}`;
    }
    return period.name || period.code || '';
  };
  const printSubtitle = [selectedPeriod, hasComparison && comparePeriod].filter(Boolean).map(formatPeriodDisplay).join(' compared with ');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <FileText className="w-8 h-8" />
                <div>
                  <h1 className="text-3xl font-bold">Profit and Loss</h1>
                  <p className="text-slate-300 mt-1">Profit & Loss Report</p>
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
          {/* Filters */}
          <div className="bg-white rounded-lg shadow-sm border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Report Parameters</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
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
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Compare With Period
                  </label>
                  <Select 
                    value={comparePeriodId} 
                    onChange={(e) => setComparePeriodId(e.target.value)} 
                    options={[
                      { value: '', label: 'No comparison' }, 
                      ...periodOptions.slice(1)
                    ]}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Display Mode
                  </label>
                  <Input 
                    placeholder="e.g., detailed, summary" 
                    value={mode} 
                    onChange={(e) => setMode(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Key Metrics Cards */}
          {periodId && !q.isLoading && !q.isError && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Revenue</div>
                <FitText className="text-2xl font-bold text-slate-900" size="2xl">{displayUnits(revenueAmount)}</FitText>
                <div className="text-xs text-slate-600 mt-1">Gross sales</div>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Gross Profit</div>
                <FitText className="text-2xl font-bold text-slate-900" size="2xl">{displayUnits(grossProfit)}</FitText>
                <div className="text-xs text-slate-600 mt-1">Margin: {grossMargin}%</div>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Operating Profit</div>
                <div className={`text-2xl font-bold ${operatingProfit >= 0n ? 'text-green-600' : 'text-red-600'}`}>
                  {displayUnits(operatingProfit)}
                </div>
                <div className="text-xs text-slate-600 mt-1">Margin: {operatingMargin}%</div>
              </div>
              
              <div className={`bg-white rounded-lg shadow-sm border-2 p-6 ${netIncomeAmount >= 0n ? 'border-green-500' : 'border-red-500'}`}>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Net Income</div>
                <div className={`text-2xl font-bold ${netIncomeAmount >= 0n ? 'text-green-600' : 'text-red-600'}`}>
                  {displayUnits(netIncomeAmount)}
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Margin: {netMargin}%
                  {totalOtherIncome !== 0n && (
                    <span className="block mt-1">
                      {totalOtherIncome > 0n ? '+' : ''}{displayUnits(totalOtherIncome)} from other
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Statement Content */}
          {!periodId ? (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-12 text-center">
                <Calendar className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Select a Period</h3>
                <p className="text-sm text-slate-600">Choose a period above to generate the income statement</p>
              </div>
            </div>
          ) : q.isLoading ? (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-12 text-center">
                <div className="animate-pulse text-slate-600">Loading statement...</div>
              </div>
            </div>
          ) : q.isError ? (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-12 text-center">
                <div className="text-red-600">{q.error?.message ?? 'Failed to load statement.'}</div>
              </div>
            </div>
          ) : (
            <PrintArea title="Profit and Loss" subtitle={printSubtitle} className="space-y-6">
              {/* Statement Table */}
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 text-center border-b border-slate-200 bg-slate-50 print:hidden">
                  <h2 className="text-xl font-bold text-slate-900">Profit and Loss</h2>
                  <p className="text-sm text-slate-600 mt-1">
                    {selectedPeriod?.name || selectedPeriod?.code || 'Selected Period'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {formatPeriodDisplay(selectedPeriod)}
                  </p>
                  {hasComparison && comparePeriod && (
                    <p className="text-xs text-slate-500 mt-2">
                      Compared with: {comparePeriod.name || comparePeriod.code}
                      {comparePeriod.start_date && comparePeriod.end_date && (
                        <span className="ml-2">
                          ({formatDate(comparePeriod.start_date, 'MMM DD, YYYY')} - {formatDate(comparePeriod.end_date, 'MMM DD, YYYY')})
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-100 border-b-2 border-slate-300">
                      <tr>
                        <th className="py-4 px-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Account
                        </th>
                        <th className="py-4 px-4 text-right text-xs font-bold text-slate-700 uppercase tracking-wider w-40">
                          {selectedPeriod?.code || 'Current'}
                        </th>
                        {hasComparison && (
                          <>
                            <th className="py-4 px-4 text-right text-xs font-bold text-slate-700 uppercase tracking-wider w-40">
                              {comparePeriod?.code || 'Previous'}
                            </th>
                            <th className="py-4 px-4 text-right text-xs font-bold text-slate-700 uppercase tracking-wider w-36">
                              Variance
                            </th>
                            <th className="py-4 px-4 text-right text-xs font-bold text-slate-700 uppercase tracking-wider w-24">
                              Change %
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {lines.length > 0 ? (
                        lines.map(line => renderLine(line, 0, compareLines))
                      ) : (
                        <tr>
                          <td colSpan={hasComparison ? 5 : 2} className="py-12 text-center text-slate-500">
                            No data available for this period
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Other Income/Expenses Summary */}
              {(otherIncomeAmount !== 0 || otherExpenseAmount !== 0) && (
                <div className="bg-blue-50 rounded-lg shadow-sm border border-blue-200 p-4">
                  <h3 className="text-sm font-semibold text-blue-900 mb-2">Other Income & Expenses Summary</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="text-xs text-blue-700">Other Income</div>
                      <div className={`text-lg font-bold ${otherIncomeAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {displayUnits(otherIncomeAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-blue-700">Other Expenses</div>
                      <div className={`text-lg font-bold ${otherExpenseAmount >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {displayUnits(otherExpenseAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-blue-700">Net Other</div>
                      <div className={`text-lg font-bold ${totalOtherIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {totalOtherIncome >= 0 ? '+' : ''}{displayUnits(totalOtherIncome)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </PrintArea>
          )}
        </div>
      </div>
    </div>
  );
}