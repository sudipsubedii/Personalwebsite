/* Independent, delegated controller for the Research / Projects tabs.
   Kept separate from the site's general-purpose main.js so unrelated scripts
   cannot prevent this small interaction from initializing. */
(function () {
    'use strict';

    function initializeWorkSwitcher() {
        const switcher = document.querySelector('.work-switcher');
        const panelDeck = document.querySelector('.work-panels');
        const workSection = document.getElementById('research');
        const tabs = Array.from(document.querySelectorAll('.work-switcher [data-work-tab]'));
        const panels = Array.from(document.querySelectorAll('.work-panels [data-work-panel]'));

        if (!switcher || !panelDeck || !workSection || tabs.length !== 2 || panels.length !== 2) {
            return;
        }

        const allowed = new Set(['research', 'projects']);

        function activate(panelName, options = {}) {
            if (!allowed.has(panelName)) return;
            const activePanel = panels.find(panel => panel.dataset.workPanel === panelName);
            if (!activePanel) return;

            panelDeck.dataset.activePanel = panelName;

            tabs.forEach(tab => {
                const active = tab.dataset.workTab === panelName;
                tab.classList.toggle('is-active', active);
                tab.setAttribute('aria-selected', active ? 'true' : 'false');
                tab.setAttribute('tabindex', active ? '0' : '-1');
            });

            panels.forEach(panel => {
                const active = panel === activePanel;
                panel.classList.toggle('is-active', active);
                panel.setAttribute('aria-hidden', active ? 'false' : 'true');
                if (active) {
                    panel.removeAttribute('inert');
                } else {
                    panel.setAttribute('inert', '');
                }
            });

            const projectsNav = document.querySelector('.nav__link[href="#projects"]');
            if (projectsNav) {
                // Both tabs share one header item. Keep a separate class so the
                // general page scroll-spy cannot accidentally remove this highlight.
                projectsNav.classList.add('work-nav-active');
                projectsNav.setAttribute('aria-current', 'location');
            }

            if (options.focus) {
                const activeTab = tabs.find(tab => tab.dataset.workTab === panelName);
                if (activeTab) activeTab.focus();
            }
        }

        // Capture at document level: this catches the real button click even if
        // another page script has installed listeners on an ancestor or sibling.
        document.addEventListener('click', function (event) {
            const clickedTab = event.target && event.target.closest
                ? event.target.closest('.work-switcher [data-work-tab]')
                : null;

            if (clickedTab && switcher.contains(clickedTab)) {
                event.preventDefault();
                activate(clickedTab.dataset.workTab);
                return;
            }

            const navLink = event.target && event.target.closest
                ? event.target.closest('a[href="#projects"], a[href="#research"]')
                : null;

            if (navLink) {
                event.preventDefault();
                const selected = navLink.getAttribute('href') === '#projects' ? 'projects' : 'research';
                activate(selected);
                workSection.scrollIntoView({
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                    block: 'start'
                });
            }
        }, true);

        tabs.forEach((tab, index) => {
            tab.addEventListener('keydown', function (event) {
                let nextIndex = index;
                if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                    nextIndex = (index + 1) % tabs.length;
                } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                    nextIndex = (index - 1 + tabs.length) % tabs.length;
                } else if (event.key === 'Home') {
                    nextIndex = 0;
                } else if (event.key === 'End') {
                    nextIndex = tabs.length - 1;
                } else {
                    return;
                }

                event.preventDefault();
                activate(tabs[nextIndex].dataset.workTab, { focus: true });
            });
        });

        const projectsNav = document.querySelector('.nav__link[href="#projects"]');
        const syncHeaderHighlight = function () {
            if (!projectsNav) return;
            const bounds = workSection.getBoundingClientRect();
            const header = document.getElementById('header');
            const headerHeight = header ? header.getBoundingClientRect().height : 0;
            const sectionVisible = bounds.bottom > headerHeight && bounds.top < window.innerHeight;
            projectsNav.classList.toggle('work-nav-active', sectionVisible);
            if (sectionVisible) projectsNav.setAttribute('aria-current', 'location');
            else projectsNav.removeAttribute('aria-current');
        };

        // Keep the one Projects header label highlighted while either panel is visible.
        window.addEventListener('scroll', syncHeaderHighlight, { passive: true });
        window.addEventListener('resize', syncHeaderHighlight);
        syncHeaderHighlight();

        const initialPanel = window.location.hash === '#projects' ? 'projects' : 'research';
        activate(initialPanel);
        syncHeaderHighlight();

        window.addEventListener('hashchange', function () {
            if (window.location.hash === '#projects') {
                activate('projects');
            } else if (window.location.hash === '#research') {
                activate('research');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeWorkSwitcher, { once: true });
    } else {
        initializeWorkSwitcher();
    }
})();
