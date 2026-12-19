(() => {
  const grid = document.getElementById('homeBlogGrid');
  if (!grid) return;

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
      const posts = Array.isArray(data.posts) ? data.posts : [];
      posts.sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));

      grid.replaceChildren();
      if (!posts.length) {
        grid.append(make('p', 'home-blog-empty', 'No published posts yet. Check back soon.'));
        return;
      }

      posts.slice(0, 3).forEach((post, index) => {
        const card = make('a', `blog-card reveal vis${index ? ` d${index}` : ''}`);
        card.href = `blog.html#${encodeURIComponent(post.id)}`;
        if (post.thumbnail) {
          const media = make('div', 'home-blog-media');
          const thumb = make('img');
          thumb.src = post.thumbnail;
          thumb.alt = post.thumbnailAlt || `${post.title} preview`;
          thumb.loading = 'lazy';
          thumb.decoding = 'async';
          media.append(thumb);
          card.append(media);
        }
        card.append(make('div', 'blog-tag', post.tag || 'Reflection'));
        card.append(make('h3', 'blog-h', post.title || 'Reflection'));
        if (post.dateLabel) {
          const date = make('time', 'home-blog-date', post.dateLabel);
          if (post.publishedAt && !Number.isNaN(Date.parse(post.publishedAt))) date.dateTime = new Date(post.publishedAt).toISOString();
          card.append(date);
        }
        if (post.excerpt) card.append(make('p', 'blog-p', post.excerpt));
        const link = make('span', 'blog-link', 'Read article');
        const icon = make('i', 'fa-solid fa-arrow-right');
        icon.setAttribute('aria-hidden', 'true');
        link.append(icon);
        card.append(link);
        grid.append(card);
      });
    } catch {
      grid.replaceChildren(make('p', 'home-blog-empty', 'Recent posts are temporarily unavailable.'));
    }
  }

  renderPosts();
})();
