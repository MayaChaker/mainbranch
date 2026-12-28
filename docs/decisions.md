# Decisions

Short records of the important technical decisions in MainBranch: what was decided, why, and what was rejected. Newest decisions go at the bottom. If a decision changes, add a new entry that replaces the old one instead of editing history.

---

## 001 — Rendering strategy per route

Date: 2026-09-25
Decision: Static for `/signin`; ISR for `/`, `/communities/[slug]`, `/blogs/[slug]`, `/profile/[username]`; Dynamic for `/communities`, `/blogs`, `/dashboard`, `/bookmarks`, `/settings`, `/create`, `/blogs/[slug]/edit`.
Why: the question is "who sees what". Same content for everyone → cache it (ISR, revalidated when the data changes). Content that depends on the user or on the URL query → Dynamic.
Rejected: one strategy everywhere.

## 002 — Personal parts of cached pages are client islands

Date: 2026-09-25
Decision: `BookmarkButton`, `JoinLeaveButton` and owner actions are small client components that ask the server for the user's state.
Why: the page stays ISR and fast; only the button depends on the user.
Rejected: making the whole page Dynamic because of one button.

## 003 — Membership is its own collection

Date: 2026-09-25
Decision: `Membership { userId, communityId, joinedAt }`.
Why: a community can have thousands of members. An array inside Community grows without limit (16MB document cap) and is loaded on every page view. One small document per join answers every membership question with an indexed query.
Rejected: `members[]` inside Community, `communities[]` inside User.

## 004 — Bookmark is its own collection

Date: 2026-09-25
Decision: `Bookmark { userId, postId, createdAt }`.
Why: same pattern as Membership. A user can save unlimited posts, and `/bookmarks` needs pagination sorted by date.
Rejected: `bookmarks[]` inside User.

## 005 — Embed only small, bounded lists

Date: 2026-09-25
Decision: `skills[]` inside User and `topics[]` inside Community/Post are embedded. Posts, comments, members and bookmarks are referenced.
Why: rule of thumb — if a list has a limit and is always read with its parent, embed it; if it can grow without limit, reference it.

## 006 — Topics are a fixed list in code

Date: 2026-09-25
Decision: `constants/topics.ts`, validated with `z.enum(TOPICS)`.
Why: there is no "create topic" requirement; filters need a known set of values.
Rejected: a Topic collection (would need an admin to manage it).

## 007 — Deleting a post is a hard delete with cascade

Date: 2026-09-25
Decision: deleting a post also deletes its comments and bookmarks, inside one MongoDB transaction.
Why: MongoDB has no automatic cascade; a transaction prevents half-finished deletes and orphaned bookmarks.
Rejected: soft delete (`deletedAt`) — every query would need a filter; not needed for the MVP.

## 008 — Username is editable

Date: 2026-09-25
Decision: generated on first sign-in, editable in `/settings`. Zod `^[a-z0-9-]{3,20}$`, unique, `409 Conflict` if taken. Old profile links break (like GitHub).
Why: Google sign-in gives no username, so users need to choose a better one.

## 009 — Auth.js with MongoDB adapter and JWT sessions

Date: 2026-09-25
Decision: the adapter stores `users` and `accounts`; our User model adds `username`, `headline`, `bio`, `skills` on the same collection. Sessions use JWT. Same email from GitHub and Google is not linked automatically.
Why: no database read on every request; not auto-linking accounts is the safer default.

## 010 — Where data is read and written

Date: 2026-09-25
Decision: pages read data by calling `lib/` directly from Server Components. Route Handlers are used for every mutation and for reads the browser needs.
Why: no extra HTTP hop for server rendering; one clear HTTP boundary for everything the browser can call.

## 011 — Authorization lives next to the data

Date: 2026-09-25
Decision: three layers — `proxy.ts` redirects (UX), protected pages check `auth()` (UX), Route Handlers check every request (security). Order: session 401 → input 400 → resource 404 → ownership 403. User and author ids always come from the session, never from the request body.
Why: anyone can call the API directly; hidden buttons are not security.

