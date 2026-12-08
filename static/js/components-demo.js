(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const table = document.getElementById('componentTable');
    const search = document.getElementById('componentTableSearch');
    const pageSizeSelect = document.getElementById('componentPageSize');
    const tableWrap = document.getElementById('componentTableWrap');
    const emptyState = document.getElementById('componentTableEmpty');
    const summary = document.getElementById('componentTableSummary');
    const previousPage = document.querySelector('[data-page-prev]');
    const nextPage = document.querySelector('[data-page-next]');
    let rows = [];
    let page = 1;
    let sortKey = '';
    let sortDirection = 1;

    if (table) {
      const body = table.tBodies[0];
      rows = Array.from(body.rows);
      const sortHeaders = Array.from(table.querySelectorAll('thead th[data-sort-key]'));

      function renderTable() {
        const query = search.value.trim().toLocaleLowerCase();
        const pageSize = Number(pageSizeSelect.value);
        const filteredRows = rows.filter(function (row) {
          return row.textContent.toLocaleLowerCase().includes(query);
        });

        if (sortKey) {
          const columnIndex = sortHeaders.findIndex(function (header) {
            return header.dataset.sortKey === sortKey;
          });
          filteredRows.sort(function (left, right) {
            const leftCell = left.cells[columnIndex];
            const rightCell = right.cells[columnIndex];
            const leftValue = leftCell.dataset.sortValue || leftCell.textContent.trim();
            const rightValue = rightCell.dataset.sortValue || rightCell.textContent.trim();
            return leftValue.localeCompare(rightValue, undefined, { numeric: true, sensitivity: 'base' }) * sortDirection;
          });
        }

        const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
        page = Math.min(page, pageCount);
        const start = (page - 1) * pageSize;
        const visibleRows = filteredRows.slice(start, start + pageSize);
        body.replaceChildren.apply(body, visibleRows);
        tableWrap.hidden = filteredRows.length === 0;
        emptyState.hidden = filteredRows.length !== 0;
        previousPage.disabled = page <= 1 || filteredRows.length === 0;
        nextPage.disabled = page >= pageCount || filteredRows.length === 0;
        summary.textContent = filteredRows.length
          ? 'Showing ' + (start + 1) + '–' + (start + visibleRows.length) + ' of ' + filteredRows.length + ' team members'
          : 'No team members match this search';

        sortHeaders.forEach(function (header) {
          header.setAttribute(
            'aria-sort',
            header.dataset.sortKey === sortKey
              ? (sortDirection === 1 ? 'ascending' : 'descending')
              : 'none'
          );
        });
      }

      search.addEventListener('input', function () {
        page = 1;
        renderTable();
      });
      pageSizeSelect.addEventListener('change', function () {
        page = 1;
        renderTable();
      });
      table.querySelectorAll('button[data-sort-key]').forEach(function (button) {
        button.addEventListener('click', function () {
          if (sortKey === button.dataset.sortKey) sortDirection *= -1;
          else {
            sortKey = button.dataset.sortKey;
            sortDirection = 1;
          }
          renderTable();
        });
      });
      previousPage.addEventListener('click', function () {
        page -= 1;
        renderTable();
      });
      nextPage.addEventListener('click', function () {
        page += 1;
        renderTable();
      });
      renderTable();
    }

    function showToast(type, text) {
      const region = document.getElementById('componentToastRegion');
      const toast = document.createElement('div');
      const content = document.createElement('span');
      const close = document.createElement('button');
      toast.className = 'flash flash-' + type;
      toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
      content.textContent = text;
      close.className = 'toast-close';
      close.type = 'button';
      close.setAttribute('aria-label', 'Dismiss notification');
      close.textContent = '×';
      toast.append(content, close);

      function dismiss() {
        toast.classList.add('toast-dismiss');
        window.setTimeout(function () { toast.remove(); }, 220);
      }

      close.addEventListener('click', dismiss);
      region.appendChild(toast);
      window.setTimeout(dismiss, 5000);
    }

    const componentModal = document.getElementById('componentPreviewModal');
    let modalTrigger = null;
    if (componentModal) {
      document.addEventListener('click', function (event) {
        const target = event.target instanceof Element ? event.target.closest('[data-modal-open="#componentPreviewModal"]') : null;
        if (target) modalTrigger = target;
        if (!componentModal.hidden && !target) return;
        if (modalTrigger && componentModal.hidden) {
          modalTrigger.focus();
          modalTrigger = null;
        }
      });

      componentModal.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          componentModal.hidden = true;
          if (modalTrigger) modalTrigger.focus();
          modalTrigger = null;
          return;
        }
        if (event.key !== 'Tab') return;

        const focusable = Array.from(componentModal.querySelectorAll(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        )).filter(function (element) {
          return element.offsetParent !== null;
        });
        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
    }

    document.querySelectorAll('[data-toast-demo]').forEach(function (button) {
      button.addEventListener('click', function () {
        const type = button.dataset.toastDemo;
        const messages = {
          success: 'Your changes have been saved.',
          info: 'This is an informational notification.',
          error: 'The example action could not be completed.'
        };
        showToast(type, messages[type]);
      });
    });

    const form = document.getElementById('componentDemoForm');
    if (form) {
      form.querySelectorAll('[data-validation-field]').forEach(function (field) {
        const hint = document.getElementById(field.getAttribute('aria-describedby'));
        const defaultHint = hint.textContent;

        function updateValidation() {
          const isValid = field.checkValidity();
          const hasValue = field.value.trim().length > 0;
          field.classList.toggle('is-invalid', !isValid);
          field.classList.toggle('is-valid', isValid && hasValue);
          field.setAttribute('aria-invalid', String(!isValid));
          hint.classList.toggle('is-error', !isValid);
          hint.classList.toggle('is-success', isValid && hasValue);
          hint.textContent = !isValid
            ? (field.validity.typeMismatch ? 'Enter a valid email address.' : field.validationMessage)
            : (hasValue ? 'Looks good.' : defaultHint);
        }

        field.addEventListener('blur', updateValidation);
        field.addEventListener('input', function () {
          if (field.hasAttribute('aria-invalid')) updateValidation();
        });
      });

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        if (!form.reportValidity()) return;
        showToast('success', 'The example form passed validation.');
        form.reset();
        form.querySelectorAll('[data-validation-field]').forEach(function (field) {
          field.classList.remove('is-valid', 'is-invalid');
          field.removeAttribute('aria-invalid');
          const hint = document.getElementById(field.getAttribute('aria-describedby'));
          hint.classList.remove('is-error', 'is-success');
          hint.textContent = hint.id === 'componentNameHint'
            ? 'Enter at least two characters.'
            : 'Use a valid email address format.';
        });
      });

      form.addEventListener('reset', function () {
        window.setTimeout(function () {
          form.querySelectorAll('[data-validation-field]').forEach(function (field) {
            field.classList.remove('is-valid', 'is-invalid');
            field.removeAttribute('aria-invalid');
            const hint = document.getElementById(field.getAttribute('aria-describedby'));
            hint.classList.remove('is-error', 'is-success');
            hint.textContent = hint.id === 'componentNameHint'
              ? 'Enter at least two characters.'
              : 'Use a valid email address format.';
          });
        });
      });
    }
  });
})();
