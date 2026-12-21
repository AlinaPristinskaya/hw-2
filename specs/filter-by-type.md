# Spec: filter the list by type

ROADMAP task: "filter the list by type". Status: in progress.

## Goal

A user sees only the types of items they ask for, such as only books, or books and movies. `GET /media` accepts a type filter (PRD, Planned 1).

## Done when

1. `GET /media` accepts a query parameter `type`. Its values are the item types: `book`, `movie`, `series`, `game` (PRD rule 8).
2. The client can give one type (`type=book`) or several types by repeating the parameter (`type=book&type=movie`).
3. With `type`, the list holds only items of the given types.
4. `totalItems` and `totalPages` count only the filtered items.
5. `type` combines with `status`, `sort` and pagination. Example: `GET /media?type=book&type=movie&status=completed&sort=rating&page=2` returns page 2 of the completed books and movies, in rating order.
6. `docs/openapi.yaml` describes `type`, its values, the repeated form and the 400 for an invalid value (CLAUDE.md, Docs).
7. The same change moves the rule from "Planned" to "Business rules" in `PRD.md`.

## Edge cases

- **Invalid value**: the whole request is a 400, with the error reported for the `type` field. This covers:
  - an unknown value, such as `type=comic`;
  - a value in another case, such as `type=BOOK`;
  - an empty value, `type=`;
  - one invalid value among valid ones, such as `type=book&type=comic`.
- **Same type repeated**, such as `type=book&type=book`: 200, the same answer as `type=book`.
- **Another user's items**: never in the list, whatever the `type` value (PRD rule 18).

## Out of scope

- Several values for `status`. `status` keeps its current behaviour: one value, and a repeated `status` is a 400.
- Text search (PRD, Decisions 8).

## Open questions

1. Without `type`, does the list hold items of all types, the same as before this change?
2. When no item matches the given types, or the page is past the end, is the answer 200 with an empty `items`, the same as without `type`?
3. Does the response shape stay the same (`items`, `page`, `perPage`, `totalItems`, `totalPages`), with no field that echoes the applied types?
