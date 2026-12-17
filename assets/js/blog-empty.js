(() => {
  const main = document.querySelector('.blog-layout main');
  const empty = document.getElementById('blogEmptyState');
  if (!main || !empty) return;
  const posts = main.querySelectorAll('article.article');
  empty.classList.toggle('show', posts.length === 0);
})();
