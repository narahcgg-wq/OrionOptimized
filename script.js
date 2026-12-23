'use strict';

(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.main-nav');
  const navLinks = [...document.querySelectorAll('.main-nav a')];

  function closeMenu() {
    if (!menuButton || !navigation) return;

    navigation.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
  }

  // Mobile navigation
  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const opened = navigation.classList.toggle('open');

      menuButton.setAttribute('aria-expanded', String(opened));
      menuButton.setAttribute(
        'aria-label',
        opened ? 'Close menu' : 'Open menu'
      );
    });

    navLinks.forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', event => {
      if (!event.target.closest('.site-header')) {
        closeMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 650) {
        closeMenu();
      }
    });
  }

  // Active navigation highlight
  if ('IntersectionObserver' in window && navLinks.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        const matchingLink = navLinks.find(
          link => link.hash === `#${entry.target.id}`
        );

        if (!matchingLink) return;

        navLinks.forEach(link => {
          link.classList.toggle('active', link === matchingLink);
        });
      });
    }, {
      rootMargin: '-28% 0px -62% 0px',
      threshold: 0
    });

    document.querySelectorAll('main section[id]').forEach(section => {
      observer.observe(section);
    });
  }

  // Interactive product preview.
  // This is a visual demo only. It never changes the visitor's PC.
  const previewData = {
    overview: {
      kicker: 'WELCOME BACK',
      title: 'System overview',
      description: 'Your Windows setup, at a glance.',
      content: `
        <div class="demo-info-card">
          <small>DEVICE</small>
          <strong>Your PC</strong>
          <span>System information preview</span>
        </div>

        <div class="demo-info-card">
          <small>TOOLS</small>
          <strong>In one place</strong>
          <span>A clearer way to navigate</span>
        </div>

        <div class="demo-wide-card">
          <div>
            <small>ORION STATUS</small>
            <strong>Under development</strong>
          </div>
          <span class="status-pill">CONCEPT UI</span>
        </div>
      `
    },

    cleanup: {
      kicker: 'MAINTENANCE',
      title: 'Cleanup tools',
      description: 'Review before you remove. Stay in control.',
      content: `
        <div class="demo-info-card">
          <small>SCAN</small>
          <strong>Review files</strong>
          <span>Find temporary data</span>
        </div>

        <div class="demo-info-card">
          <small>ACTION</small>
          <strong>Your choice</strong>
          <span>No silent cleanup</span>
        </div>

        <div class="demo-wide-card">
          <div>
            <small>SAFETY FIRST</small>
            <strong>Nothing is deleted in this preview</strong>
          </div>
          <span class="status-pill">DEMO ONLY</span>
        </div>
      `
    },

    settings: {
      kicker: 'CONFIGURATION',
      title: 'System controls',
      description: 'Clear settings. Clear explanations.',
      content: `
        <div class="demo-info-card">
          <small>CONTROL</small>
          <strong>Understand it</strong>
          <span>Know what a setting does</span>
        </div>

        <div class="demo-info-card">
          <small>ACCESS</small>
          <strong>One workspace</strong>
          <span>Find supported options</span>
        </div>

        <div class="demo-wide-card">
          <div>
            <small>USER CONTROL</small>
            <strong>You decide what changes</strong>
          </div>
          <span class="status-pill">CONCEPT UI</span>
        </div>
      `
    }
  };

  const tabs = [...document.querySelectorAll('.demo-tab')];
  const sideItems = [...document.querySelectorAll('.sidebar-item')];

  const kicker = document.querySelector('#screen-kicker');
  const title = document.querySelector('#screen-title');
  const description = document.querySelector('#screen-desc');
  const content = document.querySelector('#screen-content');

  function setPreview(view) {
    const data = previewData[view];

    if (!data || !kicker || !title || !description || !content) {
      return;
    }

    kicker.textContent = data.kicker;
    title.innerHTML = `${data.title}<span>.</span>`;
    description.textContent = data.description;
    content.innerHTML = data.content;

    tabs.forEach(tab => {
      const active = tab.dataset.view === view;

      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    sideItems.forEach(item => {
      item.classList.toggle('selected', item.dataset.side === view);
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      setPreview(tab.dataset.view);
    });
  });

  sideItems.forEach(item => {
    item.addEventListener('click', () => {
      setPreview(item.dataset.side);
    });
  });

  // Scroll reveal animations
  const revealItems = document.querySelectorAll('.reveal');

  if (
    'IntersectionObserver' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12
      }
    );

    revealItems.forEach(item => {
      revealObserver.observe(item);
    });
  } else {
    revealItems.forEach(item => {
      item.classList.add('visible');
    });
  }
})();
