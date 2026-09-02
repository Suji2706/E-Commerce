# TODO - Blog Platform with Comments

## Step 1: Backend design check
- [ ] Read current `backend/server.js` behavior (auth/products/orders).
- [ ] Map required blog APIs (auth, posts CRUD, comments).

## Step 2: Implement backend JSON persistence
- [ ] Create/initialize `backend/data/users.json`, `posts.json`, `comments.json`.
- [ ] Implement register/login with JWT.
- [ ] Implement protected routes + role/ownership checks.
- [ ] Implement posts CRUD endpoints.
- [ ] Implement comments endpoints.

## Step 3: Implement frontend
- [ ] Add pages: Register, Posts list, Post detail (comments), New post, Edit post.
- [ ] Update router + auth handling in `frontend/src/App.jsx`.
- [ ] Update `frontend/src/pages/LoginPage.jsx` for new API.

## Step 4: Integrate UI ↔ API
- [ ] Wire fetch calls for posts list/detail/comments.
- [ ] Wire create/edit/delete post.
- [ ] Wire add/delete comment.

## Step 5: Run & verify
- [ ] Start backend and frontend.
- [ ] Smoke-test: register/login, create/edit/delete post, add comments.

