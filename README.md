# Ujwala News (MERN)

A modern news site inspired by Al Jazeera's layout and UX, built with the MERN stack.

Important: This project is design-inspired. Do not copy copyrighted text, media, or brand assets from third parties.

## Structure

- `server/` Express + TypeScript + MongoDB API
- `client/` React + Vite + TypeScript frontend
- `shared/` Shared TypeScript types

## Quick start

1) Install dependencies (run in each folder):

```
# In server/
npm install

# In client/
npm install
```

2) Environment

```
# server/.env
PORT=4000
MONGO_URI=mongodb://localhost:27017/ujwala_news
CORS_ORIGIN=http://localhost:5173
```

3) Run dev servers

```
# In server/
npm run dev

# In client/
npm run dev
```

The client will run at http://localhost:5173 and the API at http://localhost:4000.

## MVP Features

- Home feed with featured and latest articles
- Categories and tags
- Article pages with related content
- Search
- Author pages
- Basic admin endpoints (to be expanded to a CMS)
- Responsive layout and SEO-friendly metadata

## License

Copyright (c) 2025 Ujwala News. All rights reserved.
