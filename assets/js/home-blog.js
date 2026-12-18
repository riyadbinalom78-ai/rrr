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
      const response = await fetch(`blog.html?posts=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load published posts.');
      const source = await response.text();
      const posts = [];
      const markers = /<!-- POST:([\w-]+):START -->([\s\S]*?)<!-- POST:\1:END -->/g;
      let match;
      while ((match = markers.exec(source)) !== null) {
        const postDoc = new DOMParser().parseFromString(match[2], 'text/html');
        const article = postDoc.querySelector('article');
        const title = article?.querySelector('.article-h1, .article-h1-bn')?.textContent.trim();
        if (article && title) {
          const publishedAt = article.dataset.publishedAt || '';
          const dateLabel = article.querySelector('.article-date')?.textContent.trim() || '';
          const dateTime = Date.parse(publishedAt) || Date.parse(dateLabel) || 0;
          posts.push({ id: match[1], article, title, dateLabel, dateTime });
        }
      }

      posts.sort((a, b) => b.dateTime - a.dateTime);

      grid.replaceChildren();
      if (!posts.length) {
        grid.append(make('p', 'home-blog-empty', 'No published posts yet. Check back soon.'));
        return;
      }

      posts.slice(0, 3).forEach(({ id, article, title, dateLabel }, index) => {
        const card = make('a', `blog-card reveal vis${index ? ` d${index}` : ''}`);
        card.href = `blog.html#${encodeURIComponent(id)}`;
        const image = article.querySelector('.article-gallery img, .article-image img');
        const video = article.querySelector('.article-video video');
        const imageSrc = image?.getAttribute('src') || video?.getAttribute('poster') || '';
        if (imageSrc) {
          const media = make('div', 'home-blog-media');
          const thumb = make('img');
          thumb.src = imageSrc;
          thumb.alt = image?.getAttribute('alt') || `${title} video preview`;
          thumb.loading = 'lazy';
          media.append(thumb);
          card.append(media);
        }
        const tag = article.querySelector('.article-tag')?.textContent.trim() || 'Reflection';
        card.append(make('div', 'blog-tag', tag));
        card.append(make('h3', 'blog-h', title));
        if (dateLabel) {
          const date = make('time', 'home-blog-date', dateLabel);
          const rawDate = article.dataset.publishedAt;
          if (rawDate && !Number.isNaN(Date.parse(rawDate))) date.dateTime = new Date(rawDate).toISOString();
          card.append(date);
        }
        const summary = Array.from(article.querySelectorAll('.article-p'))
          .map(paragraph => paragraph.textContent.trim())
          .find(Boolean);
        if (summary) card.append(make('p', 'blog-p', summary.length > 170 ? `${summary.slice(0, 167).trimEnd()}…` : summary));
        const link = make('span', 'blog-link', 'Read article');
        const icon = make('i', 'fa-solid fa-arrow-right');
        icon.setAttribute('aria-hidden', 'true');
        link.append(icon);
        card.append(link);
        grid.append(card);
      });
    } catch (error) {
      grid.replaceChildren(make('p', 'home-blog-empty', 'Recent posts are temporarily unavailable.'));
    }
  }

  renderPosts();
})();
