import { createContext, useContext } from 'react';
import { AlertTriangle, AreaChart, BarChartHorizontal, CalendarClock, ChartColumn, CircleDot, Gauge, Hash, LineChart, PieChart, Table2, TrendingUp } from 'lucide-react';

// Colour sets a dashboard or a single widget can use for its charts.
export const CHART_PALETTES = [
  { value: 'brand', label: 'AptBooks', colors: ['#0088C3', '#002D44', '#00A3E0', '#15803d', '#ca8a04', '#7c3aed'] },
  { value: 'classic', label: 'Classic', colors: ['#15803d', '#0f766e', '#2563eb', '#7c3aed', '#ca8a04', '#dc2626'] },
  { value: 'ocean', label: 'Ocean', colors: ['#0369a1', '#0891b2', '#0d9488', '#2563eb', '#4f46e5', '#64748b'] },
  { value: 'forest', label: 'Forest', colors: ['#15803d', '#4d7c0f', '#0f766e', '#65a30d', '#a16207', '#166534'] },
  { value: 'sunset', label: 'Sunset', colors: ['#ea580c', '#dc2626', '#d97706', '#db2777', '#9333ea', '#b45309'] },
  { value: 'berry', label: 'Berry', colors: ['#7c3aed', '#c026d3', '#db2777', '#4f46e5', '#e11d48', '#9333ea'] },
  { value: 'mono', label: 'Slate', colors: ['#334155', '#64748b', '#94a3b8', '#1e293b', '#475569', '#cbd5e1'] },
];
export const DEFAULT_PALETTE = 'brand';

export function paletteColors(key) {
  return (CHART_PALETTES.find((p) => p.value === key) || CHART_PALETTES[0]).colors;
}

// Every way a widget can be drawn. Which ones a metric offers comes from the metric's allowedVisualizations.
export const CHART_TYPES = [
  { value: 'kpi', label: 'Number', icon: Hash },
  { value: 'trend', label: 'Trend', icon: TrendingUp },
  { value: 'progress', label: 'Progress', icon: Gauge },
  { value: 'exception', label: 'Alert', icon: AlertTriangle },
  { value: 'bar', label: 'Bar', icon: BarChartHorizontal },
  { value: 'column', label: 'Column', icon: ChartColumn },
  { value: 'line', label: 'Line', icon: LineChart },
  { value: 'area', label: 'Area', icon: AreaChart },
  { value: 'donut', label: 'Donut', icon: CircleDot },
  { value: 'pie', label: 'Pie', icon: PieChart },
  { value: 'table', label: 'Table', icon: Table2 },
  { value: 'aging', label: 'Aging', icon: CalendarClock },
];

export function chartTypeMeta(value) {
  return CHART_TYPES.find((t) => t.value === value) || { value, label: String(value || '').replaceAll('_', ' '), icon: Hash };
}

/** Dashboard-wide chart settings ({ palette, showValues }) shared with every widget on the grid. */
export const DashboardChartContext = createContext({});
export function useDashboardCharts() {
  return useContext(DashboardChartContext) || {};
}
