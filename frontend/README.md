# Finance Planner frontend

The React application uses Vite, Bootstrap and Chart.js. In this directory, install the locked
dependencies with `npm ci`, then run `npm run dev`. The default frontend origin is
`http://localhost:5173`, with the Spring Boot API at `http://localhost:8080`.

`src/pages` contains the routed views. `src/components` contains reusable form, chart and table
components. `src/api` owns server requests and `src/auth` holds the current login session.

Run `npm test` for component and API tests, `npm run lint` for ESLint and `npm run build` for
the production bundle. See the [project README](../README.md) for authentication and configuration.
