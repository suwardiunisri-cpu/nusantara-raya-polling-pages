(() => {
  'use strict';

  const measurementId = 'G-PPM777BJ32';
  const officialOrigin = 'https://nusantararayapolling.id';
  const preferenceKey = 'nrp-analytics-preference';
  const memory = new Map();

  function readPreference(key) {
    try {
      return localStorage.getItem(key) ?? memory.get(key);
    } catch {
      return memory.get(key);
    }
  }

  function savePreference(key, value) {
    memory.set(key, value);
    try {
      localStorage.setItem(key, value);
    } catch {
      // Sharing and likes still work if browser storage is unavailable.
    }
  }

  let analyticsEnabled = false;

  function enableAnalytics() {
    if (analyticsEnabled || location.origin !== officialOrigin) return;
    analyticsEnabled = true;
    window['ga-disable-' + measurementId] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }

  function record(name, parameters) {
    if (analyticsEnabled) window.gtag('event', name, parameters);
  }

  function button(label, className = 'engagement-button') {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    return element;
  }

  function createAnalyticsPreferences() {
    const panel = document.createElement('aside');
    panel.className = 'analytics-preferences';
    panel.setAttribute('aria-label', 'Preferensi statistik website');
    panel.hidden = true;
    const description = document.createElement('p');
    description.textContent = 'NRP menggunakan Google Analytics untuk mengukur kunjungan dan interaksi. Anda dapat memilih apakah statistik penggunaan dikirim ke Google.';
    const actions = document.createElement('div');
    actions.className = 'analytics-actions';
    const accept = button('Izinkan statistik', 'analytics-accept');
    const decline = button('Tolak statistik', 'engagement-button');
    actions.append(accept, decline);
    panel.append(description, actions);
    document.body.append(panel);

    const settings = button('Preferensi statistik', 'analytics-settings');
    document.querySelector('.footer-inner')?.append(settings);
    settings.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) accept.focus();
    });

    accept.addEventListener('click', () => {
      savePreference(preferenceKey, 'granted');
      enableAnalytics();
      panel.hidden = true;
      settings.focus({ preventScroll: true });
    });
    decline.addEventListener('click', () => {
      savePreference(preferenceKey, 'denied');
      if (analyticsEnabled) {
        window['ga-disable-' + measurementId] = true;
        analyticsEnabled = false;
        window.gtag('consent', 'update', { analytics_storage: 'denied' });
        location.reload();
        return;
      }
      panel.hidden = true;
      settings.focus({ preventScroll: true });
    });

    const preference = readPreference(preferenceKey);
    panel.hidden = preference === 'granted' || preference === 'denied';
    if (preference === 'granted') enableAnalytics();
  }

  const likes = new Map();

  function addEngagement(container, title, url, contentId, contentType) {
    const parameters = { content_id: contentId, content_type: contentType };
    const likeKey = 'nrp-like:' + contentId;
    const bar = document.createElement('div');
    bar.className = 'engagement-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Interaksi: ' + title);
    const status = document.createElement('span');
    status.className = 'engagement-status';
    status.setAttribute('role', 'status');

    const like = button('♡ Suka');
    like.setAttribute('aria-label', 'Suka: ' + title);
    function updateLike() {
      const selected = readPreference(likeKey) === '1';
      like.textContent = selected ? '♥ Disukai' : '♡ Suka';
      like.setAttribute('aria-pressed', String(selected));
    }
    updateLike();
    if (!likes.has(likeKey)) likes.set(likeKey, []);
    likes.get(likeKey).push(updateLike);

    like.addEventListener('click', () => {
      const selected = readPreference(likeKey) !== '1';
      savePreference(likeKey, selected ? '1' : '0');
      likes.get(likeKey).forEach(update => update());
      status.textContent = selected ? 'Terima kasih atas apresiasi Anda.' : 'Suka dibatalkan.';
      record(selected ? 'nrp_like' : 'nrp_unlike', parameters);
    });

    const share = document.createElement('details');
    share.className = 'engagement-share';
    const summary = document.createElement('summary');
    summary.className = 'engagement-button';
    summary.textContent = '↗ Bagikan';
    summary.setAttribute('aria-label', 'Bagikan: ' + title);
    const options = document.createElement('div');
    options.className = 'share-options';
    const encodedUrl = encodeURIComponent(url);
    const encodedMessage = encodeURIComponent(title + '\n' + url);
    const destinations = [
      ['WhatsApp', 'https://wa.me/?text=' + encodedMessage],
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encodedUrl],
      ['X', 'https://twitter.com/intent/tweet?url=' + encodedUrl + '&text=' + encodeURIComponent(title)],
    ];
    for (const [method, href] of destinations) {
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = method;
      link.addEventListener('click', () => {
        record('share', { ...parameters, method });
        share.open = false;
        status.textContent = 'Pilihan berbagi dibuka.';
      });
      options.append(link);
    }
    const copy = button('Salin tautan', 'share-copy');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        record('share', { ...parameters, method: 'Copy link' });
        share.open = false;
        status.textContent = 'Tautan disalin.';
      } catch {
        const input = document.createElement('input');
        input.type = 'text';
        input.readOnly = true;
        input.value = url;
        input.setAttribute('aria-label', 'Tautan untuk disalin');
        options.querySelector('input')?.remove();
        options.append(input);
        input.select();
        status.textContent = 'Salin tautan yang telah dipilih.';
      }
    });
    options.append(copy);
    share.append(summary, options);
    bar.append(like, share, status);
    container.append(bar);
  }

  for (const card of document.querySelectorAll('.publication[id]')) {
    const copy = card.querySelector('.publication-copy');
    const title = copy.querySelector('h3').textContent.trim();
    const contentId = card.id;
    const url = officialOrigin + '/#' + contentId;
    addEngagement(copy, title, url, contentId, 'publication');
    copy.querySelector('a.button').addEventListener('click', event => {
      const file = new URL(event.currentTarget.href);
      record('publication_open', {
        content_id: contentId,
        content_type: 'publication',
        file_type: file.pathname.endsWith('.pdf') ? 'pdf' : 'cover',
      });
    });
  }

  for (const teaser of document.querySelectorAll('.article-teaser')) {
    const link = teaser.querySelector('h3 a');
    const path = new URL(link.href).pathname;
    addEngagement(teaser.querySelector('.article-teaser-summary'), link.textContent.trim(),
      officialOrigin + path, path.split('/').pop().replace(/\.html$/, ''), 'article');
  }

  const article = document.querySelector('.article-page .article-wrap');
  if (article) {
    const canonical = new URL(document.querySelector('link[rel="canonical"]').href);
    const title = article.querySelector('h1').textContent.trim();
    const contentId = canonical.pathname.split('/').pop().replace(/\.html$/, '');
    addEngagement(article.querySelector('.article-header'), title, canonical.href, contentId, 'article');
  }

  window.addEventListener('storage', event => {
    likes.get(event.key)?.forEach(update => update());
    if (event.key === preferenceKey) location.reload();
  });
  createAnalyticsPreferences();
})();
