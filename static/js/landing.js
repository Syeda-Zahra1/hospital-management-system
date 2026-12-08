(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const menuButton = document.querySelector('[data-landing-menu]');
    const navigation = document.getElementById('landing-nav');

    if (menuButton && navigation) {
      const closeMenu = function (restoreFocus) {
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open navigation');
        navigation.classList.remove('is-open');
        if (restoreFocus) menuButton.focus();
      };

      menuButton.addEventListener('click', function () {
        const isOpen = menuButton.getAttribute('aria-expanded') !== 'true';
        menuButton.setAttribute('aria-expanded', String(isOpen));
        menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
        navigation.classList.toggle('is-open', isOpen);
        if (isOpen) {
          const firstLink = navigation.querySelector('a');
          if (firstLink) firstLink.focus();
        }
      });

      navigation.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () { closeMenu(false); });
      });

      document.addEventListener('click', function (event) {
        if (!navigation.contains(event.target) && !menuButton.contains(event.target)) {
          closeMenu(false);
        }
      });

      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
          closeMenu(true);
        }
      });
    }

    const counters = Array.from(document.querySelectorAll('[data-counter-value]'));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animateCounter = function (element) {
      const target = Number(element.dataset.counterValue);
      if (!Number.isFinite(target)) return;
      const suffix = element.dataset.counterSuffix || '';
      if (reducedMotion) {
        element.textContent = String(target) + suffix;
        return;
      }

      const start = performance.now();
      const duration = 1000;
      const tick = function (now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = String(Math.round(target * eased)) + suffix;
        if (progress < 1) window.requestAnimationFrame(tick);
      };
      window.requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window && !reducedMotion) {
      const counterObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.55 });
      counters.forEach(function (counter) { counterObserver.observe(counter); });

      const revealTargets = document.querySelectorAll(
        '.landing-stats, .landing-section__heading, .feature-card, .workflow-step, .demo-account-card, .demo-disabled, .technology-section, .landing-cta'
      );
      const revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      revealTargets.forEach(function (element) {
        element.classList.add('js-reveal');
        revealObserver.observe(element);
      });
    } else {
      counters.forEach(animateCounter);
    }
  });
}());
