import React from 'react';
import { MetricWidget } from './MetricWidget.jsx';
import { dashboardTypographyStyle } from '../styles/typography.js';
import { DashboardChartContext } from './chartStyles.js';

const ROW_HEIGHT = 88;

export function DashboardDisplayGrid({ widgets = [], filters = {}, compact = false, typography = null, charts = null }) {
  const maxRow = Math.max(2, ...widgets.map((widget, index) => {
    const p = { x: (index * 4) % 12, y: Math.floor(index / 3) * 3, w: 4, h: 3, ...(widget.position_json || widget.position || {}) };
    return Number(p.y || 0) + Number(p.h || 3);
  }));
  if (!widgets.length) return null;
  return (
    <DashboardChartContext.Provider value={charts || {}}>
    <div
      className="dash-typography grid grid-cols-12 gap-3"
      style={{ ...dashboardTypographyStyle(typography || {}), gridAutoRows: `${ROW_HEIGHT}px`, minHeight: compact ? undefined : `${maxRow * ROW_HEIGHT}px` }}
    >
      {widgets.map((widget, index) => {
        const p = { x: (index * 4) % 12, y: Math.floor(index / 3) * 3, w: 4, h: 3, ...(widget.position_json || widget.position || {}) };
        const x = Math.max(0, Math.min(11, Number(p.x) || 0));
        const w = Math.max(2, Math.min(12 - x, Number(p.w) || 4));
        const y = Math.max(0, Number(p.y) || 0);
        const h = Math.max(2, Number(p.h) || 3);
        return (
          <div
            key={widget.id || `${widget.metric_key || widget.metricKey}-${index}`}
            className="min-w-0"
            style={{ gridColumn: `${x + 1} / span ${w}`, gridRow: `${y + 1} / span ${h}` }}
          >
            <MetricWidget widget={widget} globalFilters={filters} />
          </div>
        );
      })}
    </div>
    </DashboardChartContext.Provider>
  );
}
