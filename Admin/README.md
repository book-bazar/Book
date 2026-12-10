# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Local development

Install dependencies in both projects before starting development:

```sh
cd Api
npm ci
cd ../Admin_Web
npm ci
npm run dev
```

`npm run dev` starts both the admin frontend and a local API. The local API reads its settings from `Api/.env` and listens on port `5004` by default. Stop both processes with Ctrl+C. Use `npm run dev:frontend` to run only Vite, including when the frontend is configured to use the hosted API.

The admin frontend uses `http://localhost:5004/api` during local development unless `VITE_API_BASE_URL` is set in `Admin_Web/.env`. To use the hosted API while running the frontend locally, set `VITE_API_BASE_URL=https://bookbazar-api-1.onrender.com/api` and restart Vite. Production builds default to that hosted API URL; if the frontend host defines `VITE_API_BASE_URL`, make sure its value is the hosted API URL and redeploy the frontend because Vite embeds it at build time. See [`.env.example`](./.env.example) for the local setting.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
