// Lightweight, dependency-free charts rendered as inline SVG/CSS. They stay
// crisp at any width, inherit theme colours and need no network connection.

import { escapeHtml, fmtMoney, fmtNumber } from './utils.js';

export const CHART_COLORS = ['#059669', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899', '#14B8A6'];

export function donutChart(items, { centerValue = '', centerLabel = '' } = {}) {
  const data = items.filter((item) => item.value > 0);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let consumed = 0;

  const segments = data.map((item, index) => {
    const length = total ? (item.value / total) * circumference : 0;
    const circle = `<circle class="donut-segment" cx="70" cy="70" r="${radius}" fill="none"
      stroke="${item.color || CHART_COLORS[index % CHART_COLORS.length]}" stroke-width="18"
      stroke-dasharray="${length.toFixed(2)} ${(circumference - length).toFixed(2)}"
      stroke-dashoffset="${(-consumed).toFixed(2)}" transform="rotate(-90 70 70)">
      <title>${escapeHtml(item.label)}: ${fmtNumber(item.value)}</title></circle>`;
    consumed += length;
    return circle;
  }).join('');

  return `<div class="donut-wrap">
    <div class="donut-figure">
      <svg viewBox="0 0 140 140" role="img" aria-label="Distribution chart">
        <circle cx="70" cy="70" r="${radius}" fill="none" stroke="var(--chart-track)" stroke-width="18" />
        ${segments || ''}
        <text x="70" y="66" text-anchor="middle" class="donut-value">${escapeHtml(centerValue)}</text>
        <text x="70" y="86" text-anchor="middle" class="donut-label">${escapeHtml(centerLabel)}</text>
      </svg>
    </div>
    <ul class="chart-legend">
      ${data.length ? data.map((item, index) => `<li>
        <span class="legend-dot" style="background:${item.color || CHART_COLORS[index % CHART_COLORS.length]}"></span>
        <span class="legend-name">${escapeHtml(item.label)}</span>
        <strong>${fmtNumber(item.value)}</strong>
      </li>`).join('') : '<li class="legend-empty">No data available</li>'}
    </ul>
  </div>`;
}

export function barChart(items, { formatter = fmtNumber } = {}) {
  const max = Math.max(1, ...items.map((item) => Number(item.value) || 0));
  return `<div class="bar-chart">
    ${items.length ? items.map((item, index) => `<div class="bar-row">
      <span class="bar-label" title="${escapeHtml(item.label)}">${escapeHtml(item.label)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${((item.value / max) * 100).toFixed(1)}%;background:${item.color || CHART_COLORS[index % CHART_COLORS.length]}" title="${escapeHtml(item.label)}: ${escapeHtml(formatter(item.value))}"></div></div>
      <strong class="bar-value">${escapeHtml(formatter(item.value))}</strong>
    </div>`).join('') : '<p class="muted">No data available</p>'}
  </div>`;
}

export function columnChart(items, { formatter = fmtMoney } = {}) {
  const max = Math.max(1, ...items.map((item) => Number(item.value) || 0));
  return `<div class="column-chart" role="img" aria-label="Premium collected by month">
    ${items.map((item) => `<div class="column-item">
      <div class="column-value">${item.value > 0 ? escapeHtml(formatter(item.value)) : ''}</div>
      <div class="column-bar-wrap"><div class="column-bar" style="height:${Math.max(item.value > 0 ? 6 : 0, (item.value / max) * 100).toFixed(1)}%" title="${escapeHtml(item.label)}: ${escapeHtml(formatter(item.value))}"></div></div>
      <span class="column-label">${escapeHtml(item.label)}</span>
    </div>`).join('')}
  </div>`;
}
