import React, { useMemo, useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Barcode, CreditCard, DollarSign, Minus, Plus, Printer, ReceiptText, RotateCcw, Search, ShoppingCart, X } from 'lucide-react';
import { useApi } from '../../../shared/hooks/useApi.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { makeCommerceApi } from '../api/commerce.api.js';
import { Badge, Empty, Field, Panel, SimpleTable, firstValue, money, rowsOf, dateish } from './_commerceUi';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { CloseShift } from '../components/CloseShift.jsx';
import { SaleReceipt } from '../components/SaleReceipt.jsx';
import { cartTotal, lineWithoutPrice, priceByItem } from '../utils/cart.js';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue.js';

const inputClass = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15';
const btnClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50';
const softBtn = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
const dangerBtn = 'inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50';

function productId(product) {
  return firstValue(product, ['id', 'itemId', 'inventoryItemId']);
}
function productName(product) {
  return firstValue(product, ['name', 'itemName', 'description'], 'Unnamed item');
}
function productSku(product) {
  return firstValue(product, ['sku', 'code', 'itemCode'], '');
}
function productPrice(product) {
  return firstValue(product, ['price', 'unitPrice', 'sellingPrice', 'defaultPrice', 'amount'], '0');
}

export default function POSRegister() {
  const { http } = useApi();
  const api = useMemo(() => makeCommerceApi(http), [http]);
  const toast = useToast();
  const qc = useQueryClient();
  const searchRef = useRef(null);
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim(), 250);
  const [storeId, setStoreId] = useState('');
  const [registerId, setRegisterId] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [cart, setCart] = useState([]);
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [amountTendered, setAmountTendered] = useState('');
  const [lastSale, setLastSale] = useState(null);

  const productsQ = useQuery({ queryKey: ['commerce.products', search], queryFn: () => api.catalog.products({ q: search || undefined, limit: 25 }), placeholderData: keepPreviousData, staleTime: 30_000 });
  const pricesQ = useQuery({ queryKey: ['commerce.prices', search], queryFn: () => api.catalog.prices({ q: search || undefined }), placeholderData: keepPreviousData, staleTime: 30_000 });
  const storesQ = useQuery({ queryKey: ['commerce.stores'], queryFn: () => api.setup.stores(), staleTime: 60_000 });
  const registersQ = useQuery({ queryKey: ['commerce.registers', storeId], queryFn: () => api.setup.registers({ storeId: storeId || undefined }), staleTime: 60_000 });
  const shiftsQ = useQuery({ queryKey: ['commerce.shifts', registerId], queryFn: () => api.shifts.list({ registerId: registerId || undefined, status: 'open' }), staleTime: 20_000 });
  const paymentMethodsQ = useQuery({ queryKey: ['commerce.paymentMethods'], queryFn: () => api.setup.paymentMethods(), staleTime: 60_000 });

  const products = rowsOf(productsQ.data);
  const prices = useMemo(() => priceByItem(rowsOf(pricesQ.data)), [pricesQ.data]);
  const priceOf = (product) => prices.get(productId(product)) ?? productPrice(product);
  const stores = rowsOf(storesQ.data);
  const registers = rowsOf(registersQ.data);
  const shifts = rowsOf(shiftsQ.data);
  const selectedShift = shifts.find((s) => String(s.id) === String(shiftId));
  const paymentMethods = rowsOf(paymentMethodsQ.data);

  const subtotal = cartTotal(cart);
  const total = subtotal;
  const changeDue = Number(amountTendered || 0) - total;

  const addToCart = (product) => {
    const id = productId(product);
    if (!id) return;
    setCart((rows) => {
      const existing = rows.find((row) => row.itemId === id);
      if (existing) return rows.map((row) => row.itemId === id ? { ...row, quantity: Number(row.quantity) + 1 } : row);
      return [...rows, { itemId: id, sku: productSku(product), name: productName(product), quantity: 1, unitPrice: String(Number(priceOf(product)) || ''), taxCodeId: product.taxCodeId || product.defaultTaxCodeId || '' }];
    });
  };

  const setQty = (itemId, qty) => {
    const next = Math.max(0, Number(qty || 0));
    setCart((rows) => next === 0 ? rows.filter((row) => row.itemId !== itemId) : rows.map((row) => row.itemId === itemId ? { ...row, quantity: next } : row));
  };

  const setPrice = (itemId, unitPrice) => setCart((rows) => rows.map((row) => row.itemId === itemId ? { ...row, unitPrice } : row));

  const createSale = useMutation({
    mutationFn: async () => {
      if (!registerId) throw new Error('Select a register before completing a sale.');
      if (!shiftId) throw new Error('Open or select a shift before completing a sale.');
      if (!cart.length) throw new Error('Add at least one item to the cart.');
      const unpriced = lineWithoutPrice(cart);
      if (unpriced) throw new Error(`Enter a price for ${unpriced.name}.`);
      if (!paymentMethodId) throw new Error('Select a payment method.');
      const payload = {
        storeId: storeId || undefined,
        registerId: registerId,
        shiftId: shiftId,
        customerId: customerId || undefined,
        taxInclusive: true,
        lines: cart.map((line) => ({ itemId: line.itemId, quantity: String(line.quantity), unitPrice: String(line.unitPrice), taxCodeId: line.taxCodeId || undefined })),
        payments: [{ paymentMethodId, amount: total.toFixed(2) }],
      };
      const sale = await api.pos.createSale(payload);
      const saleId = sale?.id || sale?.data?.id || sale?.sale?.id;
      if (saleId) {
        try { await api.pos.completeSale(saleId, {}); } catch { /* backend may complete during create */ }
      }
      return sale;
    },
    onSuccess: (data) => {
      setLastSale(data?.data ?? data);
      setCart([]);
      setAmountTendered('');
      qc.invalidateQueries({ queryKey: ['commerce.sales'] });
      toast.success?.('Sale completed.');
    },
    onError: (e) => toast.error?.(e?.message || 'Sale could not be completed.'),
  });

  const postSale = useMutation({
    mutationFn: (id) => api.pos.postSale(id, {}),
    onSuccess: (_, id) => { setLastSale((sale) => (sale?.id === id ? { ...sale, status: 'posted' } : sale)); qc.invalidateQueries({ queryKey: ['commerce.sales'] }); toast.success?.('Sale posted to accounting.'); },
    onError: (e) => toast.error?.(e?.message || 'Sale could not be posted.'),
  });

  const receiptQ = useQuery({ queryKey: ['commerce.receipt', lastSale?.id], queryFn: () => api.pos.receipt(lastSale.id), enabled: Boolean(lastSale?.id) });

  return (
    <div className="space-y-6">
      <PageHeader icon={ShoppingCart} title="POS Register" subtitle="Fast retail checkout connected to inventory, tax, payments and accounting." />

      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.9fr]">
        <div className="space-y-4">
          <Panel title="Register context" subtitle="Select store, register and open shift before selling.">
            <div className="grid gap-3 md:grid-cols-3">
              <Select label="Store" value={storeId} onChange={(e) => { setStoreId(e.target.value); setRegisterId(''); setShiftId(''); }}><option value="">Select store</option>{stores.map((s) => <option key={s.id} value={s.id}>{s.name || s.code || s.id}</option>)}</Select>
              <Select label="Register" value={registerId} onChange={(e) => { setRegisterId(e.target.value); setShiftId(''); }}><option value="">Select register</option>{registers.map((r) => <option key={r.id} value={r.id}>{r.name || r.code || r.id}</option>)}</Select>
              <Select label="Open shift" value={shiftId} onChange={(e) => setShiftId(e.target.value)}><option value="">Select shift</option>{shifts.map((s) => <option key={s.id} value={s.id}>{[s.registerName || s.registerCode, dateish(s.openedAt || s.createdAt)].filter(Boolean).join(' · ')}</option>)}</Select>
            </div>
            {selectedShift ? <div className="mt-3 flex justify-end"><CloseShift key={selectedShift.id} shift={selectedShift} onClosed={() => setShiftId('')} /></div> : null}
          </Panel>

          <Panel title="Product search" subtitle="Search by item name, SKU or barcode.">
            <div className="mb-3 flex gap-2">
              <div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input ref={searchRef} className={`${inputClass} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search item, SKU or barcode" /></div>
              <Button variant="outline" leftIcon={Barcode} type="button" onClick={() => searchRef.current?.focus()}>Scan</Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <button key={productId(product)} type="button" onClick={() => addToCart(product)} className="rounded-2xl border border-slate-200 bg-white p-3 text-left hover:border-brand-primary hover:shadow-sm">
                  <div className="font-medium text-slate-900">{productName(product)}</div>
                  <div className="mt-1 text-xs text-slate-500">{productSku(product) || 'No SKU'}</div>
                  <div className="mt-3 flex items-center justify-between"><span className="text-sm font-semibold text-brand-deep">{Number(priceOf(product)) ? money(priceOf(product)) : 'No price set'}</span><Plus className="h-4 w-4 text-brand-primary" /></div>
                </button>
              ))}
            </div>
            {!products.length ? <Empty>No products found. Add items under Inventory or refine your search.</Empty> : null}
          </Panel>
        </div>

        <Panel title="Cart" subtitle="Review quantities, payment and receipt." actions={cart.length ? <Button variant="outline" leftIcon={X} onClick={() => setCart([])}>Clear</Button> : null}>
          <div className="space-y-3">
            {cart.length ? cart.map((line) => (
              <div key={line.itemId} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-3"><div><div className="font-medium text-slate-900">{line.name}</div><div className="text-xs text-slate-500">{line.sku || line.itemId}</div></div><button type="button" aria-label="Remove item" onClick={() => setQty(line.itemId, 0)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button></div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1"><button className={softBtn} type="button" aria-label="One less" onClick={() => setQty(line.itemId, Number(line.quantity) - 1)}><Minus className="h-3 w-3" /></button><input className="w-16 rounded-xl border border-slate-200 px-2 py-2 text-center text-sm" value={line.quantity} onChange={(e) => setQty(line.itemId, e.target.value)} /><button className={softBtn} type="button" aria-label="One more" onClick={() => setQty(line.itemId, Number(line.quantity) + 1)}><Plus className="h-3 w-3" /></button></div>
                  <label className="flex items-center gap-2 text-xs text-slate-500">Price<input className="w-24 rounded-xl border border-slate-200 px-2 py-2 text-right text-sm text-slate-900" inputMode="decimal" value={line.unitPrice} onChange={(e) => setPrice(line.itemId, e.target.value)} placeholder="0.00" /></label>
                  <div className="text-right"><div className="text-xs text-slate-500">Line total</div><div className="font-semibold text-slate-900">{money(Number(line.quantity) * Number(line.unitPrice))}</div></div>
                </div>
              </div>
            )) : <Empty>Cart is empty.</Empty>}

            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              <div className="mt-2 flex justify-between text-lg font-semibold"><span>Total</span><span>{money(total)}</span></div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Select label="Payment method" value={paymentMethodId} onChange={(e) => setPaymentMethodId(e.target.value)}><option value="">Select payment method</option>{paymentMethods.map((m) => <option key={m.id} value={m.id}>{m.name || m.code || m.id}</option>)}</Select>
              <Field label="Amount tendered"><input className={inputClass} value={amountTendered} onChange={(e) => setAmountTendered(e.target.value)} placeholder="0.00" /></Field>
            </div>
            <div className="flex justify-between rounded-xl border border-slate-200 p-3 text-sm"><span>Change due</span><span className="font-semibold">{money(Math.max(0, changeDue))}</span></div>
            <Button leftIcon={CreditCard} type="button" disabled={createSale.isPending || !cart.length} onClick={() => createSale.mutate()}>Complete sale</Button>
          </div>

          {lastSale ? (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center justify-between"><div><div className="font-semibold text-emerald-900">Last sale completed</div><div className="text-xs text-emerald-700">{lastSale.receiptNo || lastSale.saleNo || lastSale.id}</div></div><Badge>{lastSale.status || 'completed'}</Badge></div>
              <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" leftIcon={Printer} loading={receiptQ.isLoading} disabled={!receiptQ.data} onClick={() => window.print()}>Print</Button>{lastSale.id && lastSale.status !== 'posted' ? <Button variant="outline" leftIcon={DollarSign} disabled={postSale.isPending} onClick={() => postSale.mutate(lastSale.id)}>Post</Button> : null}</div>
              {receiptQ.isError ? <div className="mt-3 flex items-center gap-2 text-sm text-rose-700">The receipt could not be loaded.<Button variant="outline" size="sm" onClick={() => receiptQ.refetch()}>Try again</Button></div> : null}
              <SaleReceipt receipt={receiptQ.data} />
            </div>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}