## 012 — `/api/users/me` instead of `/api/users/[id]`

Date: 2026-09-25
Decision: profile updates go to `/api/users/me`; the server takes the user from the session.
Why: there is no id in the URL to change, so nobody can edit another profile.

## 013 — Join and bookmark are idempotent

Date: 2026-09-25
Decision: joining twice or saving twice returns `200`, not an error.
Why: a double click on a slow network should not show an error for something that succeeded.

## 014 — MVP scope trims

Date: 2026-09-25
Decision: "Trending topics" shows the fixed topic list; "Developers to discover" and "Related posts" are after the MVP.
Why: the brief says not to add features only to make the project larger. Trending is listed as a bonus.

## 015 — Blog content is Markdown without raw HTML

Date: 2026-09-25
Decision: a plain textarea; content is stored as Markdown and rendered with formatting. Raw HTML is not rendered.
Why: developer posts need code blocks; blocking raw HTML prevents XSS. A rich editor is a bonus.

## 016 — Repo root is this folder directly, no nested subfolder

Date: 2026-09-25
Decision: run `create-next-app` directly inside `d:\2026\MainBranch` instead of creating a nested `mainbranch/` subfolder.
Why: the GitHub repo is meant to map 1:1 to this folder; a nested subfolder would just duplicate the name for no benefit.
Rejected: `npx create-next-app@latest mainbranch` (creates `MainBranch\mainbranch\...`).

## 017 — MobileMenu is a client island inside the server Navbar

Date: 2026-09-27
Decision: below `md` the Navbar hides its links and auth buttons and renders `<MobileMenu />`, a small `"use client"` component that toggles the same links with `useState`. It closes when any link inside it is clicked.
Why: the open/closed state needs the browser, but the rest of the Navbar does not; keeping only the toggle on the client keeps the Navbar a Server Component (see §9 of the plan). Adds MobileMenu to the list of client components.
Rejected: making the whole Navbar `"use client"`; a CSS-only toggle (harder to make accessible and to close on navigation).

## 018 — Atlas network access is open, protected by credentials

Date: 2026-09-30
Decision: the Atlas IP Access List allows `0.0.0.0/0`. The app connects as `mainbranch-app`, a database user with `readWrite` on the `mainbranch` database only, using a long autogenerated password stored in `.env.local` locally and in Vercel environment variables in production.
Why: Vercel serverless functions have no fixed outbound IPs on the free plan, and the local ISP rotates the public IP on every request, so an IP allowlist cannot work. Security relies on the credentials, TLS, and least privilege instead.
Rejected: a single IP or `213.204.67.0/24` range (breaks on Vercel and when the ISP changes range); static egress IPs or private networking (paid plans).

## 019 — Separate databases for development and production

