# Riyad Bin Alom — portfolio

Static portfolio for GitHub Pages. Keep the repository root as the Pages publishing directory so the existing page URLs and relative image paths continue to work.

## Design and publishing notes

- This is a static HTML/CSS/JavaScript website; no build step is required.
- Shared editorial styles and the persistent light/dark theme live in `assets/css/portfolio.css` and `assets/js/theme*.js`.
- `assets/favicon.svg` supplies the site’s initial-based browser icon.
- The Home hero uses an optional, lazily loaded Three.js curiosity constellation on capable desktop devices. It stays a readable portrait and HTML page when WebGL, reduced-motion preferences, mobile resource limits, or the CDN prevent the scene from loading.
- Blog posts remain HTML blocks surrounded by `POST:<id>:START/END` comments in `blog.html`. The feed reads older blocks and newer `data-post-format="2"` posts, so existing permalinks and posts remain compatible. The page adds topic filters, search, expandable reading, a five-post “show more” control, and an image lightbox. Admin-created posts use the same marker source of truth.
- Admin photo replacement continues to write the existing JPEG paths. See [`PHOTO-GUIDE.md`](PHOTO-GUIDE.md) for crop, resolution, compression, and face-safe framing guidance.
- `nirab-sakshi.html` is a standalone Bengali story and is intentionally separate from the main navigation. `snake-game.html` and `pong.html` retain their independent arcade presentation.

## Pages

- `index.html` is the home page.
- `about.html`, `skills.html` (also available through `skill.html`), `blog.html`, `lab.html`, and `contact.html` are the main sections.
- `admin.html` is the owner’s content panel. The `Site owner` link in page footers opens it.

## Assets

- `assets/css/portfolio.css` contains shared public-site styling.
- `assets/js/home-blog.js` builds the home-page blog cards from the published post blocks in `blog.html`. The post blocks marked `POST:<id>:START/END` are the source of truth, so removing a post in the admin panel also removes it from Home.
- `assets/js/blog-feed.js` enhances the static Blog page; without JavaScript, the authored articles remain readable as ordinary HTML. `assets/js/admin-blog-v3.js` adds an eight-image composer with required alt text, captions, client-side image compression, a video poster, and legacy post editing.
- `uploads/` stores media used by blog posts.
- `social.json` is the source of truth for public social links; `assets/js/social-links.js` applies those links to the social icons.

## Admin access

The panel writes changes through the GitHub Contents API. Connect it with a fine-grained GitHub token restricted to this repository and the minimum Contents permissions required. The token is used in the browser; never put a token in a committed file or share the admin session on a device you do not control.

GitHub Pages may take a short time to publish a commit made from the panel.

Blog text and new/replaced media are published in one Git commit through GitHub's Git Data API. The editor checks that `blog.html` has not changed since it was loaded; on a conflict, reload the post list before retrying. Removed media is deleted only when no remaining post refers to it and GitHub's repository tree confirms the path exists. Video uploads are limited to 20 MB and total prepared media per post to 24 MB. Admin remains a browser-side convenience gate, and its GitHub token is entered at runtime in the browser; never commit a token or password.
