# GitHub Pages TSX Template

This version keeps TypeScript/TSX support intact.

## What to edit
In `vite.config.ts`, change:

```ts
base: "/my-repo-name/"
```

to your repo name.

- For a normal project repo: `"/your-repo-name/"`
- For `username.github.io`: `"/"`

## Commands
```bash
npm install
npm run dev
npm run deploy
```

## GitHub Pages settings
In your GitHub repo:
- Settings
- Pages
- Deploy from a branch
- Branch: `gh-pages`
- Folder: `/ (root)`

## Notes
- Your uploaded app has been placed into `src/App.tsx`
- The UI helper components it imports are in `src/components/ui/`
- If you add more dependencies later, install them before building
