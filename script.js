// Theme
const html = document.documentElement;
const saved = localStorage.getItem('theme');
const themeMetas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
const THEME_COLORS = { dark: '#08080e', light: '#eef7ff' };

function setThemeColor(theme) {
  const color = THEME_COLORS[theme] || THEME_COLORS.dark;
  themeMetas.forEach((meta) => { meta.content = color; });
}

const initialTheme = saved === 'light' || saved === 'dark' ? saved : 'dark';
html.dataset.theme = initialTheme;
setThemeColor(initialTheme);

function semverCompare(a, b) {
  const aParts = a.replace(/^v/, '').split('.').map(Number);
  const bParts = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((aParts[i] || 0) > (bParts[i] || 0)) return 1;
    if ((aParts[i] || 0) < (bParts[i] || 0)) return -1;
  }
  return 0;
}

document.addEventListener('DOMContentLoaded', () => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.fade-in').forEach((el) => observer.observe(el));

  // Hero desktop tilt (React Bits-inspired interaction)
  const heroDesktop = document.getElementById('heroDesktop');
  if (heroDesktop) {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (canHover && !reduceMotion) {
      let raf = 0;
      const onMove = (event) => {
        if (raf) return;
        raf = window.requestAnimationFrame(() => {
          raf = 0;
          const rect = heroDesktop.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          const y = (event.clientY - rect.top) / rect.height;
          const mx = Math.max(-1, Math.min(1, (x - 0.5) * 2));
          const my = Math.max(-1, Math.min(1, (y - 0.5) * 2));
          heroDesktop.style.setProperty('--mx', mx.toFixed(3));
          heroDesktop.style.setProperty('--my', my.toFixed(3));
        });
      };

      const onLeave = () => {
        if (raf) {
          window.cancelAnimationFrame(raf);
          raf = 0;
        }
        heroDesktop.style.setProperty('--mx', '0');
        heroDesktop.style.setProperty('--my', '0');
      };

      heroDesktop.addEventListener('pointermove', onMove);
      heroDesktop.addEventListener('pointerleave', onLeave);
    }
  }

  // Hero metric counters (CPU/RAM numbers follow the bars)
  const metricCounters = [
    { el: document.querySelector('[data-count="cpu"]'), min: 18, max: 62, duration: 8000, delay: 0 },
    { el: document.querySelector('[data-count="ram"]'), min: 14, max: 46, duration: 10000, delay: 800 },
  ];
  const reduceMotionMetrics = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotionMetrics && metricCounters.every((m) => m.el)) {
    const easeInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
    const start = performance.now();
    const tick = (now) => {
      metricCounters.forEach((m) => {
        const elapsed = Math.max(0, now - start - m.delay);
        const phase = (elapsed % m.duration) / m.duration;
        const wave = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
        const value = Math.round(m.min + (m.max - m.min) * easeInOut(wave));
        m.el.textContent = value + '%';
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // GitHub badges + download size
  const badgeVersion = document.getElementById('badgeVersion');
  const badgeStars = document.getElementById('badgeStars');
  const screenVersion = document.getElementById('screenVersion');
  const sizeSetup = document.getElementById('sizeSetup');
  const downloadFile = 'fm-optimize-setup.exe';

  const setVersion = (version) => {
    if (badgeVersion) {
      badgeVersion.textContent = version;
      badgeVersion.classList.remove('is-loading');
    }
    if (screenVersion) screenVersion.textContent = version;
  };

  const setStars = (label) => {
    if (!badgeStars) return;
    badgeStars.textContent = label;
    badgeStars.classList.remove('is-loading');
  };

  fetch('https://api.github.com/repos/FelipeMeloGomes/FM_Optimization/releases')
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(all => {
      all.sort((a, b) => semverCompare(b.tag_name, a.tag_name));
      const latest = all[0];
      if (!latest) { setVersion('v1.0.0'); return; }
      setVersion(latest.tag_name);
      document.querySelectorAll('.btn-download').forEach(btn => {
        btn.href = `https://github.com/FelipeMeloGomes/FM_Optimization/releases/download/${latest.tag_name}/${downloadFile}`;
      });
      latest.assets.forEach(a => {
        const mb = (a.size / 1048576).toFixed(1);
        if (a.name === downloadFile && sizeSetup) sizeSetup.textContent = '~' + mb + ' MB';
      });
    })
    .catch(() => {
      setVersion('v1.0.0');
      if (sizeSetup) sizeSetup.textContent = '~90 MB';
    });

  fetch('https://api.github.com/repos/FelipeMeloGomes/FM_Optimization')
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(d => { setStars(d.stargazers_count + ' ★'); })
    .catch(() => { setStars('★ —'); });

  // Hamburger menu
  const hamburger = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');

  function setMobileMenu(open) {
    if (!hamburger || !mobileMenu) return;
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      setMobileMenu(!mobileMenu.classList.contains('open'));
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setMobileMenu(false);
    });

    document.addEventListener('click', (event) => {
      if (!mobileMenu.classList.contains('open')) return;
      if (mobileMenu.contains(event.target) || hamburger.contains(event.target)) return;
      setMobileMenu(false);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 640) setMobileMenu(false);
    });
  }

  // Back to top
  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    window.addEventListener('scroll', () => {
      backToTop.classList.toggle('visible', window.scrollY > 400);
    });
    backToTop.addEventListener('click', () => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // Download toast + button state
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('aria-live', 'polite');
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);

  let toastTimer;
  document.querySelectorAll('.btn-download').forEach((btn) => {
    const originalLabel = btn.textContent.trim();
    btn.addEventListener('click', () => {
      btn.classList.add('loading');
      btn.textContent = '\u2192 iniciando\u2026';
      clearTimeout(toastTimer);
      toast.textContent = `iniciando download de ${downloadFile}\u2026`;
      toast.classList.add('show');
      toastTimer = setTimeout(() => {
        toast.classList.remove('show');
        btn.classList.remove('loading');
        btn.textContent = originalLabel;
      }, 1500);
    });
  });

  // Counter animation
  const reduceMotionCounters = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.target, 10);
        if (!target) return;
        const intl = new Intl.NumberFormat('pt-BR');
        if (reduceMotionCounters) {
          el.textContent = intl.format(target);
          counterObserver.unobserve(el);
          return;
        }
        let current = 0;
        const step = Math.max(1, Math.ceil(target / 40));
        const timer = setInterval(() => {
          current += step;
          if (current >= target) {
            current = target;
            clearInterval(timer);
          }
          el.textContent = intl.format(current);
        }, 30);
        counterObserver.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('.counter').forEach((el) => counterObserver.observe(el));

  // Theme toggle
  const themeBtn = document.getElementById('themeToggle');
  function applyTheme(theme) {
    html.dataset.theme = theme;
    setThemeColor(theme);
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem('theme', next);
    });
  }

  // Releases
  const releasesContainer = document.getElementById('releasesContainer');
  const releasesPagination = document.getElementById('releasesPagination');
  const RELEASES_PER_PAGE = 5;
  let releasePage = 1;
  let releaseTotalPages = 1;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseLastPage(linkHeader) {
    if (!linkHeader) return null;
    const match = linkHeader.match(/[?&]page=(\d+)>;\s*rel="last"/i);
    return match ? Number(match[1]) : null;
  }

  function renderReleaseItems(releases) {
    if (!releasesContainer) return;
    releasesContainer.innerHTML = releases.map((r) => {
      const date = new Date(r.published_at || r.created_at);
      const dateStr = Number.isNaN(date.getTime())
        ? ''
        : date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
      const bodyHtml = window.marked && typeof window.marked.parse === 'function'
        ? window.marked.parse(r.body || '')
        : `<p>${escapeHtml(r.body || '')}</p>`;
      const name = r.name ? escapeHtml(r.name) : escapeHtml(r.tag_name || 'Release');
      const tag = escapeHtml(r.tag_name || '');
      return `
        <article class="release-card fade-in">
          <div class="release-header">
            <span class="release-tag">${tag}</span>
            <span class="release-date">${dateStr}</span>
          </div>
          <div class="release-name">${name}</div>
          <div class="release-body">${bodyHtml}</div>
        </article>
      `;
    }).join('');

    document.querySelectorAll('#releasesContainer .fade-in').forEach((el) => observer.observe(el));
  }

  function renderReleasesPagination() {
    if (!releasesPagination) return;
    if (releaseTotalPages <= 1) {
      releasesPagination.hidden = true;
      releasesPagination.innerHTML = '';
      return;
    }

    const makeBtn = (label, page, opts = {}) => {
      const disabled = opts.disabled ? ' disabled' : '';
      const current = opts.current ? ' aria-current="page"' : '';
      const active = opts.current ? ' is-active' : '';
      const aria = opts.ariaLabel ? ` aria-label="${opts.ariaLabel}"` : '';
      return `<button type="button" class="page-btn${active}" data-page="${page}"${disabled}${current}${aria}>${label}</button>`;
    };

    const windowSize = 5;
    let start = Math.max(1, releasePage - Math.floor(windowSize / 2));
    let end = Math.min(releaseTotalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);

    let html = '';
    html += makeBtn('‹', releasePage - 1, { disabled: releasePage === 1, ariaLabel: 'Página anterior' });
    if (start > 1) {
      html += makeBtn('1', 1, { current: releasePage === 1 });
      if (start > 2) html += '<span class="page-ellipsis" aria-hidden="true">…</span>';
    }
    for (let page = start; page <= end; page += 1) {
      html += makeBtn(String(page), page, { current: page === releasePage });
    }
    if (end < releaseTotalPages) {
      if (end < releaseTotalPages - 1) html += '<span class="page-ellipsis" aria-hidden="true">…</span>';
      html += makeBtn(String(releaseTotalPages), releaseTotalPages, { current: releasePage === releaseTotalPages });
    }
    html += makeBtn('›', releasePage + 1, { disabled: releasePage === releaseTotalPages, ariaLabel: 'Próxima página' });
    html += `<span class="page-status" aria-live="polite">Página ${releasePage} de ${releaseTotalPages}</span>`;

    releasesPagination.hidden = false;
    releasesPagination.innerHTML = html;
  }

  function loadReleasesPage(page, options = {}) {
    if (!releasesContainer) return;
    const nextPage = Math.max(1, page);
    releasesContainer.innerHTML = '<div class="releases-loading" aria-hidden="true"><div class="release-skeleton"></div><div class="release-skeleton"></div></div><p class="sr-only" role="status">Carregando histórico de versões…</p>';
    if (releasesPagination) releasesPagination.querySelectorAll('button').forEach((btn) => { btn.disabled = true; });

    fetch(`https://api.github.com/repos/FelipeMeloGomes/FM_Optimization/releases?per_page=${RELEASES_PER_PAGE}&page=${nextPage}`)
      .then((r) => (r.ok ? r : Promise.reject()))
      .then((response) => {
        const link = response.headers.get('link');
        const lastPage = parseLastPage(link);
        return response.json().then((releases) => ({ releases, link, lastPage }));
      })
      .then(({ releases, link, lastPage }) => {
        const items = (Array.isArray(releases) ? releases : [])
          .sort((a, b) => semverCompare(b.tag_name, a.tag_name));

        if (!items.length) {
          if (nextPage === 1) {
            releasesContainer.innerHTML = '<p class="releases-error" style="color:var(--text-2)">Nenhuma release encontrada.</p>';
            releaseTotalPages = 1;
            releasePage = 1;
            if (releasesPagination) { releasesPagination.hidden = true; releasesPagination.innerHTML = ''; }
            return;
          }
          releaseTotalPages = Math.max(1, nextPage - 1);
          loadReleasesPage(releaseTotalPages, options);
          return;
        }

        if (lastPage) {
          releaseTotalPages = lastPage;
        } else if (link && /rel="next"/i.test(link)) {
          releaseTotalPages = Math.max(releaseTotalPages, nextPage + 1);
        } else {
          releaseTotalPages = nextPage;
        }

        releasePage = nextPage;
        renderReleaseItems(items);
        renderReleasesPagination();

        if (options.scroll) {
          const section = document.getElementById('historico');
          if (section) {
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
          }
        }
      })
      .catch(() => {
        releasesContainer.innerHTML = '<p class="releases-error">Não foi possível carregar o changelog. Tente novamente mais tarde.</p>';
        if (releasesPagination) { releasesPagination.hidden = true; releasesPagination.innerHTML = ''; }
      });
  }

  if (releasesContainer) {
    loadReleasesPage(1);

    if (releasesPagination) {
      releasesPagination.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-page]');
        if (!button || button.disabled) return;
        const page = Number(button.dataset.page);
        if (!Number.isFinite(page) || page === releasePage) return;
        loadReleasesPage(page, { scroll: true });
      });
    }
  }

});