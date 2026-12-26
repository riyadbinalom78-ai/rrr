(() => {
  const grid = document.getElementById('homeBlogGrid');
  if (!grid) return;
  const section = document.getElementById('homeBlogSection');

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  async function renderPosts() {
    try {
      const response = await fetch(`blog-index.json?posts=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load published posts.');
      const data = await response.json();
      const posts = Array.isArray(data.posts) ? data.posts.filter(post => post && post.id && (post.title || post.excerpt)) : [];
      posts.sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));

      grid.replaceChildren();
      if (!posts.length) {
        if (section) section.hidden = true;
        return;
      }
      if (section) section.hidden = false;

      posts.slice(0, 3).forEach(post => {
        const row = make('a', 'home-blog-row');
        row.href = `blog.html#${encodeURIComponent(post.id)}`;
        row.setAttribute('aria-label', `Open ${post.title || post.excerpt}${post.dateLabel ? `, ${post.dateLabel}` : ''}`);
        if (post.thumbnail) {
          const thumb = make('img');
          thumb.src = post.thumbnail;
          thumb.alt = post.thumbnailAlt || `${post.title || 'Reflection'} preview`;
          thumb.loading = 'lazy';
          thumb.decoding = 'async';
          thumb.width = 72;
          thumb.height = 72;
          row.classList.add('has-thumb');
          thumb.addEventListener('error', () => { thumb.remove(); row.classList.remove('has-thumb'); }, { once: true });
          row.append(thumb);
        }
        const copy = make('span', 'home-blog-copy');
        copy.append(make('span', 'home-blog-title', post.title || post.excerpt));
        const dateLabel = post.dateLabel || (post.publishedAt && !Number.isNaN(Date.parse(post.publishedAt))
          ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(post.publishedAt)) : '');
        if (dateLabel) {
          const date = make('time', 'home-blog-date', dateLabel);
          if (post.publishedAt && !Number.isNaN(Date.parse(post.publishedAt))) date.dateTime = new Date(post.publishedAt).toISOString();
          copy.append(date);
        }
        row.append(copy);
        grid.append(row);
      });
    } catch {
      grid.replaceChildren();
      if (section) section.hidden = true;
    }
  }

  renderPosts();
})();
