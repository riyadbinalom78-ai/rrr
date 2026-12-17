(() => {
  const main = document.querySelector('.blog-layout > main');
  if (!main) return;

  const posts = Array.from(main.querySelectorAll('article.article'));
  const controls = {
    search: document.getElementById('blogSearch'),
    clear: document.getElementById('blogSearchClear'),
    filters: document.getElementById('blogTagFilters'),
    results: document.getElementById('blogResults'),
    more: document.getElementById('blogLoadMore'),
    empty: document.getElementById('blogEmptyState'),
    dialog: document.getElementById('blogLightbox'),
    dialogImage: document.getElementById('blogLightboxImage'),
    dialogCaption: document.getElementById('blogLightboxCaption'),
    dialogClose: document.getElementById('blogLightboxClose')
  };
  const pageSize = 5;
  let activeTag = 'All';
  let visibleLimit = pageSize;
  let currentItems = [];
  let lastTrigger = null;

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  function makeInteractiveImage(img, label) {
    if (!img) return;
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `Open image: ${label || img.alt || 'post image'}`);
    img.dataset.blogLightbox = 'true';
  }

  function buildPostCard(article, sourceIndex) {
    const originalChildren = Array.from(article.childNodes);
    const meta = article.querySelector('.article-meta');
    const heading = article.querySelector('.article-h1, .article-h1-bn');
    const firstParagraph = article.querySelector('.article-p');
    const media = article.querySelector('.article-image, .article-gallery, .article-placeholder');
    const title = heading?.textContent.trim() || 'Untitled reflection';
    const excerpt = firstParagraph?.textContent.trim() || '';
    const tag = article.querySelector('.article-tag')?.textContent.trim() || 'Reflection';
    const summary = node('div', 'feed-summary');
    const body = node('div', 'feed-body');

    if (meta) summary.append(meta.cloneNode(true));
    if (heading) summary.append(heading.cloneNode(true));
    if (media) {
      const cover = media.classList.contains('article-gallery')
        ? (media.querySelector('figure')?.cloneNode(true) || media.cloneNode(true))
        : media.cloneNode(true);
      cover.classList.add('feed-cover');
      const coverImg = cover.querySelector('img');
      if (coverImg) makeInteractiveImage(coverImg, title);
      summary.append(cover);
    }
    if (excerpt) summary.append(node('p', 'feed-excerpt', excerpt.length > 250 ? `${excerpt.slice(0, 247).trimEnd()}…` : excerpt));
    const actions = node('div', 'feed-actions');
    const read = node('button', 'feed-read-button', 'Read full reflection');
    read.type = 'button';
    read.setAttribute('aria-expanded', 'false');
    read.setAttribute('aria-label', `Read full reflection: ${title}`);
    const readIcon = node('span', '', '↓'); readIcon.setAttribute('aria-hidden', 'true');
    read.append(readIcon);
    read.addEventListener('click', () => {
      const opening = body.hidden;
      body.hidden = !opening;
      read.setAttribute('aria-expanded', String(opening));
      read.firstChild.textContent = opening ? 'Close reflection' : 'Read full reflection';
      read.lastChild.textContent = opening ? '↑' : '↓';
      if (opening) body.querySelectorAll('video').forEach(video => { video.preload = 'metadata'; });
      else body.querySelectorAll('video').forEach(video => { video.pause(); video.preload = 'none'; });
    });
    actions.append(read);
    const language = heading?.classList.contains('article-h1-bn') ? 'বাংলা' : 'English';
    const lang = node('span', 'feed-language', language);
    actions.append(lang);
    summary.append(actions);

    if (firstParagraph) body.append(firstParagraph);
    if (media?.classList.contains('article-gallery')) body.append(media);
    article.replaceChildren();
    originalChildren.forEach(child => {
      if (child === meta || child === heading || child === firstParagraph || child === media) return;
      if (child.nodeType === Node.TEXT_NODE && !child.textContent.trim()) return;
      body.append(child);
    });
    body.hidden = true;
    body.querySelectorAll('video').forEach(video => { video.preload = 'none'; });
    body.querySelectorAll('img').forEach(img => makeInteractiveImage(img, img.alt || title));
    article.classList.add('feed-card');
    article.dataset.feedIndex = String(sourceIndex);
    article.dataset.feedTag = tag;
    article.dataset.feedSearch = `${title} ${tag} ${excerpt} ${body.textContent}`.toLocaleLowerCase();
    article.append(summary, body);
    return { article, tag, title, sourceIndex };
  }

  function createFilters() {
    if (!controls.filters) return;
    const tags = Array.from(new Set(currentItems.map(item => item.tag).filter(Boolean)));
    controls.filters.replaceChildren();
    ['All', ...tags].forEach(tag => {
      const button = node('button', 'blog-filter-chip', tag);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(tag === activeTag));
      button.addEventListener('click', () => {
        activeTag = tag;
        visibleLimit = pageSize;
        createFilters();
        applyFilters();
      });
      controls.filters.append(button);
    });
  }

  function applyFilters() {
    const query = (controls.search?.value || '').trim().toLocaleLowerCase();
    const matching = currentItems.filter(item => {
      const tagMatch = activeTag === 'All' || item.tag === activeTag;
      return tagMatch && (!query || item.article.dataset.feedSearch.includes(query));
    });
    currentItems.forEach(item => {
      const index = matching.indexOf(item);
      item.article.hidden = index < 0 || index >= visibleLimit;
    });
    if (controls.empty) controls.empty.classList.toggle('show', posts.length === 0);
    if (controls.results) {
      controls.results.textContent = matching.length
        ? `${Math.min(matching.length, visibleLimit)} of ${matching.length} ${matching.length === 1 ? 'reflection' : 'reflections'}`
        : (posts.length ? 'No reflections match that search.' : '');
    }
    if (controls.more) controls.more.hidden = matching.length <= visibleLimit;
  }

  function openLightbox(img) {
    if (!controls.dialog || !controls.dialogImage) return;
    lastTrigger = img;
    controls.dialogImage.src = img.currentSrc || img.src;
    controls.dialogImage.alt = img.alt || '';
    if (controls.dialogCaption) controls.dialogCaption.textContent = img.closest('figure')?.querySelector('figcaption')?.textContent || img.alt || '';
    if (typeof controls.dialog.showModal === 'function') controls.dialog.showModal();
    else controls.dialog.setAttribute('open', '');
    controls.dialogClose?.focus();
  }

  currentItems = posts.map((article, index) => buildPostCard(article, index));
  createFilters();
  applyFilters();

  controls.search?.addEventListener('input', () => { visibleLimit = pageSize; applyFilters(); });
  controls.clear?.addEventListener('click', () => {
    if (controls.search) controls.search.value = '';
    activeTag = 'All'; visibleLimit = pageSize; createFilters(); applyFilters(); controls.search?.focus();
  });
  controls.more?.addEventListener('click', () => { visibleLimit += pageSize; applyFilters(); });
  main.addEventListener('click', event => {
    const img = event.target.closest('img[data-blog-lightbox]');
    if (img) openLightbox(img);
  });
  main.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('img[data-blog-lightbox]')) {
      event.preventDefault(); openLightbox(event.target);
    }
  });
  const closeLightbox = () => {
    if (controls.dialog?.open) controls.dialog.close();
    if (lastTrigger?.isConnected) lastTrigger.focus();
  };
  controls.dialogClose?.addEventListener('click', closeLightbox);
  controls.dialog?.addEventListener('click', event => { if (event.target === controls.dialog) closeLightbox(); });
  controls.dialog?.addEventListener('close', () => { if (lastTrigger?.isConnected) lastTrigger.focus(); });

  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const item = currentItems.find(candidate => candidate.article === target);
    if (item) {
      visibleLimit = Math.max(pageSize, item.sourceIndex + 1);
      applyFilters();
      item.article.querySelector('.feed-read-button')?.click();
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      requestAnimationFrame(() => item.article.scrollIntoView({ block: 'start', behavior }));
    }
  }
})();
