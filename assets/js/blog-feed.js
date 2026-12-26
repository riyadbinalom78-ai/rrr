(() => {
  const list = document.getElementById('blogPostList');
  if (!list) return;

  const posts = Array.from(list.querySelectorAll('article.article'));
  const tabs = Array.from(document.querySelectorAll('[data-blog-view]'));
  const panels = { posts: document.getElementById('blogPostsPanel'), media: document.getElementById('blogMediaPanel') };
  const controls = {
    tools: document.querySelector('.blog-feed-tools'), search: document.getElementById('blogSearch'),
    clear: document.getElementById('blogSearchClear'), filters: document.getElementById('blogTagFilters'),
    results: document.getElementById('blogResults'), more: document.getElementById('blogLoadMore'),
    empty: document.getElementById('blogEmptyState'), mediaTab: document.getElementById('blogMediaTab'),
    mediaGrid: document.getElementById('blogMediaGrid'), mediaCount: document.getElementById('blogMediaCount'),
    sideMedia: document.getElementById('blogSideMedia'), sideThumbs: document.getElementById('blogSideThumbs'),
    seeMedia: document.getElementById('blogSeeMedia'), sideArchive: document.getElementById('blogSideArchive'),
    archiveList: document.getElementById('blogArchiveList'), dialog: document.getElementById('blogLightbox'),
    dialogImage: document.getElementById('blogLightboxImage'), dialogCaption: document.getElementById('blogLightboxCaption'),
    dialogClose: document.getElementById('blogLightboxClose'), prev: document.getElementById('blogLightboxPrev'),
    next: document.getElementById('blogLightboxNext')
  };
  const pageSize = 10;
  const mediaItems = [];
  let activeLightboxItems = mediaItems;
  let currentItems = [];
  let activeTag = 'All';
  let activeMonth = '';
  let visibleLimit = pageSize;
  let lightboxIndex = 0;
  let lastTrigger = null;
  let touchStartX = null;

  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  const profileImage = document.querySelector('.blog-avatar-large img');
  profileImage?.addEventListener('error', () => {
    const host = profileImage.parentElement;
    profileImage.remove();
    host?.append(node('span', 'blog-avatar-fallback', 'R'));
  }, { once: true });

  function parseDate(article) {
    const time = article.querySelector('.article-date');
    const raw = article.dataset.publishedAt || time?.dateTime || time?.textContent.trim() || '';
    if (!raw || /^\d{4}$/.test(raw)) return null;
    const value = new Date(raw);
    return Number.isNaN(value.getTime()) ? null : value;
  }

  function fullDate(date) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
  const dateLabel = date => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);

  function addAvatar(host, sizeClass = '') {
    const avatar = node('span', `blog-avatar feed-avatar ${sizeClass}`.trim());
    avatar.dataset.blogAvatar = '';
    avatar.setAttribute('aria-label', 'Portrait of Riyad Bin Alom');
    const image = node('img');
    image.src = 'riyad_blog.webp';
    image.alt = 'Portrait of Riyad Bin Alom';
    image.loading = sizeClass === 'blog-avatar-large' ? 'eager' : 'lazy';
    image.decoding = 'async';
    image.onerror = () => {
      if (!image.dataset.jpegFallback) { image.dataset.jpegFallback = 'true'; image.src = 'riyad_blog.jpg'; return; }
      image.remove(); avatar.append(node('span', 'blog-avatar-fallback', 'R'));
    };
    avatar.append(image);
    host.append(avatar);
    return avatar;
  }

  function registerMedia(article) {
    const title = article.querySelector('.article-h1, .article-h1-bn')?.textContent.trim() || 'Reflection';
    article.querySelectorAll('.article-image img, .article-gallery img').forEach(image => {
      image.loading = 'lazy';
      image.decoding = 'async';
      if (!image.alt.trim()) image.alt = title;
      const entry = {
        src: image.getAttribute('src'), alt: image.alt, title,
        caption: image.closest('figure')?.querySelector('figcaption')?.textContent.trim() || image.closest('.article-image')?.querySelector('.article-caption')?.textContent.trim() || '',
        postId: article.id
      };
      image.dataset.blogMediaIndex = String(mediaItems.length);
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', `Open photo: ${entry.caption || entry.alt}`);
      mediaItems.push(entry);
    });
  }

  function linkify(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(textNode) {
        const parent = textNode.parentElement;
        if (!textNode.nodeValue || !/(https?:\/\/|www\.)/i.test(textNode.nodeValue)) return NodeFilter.FILTER_REJECT;
        if (parent?.closest('a,code,pre,script,style,textarea')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    const pattern = /https?:\/\/[^\s<>"']+|www\.[^\s<>"']+/gi;
    textNodes.forEach(textNode => {
      const value = textNode.nodeValue;
      const fragment = document.createDocumentFragment();
      let cursor = 0, match;
      pattern.lastIndex = 0;
      while ((match = pattern.exec(value))) {
        let url = match[0], end = match.index + url.length;
        while (/[),.!?:;]$/.test(url)) { url = url.slice(0, -1); end--; }
        if (!url) continue;
        fragment.append(document.createTextNode(value.slice(cursor, match.index)));
        const anchor = node('a', '', url);
        anchor.href = /^www\./i.test(url) ? `https://${url}` : url;
        anchor.target = '_blank'; anchor.rel = 'noopener noreferrer';
        fragment.append(anchor);
        cursor = end;
        pattern.lastIndex = end;
      }
      if (cursor) { fragment.append(document.createTextNode(value.slice(cursor))); textNode.replaceWith(fragment); }
    });
  }

  function buildPostMedia(article, title) {
    const photos = Array.from(article.querySelectorAll('.article-image img, .article-gallery img'));
    const videos = Array.from(article.querySelectorAll('video'));
    if (!photos.length && !videos.length) return null;

    const media = node('div', 'feed-media');
    if (photos.length) {
      const grid = node('div', `feed-photo-grid feed-photo-count-${Math.min(photos.length, 5)}`);
      grid.dataset.photoCount = String(photos.length);
      photos.slice(0, 4).forEach((source, index) => {
        const itemIndex = Number(source.dataset.blogMediaIndex);
        const item = mediaItems[itemIndex];
        if (!item) return;
        const button = node('button', 'feed-photo');
        button.type = 'button';
        button.dataset.blogOpenMedia = String(itemIndex);
        button.setAttribute('aria-label', `Open photo ${index + 1} of ${photos.length}: ${item.alt}`);
        const image = node('img');
        image.src = item.src;
        image.alt = item.alt || title || 'Post photo';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.addEventListener('load', () => {
          if (photos.length === 1 && image.naturalHeight / image.naturalWidth > 1.25) image.classList.add('feed-crop-4-5');
        }, { once: true });
        button.append(image);
        if (item.caption) button.append(node('span', 'feed-photo-caption', item.caption));
        if (index === 3 && photos.length > 4) {
          const more = node('span', 'feed-photo-more', `+${photos.length - 4}`);
          more.setAttribute('aria-hidden', 'true');
          button.append(more);
          button.setAttribute('aria-label', `Open photo 4 of ${photos.length}; ${photos.length - 4} more photos`);
        }
        button.addEventListener('click', () => openLightbox(itemIndex, button));
        grid.append(button);
      });
      media.append(grid);
    }
    videos.forEach(source => {
      const video = source.cloneNode(true);
      video.classList.add('feed-video');
      video.controls = true;
      video.playsInline = true;
      video.autoplay = false;
      video.removeAttribute('autoplay');
      video.preload = 'metadata';
      video.removeAttribute('height');
      video.removeAttribute('width');
      media.append(video);
    });
    return media;
  }

  function buildPostCard(article, sourceIndex) {
    const heading = article.querySelector('.article-h1, .article-h1-bn');
    const title = heading?.textContent.trim() || '';
    const tag = article.querySelector('.article-tag')?.textContent.trim() || 'Reflection';
    const paragraphs = Array.from(article.querySelectorAll('.article-p'));
    const fullText = paragraphs.map(p => p.textContent.trim()).filter(Boolean).join('\n\n');
    const date = parseDate(article);
    const dateKey = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}` : '';
    const summary = node('div', 'feed-summary');
    const author = node('div', 'feed-author');
    addAvatar(author);
    const authorCopy = node('div', 'feed-author-copy');
    authorCopy.append(node('span', 'feed-author-name', 'Riyad Bin Alom'));
    const timeWrap = node('span', 'feed-time');
    if (date) {
      const full = fullDate(date);
      const time = node('time', '', dateLabel(date));
      time.dateTime = date.toISOString();
      time.title = full;
      timeWrap.append(time);
    } else timeWrap.textContent = article.querySelector('.article-date')?.textContent.trim() || 'Reflection';
    authorCopy.append(timeWrap);
    author.append(authorCopy);
    summary.append(author);
    if (title) {
      const titleNode = node('h2', heading?.classList.contains('article-h1-bn') ? 'article-h1-bn' : 'article-h1', title);
      summary.append(titleNode);
    }
    const copy = fullText ? node('p', 'feed-copy', fullText) : null;
    if (copy) {
      linkify(copy);
      summary.append(copy);
    }
    const more = copy ? node('button', 'feed-see-more', 'See more') : null;
    if (more) {
      more.type = 'button';
      more.hidden = true;
      more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', () => {
        const expanded = copy.classList.toggle('is-expanded');
        more.textContent = expanded ? 'See less' : 'See more';
        more.setAttribute('aria-expanded', String(expanded));
      });
      summary.append(more);
    }

    const media = buildPostMedia(article, title);
    const extras = Array.from(article.children).filter(child =>
      !child.matches('.article-meta, .article-h1, .article-h1-bn, .article-image, .article-gallery, video, .article-p') &&
      !child.querySelector('.article-image, .article-gallery, video')
    );
    const extraContent = node('div', 'feed-extra');
    extras.forEach(child => extraContent.append(child.cloneNode(true)));
    if (extraContent.childElementCount) { linkify(extraContent); summary.append(extraContent); }
    if (media) summary.append(media);
    article.replaceChildren(summary);
    article.classList.add('feed-card');
    article.dataset.feedIndex = String(sourceIndex);
    article.dataset.feedTag = tag;
    article.dataset.feedSearch = `${title} ${tag} ${fullText}`.toLocaleLowerCase();
    article.dataset.feedMonth = dateKey;
    if (copy && more) requestAnimationFrame(() => {
      more.hidden = copy.scrollHeight <= copy.clientHeight + 1;
    });
    return { article, tag, title, date, dateKey, sourceIndex };
  }

  function setView(view) {
    if (view === 'media' && !mediaItems.length) view = 'posts';
    tabs.forEach(tab => {
      const selected = tab.dataset.blogView === view;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    Object.entries(panels).forEach(([key, panel]) => {
      if (!panel) return;
      const selected = key === view;
      panel.hidden = !selected;
      panel.classList.toggle('is-active', selected);
    });
  }

  function createFilters() {
    if (!controls.filters) return;
    const tags = Array.from(new Set(currentItems.map(item => item.tag).filter(Boolean)));
    controls.filters.replaceChildren();
    ['All', ...tags].forEach(tag => {
      const button = node('button', 'blog-filter-chip', tag);
      button.type = 'button'; button.setAttribute('aria-pressed', String(tag === activeTag));
      button.addEventListener('click', () => {
        activeTag = tag; activeMonth = ''; visibleLimit = pageSize;
        controls.archiveList?.querySelectorAll('[data-month]').forEach(row => row.setAttribute('aria-pressed', 'false'));
        createFilters(); applyFilters();
      });
      controls.filters.append(button);
    });
  }

  function applyFilters() {
    const query = (controls.search?.value || '').trim().toLocaleLowerCase();
    const matching = currentItems.filter(item => {
      const tagMatch = activeTag === 'All' || item.tag === activeTag;
      const monthMatch = !activeMonth || item.dateKey === activeMonth;
      return tagMatch && monthMatch && (!query || item.article.dataset.feedSearch.includes(query));
    });
    currentItems.forEach(item => {
      const index = matching.indexOf(item);
      item.article.hidden = index < 0 || index >= visibleLimit;
    });
    if (controls.empty) controls.empty.classList.toggle('show', posts.length === 0);
    if (controls.tools) controls.tools.hidden = posts.length === 0;
    if (controls.results) controls.results.textContent = matching.length
      ? `${Math.min(matching.length, visibleLimit)} of ${matching.length} ${matching.length === 1 ? 'reflection' : 'reflections'}`
      : (posts.length ? 'No reflections match these filters.' : '');
    if (controls.more) controls.more.hidden = matching.length <= visibleLimit;
  }

  function createArchive() {
    const groups = new Map();
    currentItems.forEach(item => {
      if (!item.date) return;
      const label = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(item.date);
      groups.set(item.dateKey, { label, count: (groups.get(item.dateKey)?.count || 0) + 1 });
    });
    if (!controls.archiveList || !groups.size) return;
    controls.sideArchive.hidden = false;
    controls.archiveList.className = 'blog-archive-list';
    Array.from(groups.entries()).slice(0, 12).forEach(([month, item]) => {
      const row = node('button', 'blog-archive-row');
      row.type = 'button'; row.dataset.month = month; row.setAttribute('aria-pressed', 'false');
      row.append(node('span', '', item.label), node('span', 'blog-archive-count', String(item.count)));
      controls.archiveList.append(row);
    });
  }

  function makeGalleryTile(item, index, className = 'blog-gallery-tile') {
    const button = node('button', className);
    button.type = 'button'; button.dataset.blogOpenMedia = String(index);
    const image = node('img'); image.src = item.src; image.alt = item.alt; image.loading = 'lazy'; image.decoding = 'async';
    image.dataset.blogMediaIndex = String(index);
    button.append(image, node('span', '', item.caption || item.title));
    button.addEventListener('click', () => openLightbox(index, button));
    image.addEventListener('error', () => button.remove(), { once: true });
    return button;
  }

  function buildMediaViews() {
    if (!mediaItems.length) return;
    if (controls.mediaTab) controls.mediaTab.hidden = false;
    controls.mediaCount.textContent = `${mediaItems.length} ${mediaItems.length === 1 ? 'photo' : 'photos'}`;
    mediaItems.forEach((item, index) => controls.mediaGrid.append(makeGalleryTile(item, index)));
    controls.sideMedia.hidden = false;
    mediaItems.slice(0, 4).forEach((item, index) => controls.sideThumbs.append(makeGalleryTile(item, index, 'blog-side-thumb')));
    controls.sideThumbs.querySelectorAll('span').forEach(span => { span.className = 'sr-only'; });
  }

  function setLightbox(index, trigger) {
    if (!activeLightboxItems.length || !controls.dialogImage) return;
    lightboxIndex = (index + activeLightboxItems.length) % activeLightboxItems.length;
    const item = activeLightboxItems[lightboxIndex];
    controls.dialogImage.src = item.src;
    controls.dialogImage.alt = item.alt;
    controls.dialogCaption.textContent = [item.title, item.caption].filter(Boolean).join(' · ');
    controls.prev.hidden = activeLightboxItems.length < 2;
    controls.next.hidden = activeLightboxItems.length < 2;
    if (trigger) lastTrigger = trigger;
  }

  function openLightbox(index, trigger) {
    const feedCard = trigger?.closest('.feed-card');
    if (feedCard) {
      activeLightboxItems = mediaItems.filter(item => item.postId === feedCard.id);
      index = activeLightboxItems.findIndex(item => item === mediaItems[index]);
    } else activeLightboxItems = mediaItems;
    setLightbox(index, trigger);
    if (typeof controls.dialog.showModal === 'function') controls.dialog.showModal();
    else controls.dialog.setAttribute('open', '');
    controls.dialogClose?.focus();
  }

  function closeLightbox() {
    if (controls.dialog?.open) controls.dialog.close();
    if (lastTrigger?.isConnected) lastTrigger.focus();
  }

  posts.forEach(registerMedia);
  currentItems = posts.map(buildPostCard);
  if (controls.empty) controls.empty.classList.toggle('show', posts.length === 0);
  buildMediaViews();
  createArchive();
  createFilters();
  applyFilters();

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => setView(tab.dataset.blogView));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const available = tabs.filter(item => !item.hidden);
      const current = available.indexOf(tab);
      const next = available[(current + (event.key === 'ArrowRight' ? 1 : available.length - 1)) % available.length];
      next.focus(); next.click();
    });
  });
  controls.search?.addEventListener('input', () => { visibleLimit = pageSize; applyFilters(); });
  controls.clear?.addEventListener('click', () => {
    if (controls.search) controls.search.value = '';
    activeTag = 'All'; activeMonth = ''; visibleLimit = pageSize;
    controls.archiveList?.querySelectorAll('[data-month]').forEach(row => row.setAttribute('aria-pressed', 'false'));
    createFilters(); applyFilters(); controls.search?.focus();
  });
  controls.more?.addEventListener('click', () => { visibleLimit += pageSize; applyFilters(); });
  controls.archiveList?.addEventListener('click', event => {
    const row = event.target.closest('[data-month]');
    if (!row) return;
    activeMonth = activeMonth === row.dataset.month ? '' : row.dataset.month;
    activeTag = 'All'; visibleLimit = pageSize;
    controls.archiveList.querySelectorAll('[data-month]').forEach(item => item.setAttribute('aria-pressed', String(item === row && !!activeMonth)));
    createFilters(); applyFilters();
    setView('posts');
    document.getElementById('blogPostsTab')?.focus();
  });
  controls.seeMedia?.addEventListener('click', () => { setView('media'); document.getElementById('blogMediaTab')?.focus(); });
  list.addEventListener('click', event => {
    const image = event.target.closest('[data-blog-media-index]');
    if (!image) return;
    openLightbox(Number(image.dataset.blogMediaIndex), image);
  });
  list.addEventListener('keydown', event => {
    if (!['Enter', ' '].includes(event.key) || !event.target.matches('[data-blog-media-index]')) return;
    event.preventDefault(); openLightbox(Number(event.target.dataset.blogMediaIndex), event.target);
  });
  controls.prev?.addEventListener('click', () => setLightbox(lightboxIndex - 1));
  controls.next?.addEventListener('click', () => setLightbox(lightboxIndex + 1));
  controls.dialogClose?.addEventListener('click', closeLightbox);
  controls.dialog?.addEventListener('click', event => { if (event.target === controls.dialog) closeLightbox(); });
  controls.dialog?.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' && activeLightboxItems.length > 1) { event.preventDefault(); setLightbox(lightboxIndex + 1); }
    if (event.key === 'ArrowLeft' && activeLightboxItems.length > 1) { event.preventDefault(); setLightbox(lightboxIndex - 1); }
  });
  controls.dialog?.addEventListener('touchstart', event => {
    touchStartX = event.changedTouches?.[0]?.clientX ?? null;
  }, { passive: true });
  controls.dialog?.addEventListener('touchend', event => {
    if (touchStartX === null || activeLightboxItems.length < 2) return;
    const delta = (event.changedTouches?.[0]?.clientX ?? touchStartX) - touchStartX;
    touchStartX = null;
    if (Math.abs(delta) > 45) setLightbox(lightboxIndex + (delta < 0 ? 1 : -1));
  }, { passive: true });
  controls.dialog?.addEventListener('close', () => { if (lastTrigger?.isConnected) lastTrigger.focus(); });

  if (location.hash) {
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (_) {}
    const item = currentItems.find(candidate => candidate.article.id === id);
    if (item) {
      setView('posts');
      visibleLimit = Math.max(pageSize, item.sourceIndex + 1);
      applyFilters();
      const more = item.article.querySelector('.feed-see-more');
      if (more) more.click();
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      requestAnimationFrame(() => item.article.scrollIntoView({ block: 'start', behavior }));
    }
  }
})();
