# Spec: filter the list by type

ROADMAP task: "filter the list by type". Status: built.

## Goal

A user sees only the types of items they ask for, such as only books, or books and movies. `GET /media` accepts a type filter (PRD rule 22).

## Done when

1. `GET /media` accepts a query parameter `type`. Its values are the item types: `book`, `movie`, `series`, `game` (PRD rule 8).
2. The client can give one type (`type=book`) or several types by repeating the parameter (`type=book&type=movie`).
3. With `type`, the list holds only items of the given types.
4. Without `type`, the list holds items of all types, the same as before this change.
5. `totalItems` and `totalPages` count only the filtered items.
6. `type` combines with `status`, `sort` and pagination. Example: `GET /media?type=book&type=movie&status=completed&sort=rating&page=2` returns page 2 of the completed books and movies, in rating order.
7. `docs/openapi.yaml` describes `type`, its values, the repeated form and the 400 for an invalid value (CLAUDE.md, Docs).
8. The same change moves the rule from "Planned" to "Business rules" in `PRD.md`.

## Edge cases

- **Invalid value**: the whole request is a 400, with the error reported for the `type` field. This covers:
  - an unknown value, such as `type=comic`;
  - a value in another case, such as `type=BOOK`;
  - an empty value, `type=`;
  - one invalid value among valid ones, such as `type=book&type=comic`.
- **Same type repeated**, such as `type=book&type=book`: 200, the same answer as `type=book`.
- **No matching item, or a page past the end**: 200 with an empty `items`, the same as without `type`.
- **Response shape**: unchanged: `items`, `page`, `perPage`, `totalItems`, `totalPages`. No field echoes the applied types.
- **Another user's items**: never in the list, whatever the `type` value (PRD rule 18).

## Out of scope

- Several values for `status`. `status` keeps its current behaviour: one value, and a repeated `status` is a 400.
- Text search (PRD, Decisions 8).

## Open questions

None right now.
