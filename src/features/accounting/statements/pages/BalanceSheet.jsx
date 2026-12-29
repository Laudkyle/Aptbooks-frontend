import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApi } from '../../../../shared/hooks/useApi.js';
import { makeStatementsApi } from '../api/statements.api.js';
import { useStatementPeriod } from '../hooks/useStatementPeriod.js';
import { makePeriodsApi } from '../../periods/api/periods.api.js';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { Printer, Download, ChevronDown, ChevronRight } from 'lucide-react';
import { formatDateOrDash as formatDate } from '../../../../shared/utils/formatDate.js';
import { formatMoney } from '../../../../shared/utils/formatMoney.js';
import { moneyStringFromUnits, moneyUnits } from '../../../../shared/finance/money.js';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { PrintArea } from '../../../../shared/print/PrintArea.jsx';

function formatCurrency(amount, currency) {
  return formatMoney(amount ?? '0', currency);
}

const lineTypeOf = (line) => line?.lineType || line?.line_type;
const withoutTotals = (lines) => (lines || []).filter((line) => lineTypeOf(line) !== 'total');

function Amounts({ amount, compare, currencyCode, className }) {
  return (
    <>
      <span className={className}>{formatCurrency(amount, currencyCode)}</span>
      {compare !== undefined && (
        <span className={`${className} w-40 text-right text-gray-500`}>{formatCurrency(compare, currencyCode)}</span>
      )}
    </>
  );
}

