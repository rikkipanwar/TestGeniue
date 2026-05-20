# TestGenie AI

AI-powered software testing automation application.

## What it does

- Accepts a target application URL
- Crawls and analyzes pages, forms, buttons, tables, and workflows
- Generates valid, invalid, edge, boundary, negative, functional, and UI test cases
- Scaffolds an automation framework based on the selected framework, tool, and language
- Produces execution reports, monitoring deltas, and git/GitHub integration hooks

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Notes

- Generated runs and artifacts are stored under `artifacts/`
- App state is stored under `.state/`
- GitHub push support requires credentials available to the server process
