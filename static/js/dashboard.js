(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const dashboard = document.querySelector('.admin-dashboard[data-dashboard-data]');
    if (!dashboard) return;

    const chartData = JSON.parse(dashboard.dataset.dashboardData);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const numberFormatter = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });

    document.querySelectorAll('[data-count-up]').forEach(function (element) {
      const target = Number(element.dataset.countValue);
      if (!Number.isFinite(target)) return;

      const formatValue = function (value) {
        const formatted = numberFormatter.format(Math.round(value));
        return element.hasAttribute('data-count-currency') ? 'Rs. ' + formatted : formatted;
      };
      if (reducedMotion) {
        element.textContent = formatValue(target);
        return;
      }

      const duration = 800;
      const startTime = performance.now();
      const animate = function (now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        element.textContent = formatValue(target * easedProgress);
        if (progress < 1) window.requestAnimationFrame(animate);
      };
      window.requestAnimationFrame(animate);
    });

    const visitCanvas = document.getElementById('patient-visits-chart');
    const occupancyCanvas = document.getElementById('bed-occupancy-chart');
    if (!window.Chart) {
      document.querySelectorAll('[data-chart-error]').forEach(function (notice) {
        notice.hidden = false;
      });
      if (visitCanvas) visitCanvas.hidden = true;
      if (occupancyCanvas) occupancyCanvas.hidden = true;
      return;
    }

    const styles = getComputedStyle(document.documentElement);
    const token = function (name, fallback) {
      return styles.getPropertyValue(name).trim() || fallback;
    };
    const textColor = token('--color-text-muted', '#64748b');
    const borderColor = token('--color-border', '#e2e8f0');
    const primaryColor = token('--color-primary', '#1e3a8a');
    const secondaryColor = token('--color-secondary', '#0ea5e9');
    const successColor = token('--color-success', '#10b981');

    if (visitCanvas) {
      new window.Chart(visitCanvas, {
        type: 'line',
        data: {
          labels: chartData.visit_labels,
          datasets: [{
            label: 'Recorded visits',
            data: chartData.visit_counts,
            borderColor: secondaryColor,
            backgroundColor: 'rgba(14, 165, 233, 0.12)',
            pointBackgroundColor: secondaryColor,
            pointBorderColor: token('--color-surface', '#ffffff'),
            pointBorderWidth: 3,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 3,
            fill: true,
            tension: 0.38
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { intersect: false, mode: 'index' },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: token('--color-surface-raised', '#ffffff'),
              titleColor: token('--color-text', '#1e293b'),
              bodyColor: token('--color-text', '#1e293b'),
              borderColor: borderColor,
              borderWidth: 1,
              padding: 11
            }
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: textColor, font: { family: 'Inter', size: 11 } }
            },
            y: {
              beginAtZero: true,
              ticks: { precision: 0, color: textColor, font: { family: 'Inter', size: 11 } },
              grid: { color: borderColor, drawTicks: false },
              border: { display: false }
            }
          }
        }
      });
    }

    if (occupancyCanvas) {
      new window.Chart(occupancyCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Occupied', 'Available', 'Other status'],
          datasets: [{
            data: chartData.room_counts,
            backgroundColor: [primaryColor, successColor, '#94a3b8'],
            borderColor: token('--color-surface', '#ffffff'),
            borderWidth: 4,
            hoverOffset: 5
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '76%',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: token('--color-surface-raised', '#ffffff'),
              titleColor: token('--color-text', '#1e293b'),
              bodyColor: token('--color-text', '#1e293b'),
              borderColor: borderColor,
              borderWidth: 1,
              padding: 11
            }
          }
        }
      });
    }
  });
}());