Date: 2026-10-02
Decision: the same Atlas cluster holds two databases. `mainbranch` is used only by Vercel Production. `mainbranch-dev` is used by local development and by Vercel Preview deployments. Each database has its own database user with `readWrite` on that database only (`mainbranch-app` and `mainbranch-dev-app`). The seed script is idempotent: it upserts by slug and never deletes data.
Why: test data created while developing or reviewing a pull request must never appear on the live site, and a bug in a delete route must not touch production data. A separate user per environment means a leaked local password cannot reach production. Upserting makes the seed safe to run many times.
Rejected: one shared database (test data leaks into production); a second cluster (only one free M0 cluster per project); a seed that wipes collections first (would delete real users' data).

## 020 — Tests are part of every milestone

Date: 2026-11-25
Decision: automated tests move from bonus (after the MVP) into the plan, written in the same branch as the feature. Layers: static (ESLint, `tsc`), unit and integration (Vitest), component (Testing Library), end-to-end (Playwright on desktop and mobile, Chromium, Firefox and WebKit), accessibility (axe), security (authorization matrix and XSS cases), performance (Lighthouse on the main public pages), smoke test after deploy, and a manual checklist for real OAuth. GitHub Actions runs the automated checks on every PR, and `main` requires them to pass. Every bug fix starts with a test that reproduces the bug. Integration tests use a temporary in-memory MongoDB replica set, and E2E uses its own temporary database; tests never connect to `mainbranch` or `mainbranch-dev`. E2E signs in with a test session, not through GitHub or Google.
Why: the rules that matter most (401/403, ownership, idempotent join, cascade delete) are enforced on the server, so each one should have a test that proves it. A replica set is required because the cascade delete uses a transaction. Tests lower the risk of bugs; they cannot prove that there are none.
Rejected: all tests at the end (bugs are found late); a 100% coverage target (measures lines run, not rules checked); load tests (the free Atlas and Vercel tiers would limit the result); visual regression (the design is still changing); automating real provider sign-in (unreliable, and needs real accounts).
Replaces: the "tests for critical business rules" bonus item in the plan.

## 021 — Fonts are stored in the repository

Date: 2026-11-25
Decision: Newsreader (normal and italic), Inter and JetBrains Mono are loaded with `next/font/local` from `app/fonts/` (latin files only), with their OFL licenses. The CSS variable names do not change.
Why: with `next/font/google`, the dev server downloaded the fonts and returned 500 when the network dropped. Local files make development, builds and CI independent of Google.
Rejected: restarting the dev server each time (not reliable); a `<link>` to Google Fonts (extra request from every visitor, worse for privacy); system fonts (changes the approved design).

## 022 — Production gets the communities only

Date: 2026-11-27
Decision: a separate script, `npm run seed:communities`, upserts the community list by slug and may run against production. The full `npm run seed` (demo user and sample posts) still refuses the `mainbranch` database. Both scripts share one tested function, `seedCommunities`.
Why: the live site needs communities before Milestone 4, but nothing fake: every post on production must have a real author. Upserting by slug means the script can be run again (for example after a network drop) without creating duplicates, and it never deletes communities that already exist.
Rejected: running the full seed on production (fake user and posts on the live site); an admin page to create communities (not in the brief); inserting the communities by hand in Atlas (not repeatable, no review).

## 023 — Light "ivory and forest green" design direction

Date: 2026-11-27
Decision: the app moves from the dark olive theme to a light theme: ivory background (#F5F0E6), forest green for text accents and primary actions (#1E3A2B), brass for small highlights (#9C7A3C, darker #7A5E2C for text so it passes 4.5:1), Fraunces for display text (local file, OFL), Inter for UI, JetBrains Mono for small labels. Radius 10px for controls and 18px for containers. Pages use cards with soft hover lift, a small developer illustration (inline SVG, `aria-hidden`) and short CSS animations; every animation stops when the system asks for reduced motion.
Why: the dark direction was rejected in review several times. Thirteen mockups were compared on a design canvas, and this one ("F3 — realistic and inviting") was chosen because it feels organised and welcoming and shows what happens inside a community. The colors are semantic tokens, so the switch changed the values in `globals.css` and almost no component code.
Rejected: the dark olive theme (felt cold and generic); bold multi-colored cards (looked like a template); black and gold "luxury" styles (too formal for a community); fake activity and member numbers on the live site: the design shows them only where real data exists (member counts now, latest posts after Milestone 5).
Replaces: the dark palette and Newsreader font in planning 3.6.5.

## 024 — Product layout instead of a landing page

Date: 2026-12-27
Decision: the app uses a product layout: a white header with search and the account actions, a left menu (Home, Communities, Bookmarks and the community list), a feed of posts in the middle and a right column with suggestions. Neutral light colors (zinc greys on #F6F6F4), one green accent (#15803D), Inter for all text and JetBrains Mono for topics only. Radius 8px for controls and 10px for panels. No illustrations, no decorative fonts. Dates are shown as fixed dates, because pages are cached.
Why: the ivory design from decision 023 still read as a demo: a marketing hero, a cartoon illustration, many rounded cards and playful copy. Real community products open on content. Three options were compared on a design canvas, and this one was chosen.
Rejected: a publication layout (better for reading, weaker for communities); a dark developer-tool theme (harder to read for long posts).
Replaces: decision 023 (palette, Fraunces, illustration and animations).

## 025 — Obsidian: a dark developer world

Date: 2026-12-27
Decision: the app uses a dark "Obsidian" theme on top of the product layout from decision 024: near-black background (#050607), dark panels, one green accent (#3DDC97), Inter and JetBrains Mono. The home page opens with plain copy and a git graph of the site drawn from real data: `main` in the middle, one branch per community and one commit dot per post, shown with a light CSS 3D tilt. Then the latest posts and the community list. Developer habits show in small places: communities written as `react/`, the search placeholder "grep communities", the `~/feed` menu.
Why: the light product layout was clear but felt plain. The goal is a place that feels made for developers and looks premium. Five mockups were compared on a design canvas and this one was chosen. A review of the first build found template habits (two-tone headline, pulsing badge, numbered feature grid, glow buttons, a decorative cube, a marquee, a closing CTA banner, three-part slogans, a fake post hash). They were removed: every element now shows real data or has a job.
Rejected: a landing page with a feature grid and a decorative 3D cube (read as generated); a terminal-only look (harder to read for long posts); a violet "aurora" glass theme (felt less like a developer tool); a 3D orbit hero (more motion than the content needs).
Update (same day): the hero shows a realistic, interactive 3D Earth made with three.js. A custom shader blends the NASA Blue Marble day image with the NASA city lights at night along the line where the sun sets, adds sun glint on the oceans and a thin blue rim; clouds are drawn in code from noise. The canvas is transparent, so the planet sits on the page background, with a soft blue halo as its edge. Tech hubs (Beirut included) and arcs between them use the community colours. Drag to spin, hover a hub to see its name. The hubs are well-known tech cities, not user locations: MainBranch does not store where users live. three.js and the two images (about 2 MB) load only in the browser, after the page, so the cached page stays fast; without WebGL a flat glow shows instead, and motion stops when reduced motion is on. Image credits are in public/earth/CREDITS.txt. Rejected: a flat git graph and a dotted globe (read as plain lines and dots); React Three Fiber (one more layer to learn and explain for a single scene).
Replaces: the light colors of decision 024. The layout and the shared grid stay.

Update (same day): the accent changed from the bright #3DDC97 to a darker forest green taken from the land on the globe: #2F6F3E for buttons, #3A8249 on hover and #7BC285 for green text on the dark background. The bright green looked loud next to the realistic Earth. Each community shows its real technology logo (React, Next.js, Node.js, Python, Docker from Simple Icons, CC0) in its brand colour; Mobile and Career have simple outline icons because they are not one technology. Demo posts use free Unsplash photos and demo authors use illustrated avatars (DiceBear, CC0), not photos of real people; credits are in public/seed/CREDITS.txt.

## 026 — Profile changes refresh the cached pages and the session

Date: 2026-12-27
Decision: `PATCH /api/users/me` saves only the fields that changed. A bio, headline or skills change refreshes only `/profile/[username]`. A name or username change refreshes every cached page (`revalidatePath("/", "layout")`), because the name and the profile link appear on posts, comments and community pages. After a save, `/settings` calls `update()` from Auth.js; the `jwt` callback then reads the name and username again from the database and ignores any data sent from the browser. Posting, editing, deleting, joining and leaving refresh the author's profile page.
Why: the profile is ISR (decision 001), so without this it would show old data for up to five minutes, and links in the menu would point to the old username. Reading the database instead of trusting `update()` data means nobody can put another username in their session.
Rejected: making the profile page dynamic (every visit would hit the database for a page that rarely changes); trusting the data passed to `update()` (Auth.js warns that it comes from the client).

## 027 — Vitest without the file module cache

Date: 2026-12-27
Decision: `fsModuleCache: false` in vitest.config.mts.
Why: Vitest 5 caches transformed files in node_modules/.vitest-cache by default. On Windows, runs failed after new test files were added ("Cannot read properties of undefined (reading 'config')") until the cache was deleted. Without the cache the whole suite takes about 13 seconds instead of 4, which is fine for correct results.
Update 2026-12-28: a similar error ("failed to find the current suite" / "failed to find the runner") still shows up now and then on the first run after files change. Deleting `node_modules/.vite-temp` (a stale bundled config) and running again fixes it; it never failed twice in a row after that. Still to investigate.

## 028 — "What's new": news stories saved by an hourly sync

Date: 2026-12-28
Decision: the home page opens, after the hero, with a "What's new" grid of image cards: releases and news from official feeds (Next.js, React, Node.js, Python, Claude Code, OpenAI, Hugging Face, Google, GitHub, Docker, React Native) and AI stories from the Hacker News front page, each with its source, date, an Official / Preview / News label, its community and a Discuss link. `lib/news/sync.ts` reads every feed with `fast-xml-parser`, keeps the 5 newest stories of each source and saves them in a `Story` collection (unique `url`, upsert). The share image comes from the feed, or else from the story page's `og:image`, read once. `POST /api/news/sync` runs the sync for a caller with `NEWS_SYNC_SECRET` (compared in constant time); a GitHub Actions schedule calls it every hour; `npm run news:sync` does the same from a laptop. The home page reads the stories from the database and stays ISR. A new "AI & Machine Learning" community (`ai/`) holds AI stories.
Why: stories are saved so a discussion keeps its story after the story leaves the feed. Vercel's free plan runs its own cron only once a day; GitHub runs one hourly for free. Fetching feeds while rendering would make the home page wait for, or fail with, the slowest site. Only stable releases are kept (canary, beta and rc are dropped; Node.js alphas show as Preview), at most two cards per source, so one busy feed cannot fill the grid.
Security: only http(s) links and images are saved (a feed could hold `javascript:` links). Story pages are opened only on the feed's own site, so a link posted on Hacker News cannot make our server call internal addresses (SSRF). Feed HTML is turned into plain text, never rendered. Images use a plain `<img>`, not `next/image`: allowing every outside host in the image optimizer would make it an open proxy.
Rejected: Vercel Cron (daily only on the free plan); fetching in the page (slow and fragile); official sources only (the AI world moves on news sites too); a paid news API (a key to keep secret, limits, and no need).

## 029 — Story pages with a discussion and sharing

Date: 2026-12-28
Decision: each story has a page, `/news/[id]`: the image, source, date and label, the feed summary, official resources for its community, and a discussion. Comments use the existing `Comment` model: a comment belongs to a post **or** a story (`postId` XOR `storyId`, checked in a pre-validate hook), and `parentId` allows one level of replies; deleting a comment deletes its replies. A sidebar holds the source link, share buttons (the phone's share sheet, copy link, X, LinkedIn), the community and "More in #topic". `generateMetadata` gives link previews (Open Graph and X cards). The page is ISR (`revalidate 300`); the discussion fetches the newest comments with `no-store` once on screen. On phones the home page shows 4 stories and a "Show more" button.
Why: a story is only worth opening if there is something to read and someone to talk to. One comment model for posts and stories keeps one API style, one rule for who may delete, and one place to change. One reply level keeps threads readable on a phone. Sharing points to our page, not the source, so shared links bring people to the discussion.
Security: official resources are a fixed, hand-checked list (`lib/news/resources.ts`), never links written by an AI. A reply must belong to the same story as its parent. Only the author can delete a comment.
Rejected: a separate StoryComment model (two copies of the same code); unlimited reply depth (hard to read on phones); sharing the source link (no discussion).

## 030 — AI notes on stories, written once and stored

Date: 2026-12-28
Decision: a story can have notes: what it means, advice for developers ("if you are X, do Y"), the good and the watch-outs, and resource picks, labelled "AI summary · check the source". Two ways write them, and both pass the same checks (`cleanInsights`: at most three items per list, resource ids only from our list):
1. The Claude API (`lib/news/insights.ts`): Claude Opus 5.6 reads the article with the `web_fetch` server tool, limited to the story's own site, and answers in a fixed JSON schema (structured outputs). Server-side fallbacks retry a declined story on another model. `POST /api/news/insights`, protected by the sync secret, writes one story per call; the hourly workflow calls it up to 3 times. A story Claude declines is not tried again; a network error is retried next hour.
2. By hand in a Claude Code session: the articles are read, the notes are written to a JSON file and saved with `npm run news:notes-import` (stored with model "claude-code").
The API path is built and tested but off: `ANTHROPIC_API_KEY` is not set on Vercel, because the project has no budget for it (about 2 cents per story). The page hides the notes section when a story has none.
Why: notes are written once, when a story is new, not when someone opens the page, so visitors never wait and the cost does not grow with traffic. Claude reads the article on Anthropic's servers, so our server never fetches an address a feed gave us. The import path gives real notes now, for free, with the same checks.
Rejected: generating notes on page view (slow, and the cost grows with visits); user-written tips only (empty pages until there are users; may be added later); letting the AI write resource links (they can be made up).

## 031 — "Your stack": the home news follows the communities you joined

Date: 2026-12-28
Decision: for a signed-in user, the "What's new" grid opens on a **Your stack** filter: stories of the communities they joined. "All" and the topic chips stay one click away. A user who joined nothing sees "Join communities to see the news of your stack first". The home page stays ISR and the same for everyone; the browser asks `GET /api/users/me/communities` (session only, `no-store`) for the user's community slugs and filters the cards. The page loads 18 stories and shows at most 9, so a filter still fills the grid. If the user already clicked a chip before the answer arrives, the filter is not changed under them.
Why: the section is called "What's new in your stack", and joining a community should change what you see. Reading the session on the server would make the home page dynamic for every visitor; one small request after load keeps it cached and fast.
Rejected: a dynamic, per-user home page (slower for everyone, no ISR); a separate "Following" page (one more place to look); hiding other news entirely (new users would see an empty page).

## 032 — One search for posts, news, communities and developers

Date: 2026-12-28
Decision: the navbar search ("grep anything") and the mobile menu search open `/search?q=`, a page with four sections: posts, news, communities and developers. `lib/search.ts` runs the four lookups at the same time (`Promise.all`) and shows 5 results per section; posts and communities link to their own pages ("See all") with the same search. Posts and communities reuse their existing search; news match the title or summary; developers match the name, username or bio, and only people with a public profile (a username) appear. The text is always matched as plain text (`escapeRegex`) and is at most 50 characters. News dates show the year, because a search mixes old and new stories.
Why: a developer looking for "react" wants the posts, the news, the community and the people who work with it, not to guess which page to search first. Reusing the existing searches keeps one behaviour per kind of content.
Security: only public fields of people are read (never the email). Plain-text matching means a query like `.*` cannot match everything or slow the database down.
Rejected: MongoDB Atlas Search (better ranking, but a search index to set up and explain, for a small amount of data); searching inside post bodies (slow without a text index, and titles and summaries are enough to find a post).

## 033 — Notifications for comments and replies, without a live connection

Date: 2026-12-28
Decision: a `Notification` is created when someone comments on your post ("post-comment") or replies to your comment ("comment-reply"). Nobody is notified about their own comment, and a new top-level comment on a story notifies nobody (stories have no author on MainBranch). Notifications are created inside `addComment` and deleted inside `deleteComment` (with the comment's replies), so every API that adds or removes a comment keeps them right. A bell in the navbar (desktop and phones) shows the unread count, asked for with `GET /api/notifications` on every page change. `/notifications` lists the 50 newest; once the page is on screen, it calls `POST /api/notifications/read` and the bell clears. The list is read in four queries whatever its length (notifications, then people, posts and stories in parallel).
Why: replies only matter if people know about them; this is what brings someone back to a discussion. Creating them next to the comment means no route can forget. Marking read with a POST from the browser, not while rendering the page, means a prefetched link to /notifications cannot mark anything read.
Rejected: live updates with WebSockets or server-sent events (needs a server that stays connected; Vercel functions are short-lived, and a refresh on every page is enough here); polling every few seconds (requests for nothing most of the time); email notifications (an email service and unsubscribe rules, later maybe).
