# Spec: sort the list by rating

ROADMAP task: "sort the list by rating". Status: in progress.

## Goal

A user sees their best-rated items first. `GET /media` keeps newest first as the default order, and the client can ask for rating order instead (PRD, Planned 2).

## Done when

1. `GET /media` accepts a query parameter `sort` with one of two values: `newest` or `rating`.
2. Without `sort`, the list is newest first, the same as before this change. `sort=newest` returns the same order.
3. With `sort=rating`, the list is ordered:
   - highest rating first;
   - items without a rating last;
   - items with the same rating, or with no rating, newest first.
4. `sort` combines with `status`. Example: `GET /media?status=completed&sort=rating` returns only completed items, in rating order.
5. Pagination applies after sorting: the whole filtered list is sorted, then cut into pages. Page 2 continues the order of page 1.
6. `totalItems` and `totalPages` are the same for every `sort` value.
7. The response shape does not change: `items`, `page`, `perPage`, `totalItems`, `totalPages`.
8. `docs/openapi.yaml` describes `sort`, its values, its default and the 400 for an invalid value (CLAUDE.md, Docs).
9. The same change moves the rule from "Planned" to "Business rules" in `PRD.md`.

## Edge cases

- **Unknown value**, such as `sort=title`: 400, with the error reported for the `sort` field, the same as an invalid `status`.
- **Wrong case**, such as `sort=RATING`: 400. Values are case-sensitive.
- **Empty value**, `sort=`: 400.
- **Repeated parameter**, such as `sort=rating&sort=newest`: 400.
- **Status without ratings**: with `status=planned` or `status=in_progress`, no item has a rating (PRD rule 12), so `sort=rating` gives the same order as `newest`. The answer is 200.
- **Completed item without a rating**: allowed today (the rating is optional). It sorts last, with the other items without a rating.
- **Empty list or a page past the end**: the same answer as without `sort`.
- **Another user's items**: never in the list, whatever the `sort` value (PRD rule 18).

## Out of scope

- Reverse order (lowest rating first) and any other `sort` value.
- A required rating for completed items (PRD, Planned 3). That is a separate change.
- The type filter (ROADMAP task "filter the list by type").
- A `sort` field in the response.

## Open questions

None right now.
