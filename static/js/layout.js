(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    if (window.lucide) {
      window.lucide.createIcons();
    }

    const sidebar = document.querySelector('.sidebar');
    const menuButton = document.querySelector('[data-sidebar-open]');
    const closeButton = document.querySelector('[data-sidebar-close]');
    const collapseButton = document.querySelector('[data-sidebar-collapse]');
    const closeSidebar = function () {
      document.body.classList.remove('sidebar-open');
      if (menuButton) {
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open navigation');
      }
    };

    if (menuButton && sidebar) {
      menuButton.addEventListener('click', function () {
        const isOpen = document.body.classList.toggle('sidebar-open');
        menuButton.setAttribute('aria-expanded', String(isOpen));
        menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
        if (isOpen) {
          const firstLink = sidebar.querySelector('.nav-link:not([hidden])');
          if (firstLink) firstLink.focus();
        }
      });

      if (closeButton) closeButton.addEventListener('click', closeSidebar);
      sidebar.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', closeSidebar);
      });
    }

    if (collapseButton) {
      const collapsed = localStorage.getItem('hms-sidebar-collapsed') === 'true';
      document.body.classList.toggle('sidebar-collapsed', collapsed);
      collapseButton.setAttribute('aria-pressed', String(collapsed));
      collapseButton.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      collapseButton.setAttribute('title', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      collapseButton.innerHTML = '<i data-lucide="' + (collapsed ? 'panel-left-open' : 'panel-left-close') + '" aria-hidden="true"></i>';

      collapseButton.addEventListener('click', function () {
        const isCollapsed = document.body.classList.toggle('sidebar-collapsed');
        localStorage.setItem('hms-sidebar-collapsed', String(isCollapsed));
        collapseButton.setAttribute('aria-pressed', String(isCollapsed));
        collapseButton.setAttribute('aria-label', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
        collapseButton.setAttribute('title', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
        collapseButton.innerHTML = '<i data-lucide="' + (isCollapsed ? 'panel-left-open' : 'panel-left-close') + '" aria-hidden="true"></i>';
        if (window.lucide) window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
      });
    }

    const themeButton = document.querySelector('[data-theme-toggle]');
    const root = document.documentElement;
    const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const savedTheme = localStorage.getItem('hms-theme');
    const setTheme = function (theme) {
      const isDark = theme === 'dark';
      root.dataset.theme = isDark ? 'dark' : 'light';
      if (themeButton) {
        themeButton.setAttribute('aria-pressed', String(isDark));
        themeButton.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        themeButton.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        themeButton.innerHTML = '<i data-lucide="' + (isDark ? 'sun' : 'moon') + '" aria-hidden="true"></i>';
        if (window.lucide) window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
      }
    };
    setTheme(savedTheme || (systemPrefersDark ? 'dark' : 'light'));
    if (themeButton) {
      themeButton.addEventListener('click', function () {
        const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('hms-theme', nextTheme);
        setTheme(nextTheme);
      });
    }

    document.querySelectorAll('[data-toast]').forEach(function (toast) {
      const dismiss = function () {
        toast.classList.add('toast-dismiss');
        window.setTimeout(function () { toast.remove(); }, 220);
      };
      const close = toast.querySelector('[data-toast-close]');
      if (close) close.addEventListener('click', dismiss);
      window.setTimeout(dismiss, 5000);
    });

    const userMenu = document.querySelector('[data-user-menu]');
    const userMenuToggle = document.querySelector('[data-user-menu-toggle]');
    const userMenuDropdown = document.getElementById('user-menu-dropdown');
    const closeUserMenu = function (restoreFocus) {
      if (!userMenuToggle || !userMenuDropdown) return;
      userMenuDropdown.hidden = true;
      userMenuToggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus) userMenuToggle.focus();
    };
    if (userMenuToggle && userMenuDropdown) {
      userMenuToggle.addEventListener('click', function () {
        const isOpen = userMenuDropdown.hidden;
        userMenuDropdown.hidden = !isOpen;
        userMenuToggle.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) {
          const firstItem = userMenuDropdown.querySelector('[role="menuitem"]');
          if (firstItem) firstItem.focus();
        }
      });
      userMenuDropdown.addEventListener('keydown', function (event) {
        const items = Array.from(userMenuDropdown.querySelectorAll('[role="menuitem"]'));
        const activeIndex = items.indexOf(document.activeElement);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const direction = event.key === 'ArrowDown' ? 1 : -1;
          items[(activeIndex + direction + items.length) % items.length].focus();
        } else if (event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          items[event.key === 'Home' ? 0 : items.length - 1].focus();
        } else if (event.key === 'Escape') {
          closeUserMenu(true);
        }
      });
      document.addEventListener('click', function (event) {
        if (userMenu && !userMenu.contains(event.target)) closeUserMenu(false);
      });
    }

    const workspaceSearch = document.querySelector('[data-workspace-search]');
    if (workspaceSearch && sidebar) {
      const navLinks = Array.from(sidebar.querySelectorAll('.nav-link'));
      const sectionLabels = Array.from(sidebar.querySelectorAll('.nav-section-label'));
      const emptyMessage = sidebar.querySelector('[data-sidebar-search-empty]');
      const updateNavigationSearch = function () {
        const query = workspaceSearch.value.trim().toLocaleLowerCase();
        let visibleCount = 0;
        navLinks.forEach(function (link) {
          const matches = !query || link.textContent.trim().toLocaleLowerCase().includes(query);
          link.hidden = !matches;
          if (matches) visibleCount += 1;
        });
        sectionLabels.forEach(function (label) {
          let next = label.nextElementSibling;
          let hasVisibleLink = false;
          while (next && !next.classList.contains('nav-section-label')) {
            if (next.matches('.nav-link') && !next.hidden) hasVisibleLink = true;
            next = next.nextElementSibling;
          }
          label.hidden = Boolean(query) && !hasVisibleLink;
        });
        if (emptyMessage) emptyMessage.hidden = !query || visibleCount > 0;
      };
      workspaceSearch.addEventListener('input', updateNavigationSearch);
      workspaceSearch.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' && workspaceSearch.value.trim()) {
          const firstVisibleLink = navLinks.find(function (link) { return !link.hidden; });
          if (firstVisibleLink) window.location.assign(firstVisibleLink.href);
        } else if (event.key === 'Escape') {
          workspaceSearch.value = '';
          updateNavigationSearch();
          workspaceSearch.blur();
        }
      });
      document.addEventListener('keydown', function (event) {
        if ((event.key === '/' || (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)))
          && !event.altKey && !event.shiftKey
          && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)
          && !document.activeElement.isContentEditable) {
          event.preventDefault();
          workspaceSearch.focus();
        }
      });
    }

    const dialog = document.querySelector('[data-confirm-dialog]');
    const message = document.getElementById('confirm-message');
    let pendingForm = null;
    let previousFocus = null;
    document.addEventListener('submit', function (event) {
      const form = event.target;
      if (form instanceof HTMLFormElement && form.dataset.confirm && !form.dataset.confirmed) {
        event.preventDefault();
        pendingForm = form;
        previousFocus = document.activeElement;
        message.textContent = form.dataset.confirm;
        dialog.hidden = false;
        dialog.querySelector('[data-confirm-cancel]').focus();
      }
    });

    if (dialog) {
      const cancel = function () {
        dialog.hidden = true;
        pendingForm = null;
        if (previousFocus) previousFocus.focus();
      };
      dialog.querySelector('[data-confirm-cancel]').addEventListener('click', cancel);
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) cancel();
      });
      dialog.querySelector('[data-confirm-accept]').addEventListener('click', function () {
        if (pendingForm) {
          pendingForm.dataset.confirmed = 'true';
          pendingForm.requestSubmit();
        }
        dialog.hidden = true;
      });
    }

    document.querySelectorAll('form[data-loading]').forEach(function (form) {
      form.addEventListener('submit', function () {
        const submit = form.querySelector('button[type="submit"]');
        if (submit && form.reportValidity()) {
          submit.disabled = true;
          const spinner = submit.querySelector('.spinner');
          if (spinner) spinner.hidden = false;
          else submit.insertAdjacentHTML('afterbegin', '<span class="spinner" aria-hidden="true"></span>');
        }
      });
    });

    document.querySelectorAll('[data-table-search]').forEach(function (input) {
      input.addEventListener('input', function () {
        const table = document.querySelector(input.dataset.tableSearch);
        if (!table) return;
        const query = input.value.toLocaleLowerCase();
        table.querySelectorAll('tbody tr').forEach(function (row) {
          row.hidden = !row.textContent.toLocaleLowerCase().includes(query);
        });
      });
    });

    document.querySelectorAll('[data-modal-open]').forEach(function (button) {
      button.addEventListener('click', function () {
        const modal = document.querySelector(button.dataset.modalOpen);
        if (modal) {
          closeUserMenu(false);
          modal.hidden = false;
          const firstField = modal.querySelector('input, select, textarea, button');
          if (firstField) firstField.focus();
        }
      });
    });
    document.querySelectorAll('[data-modal-close]').forEach(function (button) {
      button.addEventListener('click', function () {
        const modal = button.closest('[data-modal]');
        if (modal) modal.hidden = true;
      });
    });
    document.querySelectorAll('[data-modal]').forEach(function (modal) {
      modal.addEventListener('click', function (event) {
        if (event.target === modal) modal.hidden = true;
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        closeSidebar();
        closeUserMenu(false);
        document.querySelectorAll('[data-modal]:not([hidden])').forEach(function (modal) {
          modal.hidden = true;
        });
      }
    });
  });
}());
