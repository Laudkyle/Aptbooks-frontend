import type { AccountId, CurrencyCode, DecimalString, JournalId, LocalDate } from './domain';

export type JournalStatus = 'draft' | 'submitted' | 'approved' | 'posted' | 'voided';
export interface JournalLineView {
  readonly accountId: AccountId;
  readonly debit: DecimalString;
  readonly credit: DecimalString;
  readonly currencyCode?: CurrencyCode | null;
  readonly fxRate?: DecimalString | null;
}
export interface JournalView {
  readonly id: JournalId;
  readonly entryDate: LocalDate;
  readonly status: JournalStatus;
  readonly lines: readonly JournalLineView[];
}