function StatementLine({ line, compareAmounts, currencyCode, level = 0, isExpanded = true, onToggle }) {
  const hasChildren = line.children && line.children.length > 0;
  const isSection = (line.lineType || line.line_type) === 'section';
  const isFormula = (line.lineType || line.line_type) === 'formula';
  const isTotal = line.label.includes('Total') || line.label.includes('Check');
  
  const paddingLeft = level * 16; // 16px per level
  const showToggle = hasChildren && isSection;

  const getTextStyle = () => {
    if (isTotal) return 'font-semibold text-gray-900';
    if (isSection) return 'text-base md:text-lg font-semibold text-gray-800';
    return 'text-gray-600';
  };

  const getBgStyle = () => {
    if (isTotal) return 'border-t border-gray-300';
    return '';
  };

  return (
    <>
      <div 
        className={`
          flex items-center py-2 print:py-0.5 hover:bg-slate-50 transition-colors duration-150 px-2 md:px-4
          ${getBgStyle()}
        `}
        style={{ paddingLeft: `${paddingLeft + 8}px` }}
      >
        {showToggle && (
          <button 
            onClick={() => onToggle?.(line.id)}
            aria-label={`${isExpanded ? 'Hide' : 'Show'} the accounts in ${line.label}`}
            className="mr-2 md:mr-3 text-gray-600 hover:text-gray-900 flex-shrink-0"
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 md:w-5 md:h-5" />
            ) : (
              <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
            )}
          </button>
        )}
        {!showToggle && hasChildren && (
          <div className="w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3" />
        )}
        <span className={`flex-1 break-words pr-2 text-sm md:text-base ${getTextStyle()}`}>
          {line.label}
        </span>
        <Amounts amount={line.amount} compare={compareAmounts ? compareAmounts.get(line.id) ?? '0' : undefined} currencyCode={currencyCode} className="text-gray-900 whitespace-nowrap text-sm md:text-base" />
      </div>
      
      {hasChildren && isExpanded && (
        <div>
          {line.children.map((child) => (
            <StatementLine 
              key={child.id}
              line={child}
              compareAmounts={compareAmounts}
              currencyCode={currencyCode}
              level={level + 1}
              isExpanded={isExpanded}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function BalanceSheet() {
  const { http } = useApi();
  const api = useMemo(() => makeStatementsApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);

  const [expandedSections, setExpandedSections] = useState(new Set());
  const periodsQ = useQuery({ 
    queryKey: ['periods'], 
    queryFn: periodsApi.list, 
    staleTime: 10_000 
  });
  
  const { periodId, choosePeriod, selectedDate, chooseDate, periodEnd } = useStatementPeriod(periodsQ.data);
  const [comparePeriodId, setComparePeriodId] = useState('');

  const q = useQuery({
    queryKey: ['balanceSheet', { periodId, comparePeriodId }],
    queryFn: () => api.balanceSheet({ periodId, comparePeriodId: comparePeriodId || '' }),
    enabled: !!periodId
  });

  const periodOptions = [{ value: '', label: 'Select period…' }].concat(
    (periodsQ.data ?? []).map((p) => ({ value: p.id, label: p.code }))
  );

  const toggleSection = (lineId) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(lineId)) {
        next.delete(lineId);
      } else {
        next.add(lineId);
      }
      return next;
    });
  };

  const statementData = q.data?.data ?? q.data;
  const currencyCode = statementData?.base_currency_code || 'GHS';

  const statementRoots = useMemo(() => {
    const roots = statementData?.lines ?? [];
    return {
      assets: roots.find((line) => (line.sectionCode || line.section_code) === 'ASSETS') || null,
      liabilities: roots.find((line) => (line.sectionCode || line.section_code) === 'LIABILITIES') || null,
      equity: roots.find((line) => (line.sectionCode || line.section_code) === 'EQUITY') || null,
      check: roots.find((line) => (line.sectionCode || line.section_code) === 'CHECK') || null,
    };
  }, [statementData]);

  useEffect(() => {
    const allSectionIds = new Set();
    const walk = (line) => {
      if (!line) return;
      if ((line.lineType || line.line_type) === 'section' && Array.isArray(line.children) && line.children.length) {
        allSectionIds.add(line.id);
      }
      (line.children || []).forEach(walk);
    };
    walk(statementRoots.assets);
    walk(statementRoots.liabilities);
    walk(statementRoots.equity);
    setExpandedSections(allSectionIds);
  }, [statementRoots.assets, statementRoots.liabilities, statementRoots.equity]);

  const compareAmounts = useMemo(() => {
    const roots = statementData?.compare?.lines;
    if (!roots) return null;
    const amounts = new Map();
    const walk = (line) => {
      amounts.set(line.id, line.amount);
      (line.children || []).forEach(walk);
    };
    roots.forEach(walk);
    return amounts;
  }, [statementData]);
  const compareUnits = (root) => (compareAmounts && root ? moneyUnits(compareAmounts.get(root.id) || '0') : null);
  const compareText = (...roots) => (compareAmounts
    ? moneyStringFromUnits(roots.reduce((sum, root) => sum + (compareUnits(root) ?? 0n), 0n))
    : undefined);
  const periodCode = (id) => (periodsQ.data ?? []).find((p) => p.id === id)?.code ?? '';

  const totalAssetsUnits = moneyUnits(statementRoots.assets?.amount || '0');
  const totalLiabilitiesUnits = moneyUnits(statementRoots.liabilities?.amount || '0');
  const totalEquityUnits = moneyUnits(statementRoots.equity?.amount || '0');
  const totalLiabilitiesEquityUnits = totalLiabilitiesUnits + totalEquityUnits;

  const handlePrint = () => {
    window.print();
  };

  // The print dialog also saves as PDF.
  const handleExport = handlePrint;
  const canPrint = Boolean(periodId && statementData?.lines);

  return (
    <div className="max-w-7xl mx-auto p-3 md:p-6 lg:p-8 max-h-[calc(100vh-100px)] overflow-y-scroll">
      <div className="bg-white rounded-lg shadow-xl">
        <div className="p-4 md:p-6 lg:p-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 md:mb-8 space-y-4 md:space-y-0">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Balance Sheet</h1>
              <p className="text-sm md:text-md text-gray-600 mt-1">
                {periodEnd ? `As of ${formatDate(periodEnd)}` : 'Choose a period'}
              </p>
            </div>
            
            <div className="flex flex-col md:flex-row gap-4">
              <input 
                type="date" 
                className="border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-700"
                value={selectedDate}
                onChange={(e) => chooseDate(e.target.value)}
                aria-label="Show the period that contains this date"
              />
              
              <div className="flex gap-2 md:gap-4">
                <Button
                  onClick={handlePrint} disabled={!canPrint}
                  variant="outline" leftIcon={Printer} className="flex-1 md:flex-none"
                >
                  <span className="hidden md:inline">Print</span>
                </Button>
                
                <Button
                  onClick={handleExport} disabled={!canPrint}
                  variant="outline" leftIcon={Download} className="flex-1 md:flex-none"
                >
                  <span className="hidden md:inline">Export</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Period Selection */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select 
              value={periodId} 
              onChange={(e) => choosePeriod(e.target.value)} 
              options={periodOptions} 
              placeholder="Select period"
            />
            <Select 
              value={comparePeriodId} 
              onChange={(e) => setComparePeriodId(e.target.value)} 
              options={[{ value:'', label:'No comparison' }, ...periodOptions.slice(1)]} 
              placeholder="Compare with"
            />
          </div>

          {/* Loading/Error States */}
          {q.isLoading && (
            <div className="text-center py-12">
              <div className="text-sm text-slate-600">Loading balance sheet...</div>
            </div>
          )}

          {q.isError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-red-700">
                {q.error?.message ?? 'Failed to load balance sheet.'}
              </p>
            </div>
          )}

          {!periodId && !q.isLoading && (
            <div className="text-center py-12  rounded-lg">
              <p className="text-sm text-slate-600">
                Select a period to view the balance sheet.
              </p>
            </div>
          )}

          {/* Balance Sheet Content */}
          {periodId && statementData?.lines && (
            <PrintArea title="Balance Sheet" subtitle={periodEnd ? `As of ${formatDate(periodEnd)}` : periodCode(periodId)}>
              {compareAmounts && (
                <div className="flex justify-end px-2 md:px-4 text-sm font-medium text-gray-500">
                  <span>{periodCode(periodId)}</span>
                  <span className="w-40 text-right">{periodCode(comparePeriodId)}</span>
                </div>
              )}
              {/* Assets Section */}
              <div className="mb-6 md:mb-10">
                <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-3 md:mb-4 px-2 md:px-4">
                  Assets
                </h3>
                <div className="overflow-x-auto">
                  {withoutTotals(statementRoots.assets?.children).map((line) => (
                    <StatementLine 
                      key={line.id}
                      line={line}
                      compareAmounts={compareAmounts}
                      currencyCode={currencyCode}
                      isExpanded={expandedSections.has(line.id)}
                      onToggle={toggleSection}
                    />
                  ))}
                  
                  {/* Total Assets */}
                  <div className="flex items-center py-3 print:py-1.5 mt-3 border-t border-gray-300 px-2 md:px-4">
                    <span className="flex-1 font-semibold text-gray-900 text-sm md:text-base">
                      Total Assets
                    </span>
                    <Amounts className="font-semibold text-gray-900 text-sm md:text-base" amount={moneyStringFromUnits(totalAssetsUnits)} compare={compareText(statementRoots.assets)} currencyCode={currencyCode} />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 my-6 md:my-8"></div>

              {/* Liabilities & Equity Section */}
              <div>
                <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-3 md:mb-4 px-2 md:px-4">
                  Liabilities & Equity
                </h3>
                <div className="overflow-x-auto">
                  {/* Liabilities */}
                  {withoutTotals(statementRoots.liabilities?.children).map((line) => (
                    <StatementLine 
                      key={line.id}
                      line={line}
                      compareAmounts={compareAmounts}
                      currencyCode={currencyCode}
                      isExpanded={expandedSections.has(line.id)}
                      onToggle={toggleSection}
                    />
                  ))}
                  
                  {/* Total Liabilities */}
                  <div className="flex items-center py-3 print:py-1.5 mt-3 border-t border-gray-300 px-2 md:px-4">
                    <span className="flex-1 font-semibold text-gray-900 text-sm md:text-base">
                      Total Liabilities
                    </span>
                    <Amounts className="font-semibold text-gray-900 text-sm md:text-base" amount={moneyStringFromUnits(totalLiabilitiesUnits)} compare={compareText(statementRoots.liabilities)} currencyCode={currencyCode} />
                  </div>

                  {/* Equity */}
                  {withoutTotals(statementRoots.equity?.children).map((line) => (
                    <StatementLine 
                      key={line.id}
                      line={line}
                      compareAmounts={compareAmounts}
                      currencyCode={currencyCode}
                      isExpanded={expandedSections.has(line.id)}
                      onToggle={toggleSection}
                    />
                  ))}

                  {/* Total Equity */}
                  <div className="flex items-center py-3 print:py-1.5 mt-3 border-t border-gray-300 px-2 md:px-4">
                    <span className="flex-1 font-semibold text-gray-900 text-sm md:text-base">
                      Total Equity
                    </span>
                    <Amounts className="font-semibold text-gray-900 text-sm md:text-base" amount={moneyStringFromUnits(totalEquityUnits)} compare={compareText(statementRoots.equity)} currencyCode={currencyCode} />
                  </div>

                  {/* Total Liabilities & Equity */}
                  <div className="flex items-center py-4 mt-6 border-t-2 border-gray-300 px-2 md:px-4">
                    <span className="flex-1 text-base md:text-lg font-semibold text-gray-900">
                      Total Liabilities & Equity
                    </span>
                    <Amounts className="text-base md:text-lg font-semibold text-gray-900" amount={moneyStringFromUnits(totalLiabilitiesEquityUnits)} compare={compareText(statementRoots.liabilities, statementRoots.equity)} currencyCode={currencyCode} />
                  </div>

                  {statementRoots.check && (
                    <div className="flex items-center py-3 print:py-1.5 mt-3 border-t border-gray-300 px-2 md:px-4 text-sm md:text-base">
                      <span className="flex-1 font-medium text-gray-700">
                        {statementRoots.check.label}
                      </span>
                      <Amounts className="font-medium text-gray-700" amount={statementRoots.check.amount} compare={compareText(statementRoots.check)} currencyCode={currencyCode} />
                    </div>
                  )}
                </div>
              </div>
            </PrintArea>
          )}
        </div>
      </div>
    </div>
  );
}