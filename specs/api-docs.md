# Spec: API documentation page

ROADMAP task: "API documentation". Status: built.

## Goal

A client of the API can learn every endpoint and try it from a browser, without reading the code. The description of the API lives in the repository and stays in step with the code.

## Done when

1. `GET /docs` returns a Swagger UI page.
2. `GET /docs/openapi.yaml` returns the API description in OpenAPI format. The file is `docs/openapi.yaml` in the repository.
3. Both addresses answer without a session, in every `NODE_ENV`, production included.
4. The description covers every endpoint that exists now:
   - `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`;
   - `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`.
5. For each endpoint the page shows what it accepts, what it returns, and which errors it gives, with the rules from `PRD.md` (Business rules 1–20). Errors use the shape `{ message, errors? }`.
6. The page says which endpoints need the session cookie and that `POST /auth/login` or `POST /auth/register` sets it.
7. The request body example of `POST /auth/login` is the demo user: `demo@example.com` / `password123`. A user clicks Try it out, then Execute, and is logged in.
8. After that login, Try it out on a `/media` endpoint sends the real request to the same server, with the session cookie, and shows the real response.
9. A check fails when an endpoint exists in the code but not in `docs/openapi.yaml`, or exists in `docs/openapi.yaml` but not in the code. The check compares method and path only.
10. The **Docs** section of `CLAUDE.md` has a line: when an endpoint changes, update `docs/openapi.yaml` in the same change.

## Edge cases

- **No session**: Try it out on a protected endpoint answers 401, and the page shows that response.
- **Expired session**: the request answers 401, and the session is deleted (PRD rule 6). The user logs in again on the page.
- **Logout on the page**: `POST /auth/logout` deletes the current session only (PRD rule 7). Later protected requests answer 401.
- **No demo user** (the database has no seed): the prefilled login answers 401 with the usual failed-login message (PRD rule 4).
- **Real data**: Try it out changes the data of the server that serves the page. This includes production.
- **Another user's item**: `GET|PATCH|DELETE /media/{id}` answers 404, the same as a missing item (PRD rule 18). The description states this.
- **Planned features** (PRD "Planned"): the description leaves them out until each one ships. The task that ships a feature updates `docs/openapi.yaml`.

## Out of scope

- Checking real responses against the schemas in the description.
- Describing planned features.
- Access control for `/docs` and `/docs/openapi.yaml`.
- Any change to the behaviour of existing endpoints.

## Decisions

The owner answered the open questions:

1. The descriptions on the page are in English.
2. The page warns that Try it out changes real data, at the top of the description.
3. The 500 response `{ "message": "Internal server error" }` is described once and listed for each endpoint.
4. `POST /auth/register` has a prefilled example: `new-user@example.com` / `password123`.
5. `/docs` and `/docs/` return the page. The files the page loads are served under `/docs/`. Any other path under `/docs` returns 404 `Route not found`.

## Open questions

None right now.
