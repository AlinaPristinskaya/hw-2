# PRD: mediateka-api

Status: draft, written from the code and the owner's answers.

## Product

mediateka-api is a REST API where a person keeps a private list of books, movies, series and games. For each item they track whether it is planned, in progress or completed, and they rate what they have completed.

There is no frontend. Clients call the API with `curl` or another HTTP client.

## Users

- One person who keeps a personal list of books, movies, series and games.
- Many such people can have accounts, but users never see each other's items.
- This is a learning project. All data is fictional.

## Features

- **Accounts**: register with email and password, log in, log out, read the current user (`/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me`).
- **Sessions**: a login sets an HTTP-only session cookie that is valid for 7 days.
- **Media items**: create, read one, update, delete (`/media`, `/media/:id`).
- **List**: the user's items, newest first or by rating, with status and type filters and pagination (`page`, `perPage`, `totalItems`, `totalPages`).
- **Completion tracking**: the API sets and clears the completion date and keeps the rating consistent with the status.

## Business rules

### Accounts and sessions

1. Email must be a valid address. It is stored and compared in lower case.
2. Email is unique. Registration with a taken email returns 409.
3. A password at registration has at least 8 characters.
4. A failed login returns the same 401 message whether the email is unknown or the password is wrong.
5. Registration logs the user in.
6. A session lasts 7 days from login. An expired session is rejected and deleted when it is used.
7. Logout deletes the current session only.

### Media items

8. An item has a title, a type and a status. Type is one of: book, movie, series, game. Status is one of: planned, in_progress, completed.
9. The title is trimmed and has 1 to 100 characters.
10. A new item without a status is `planned`.
11. A rating is a whole number from 1 to 5.
12. Only a completed item can have a rating. A rating for any other status is a 400.
13. When an item becomes completed, its completion date is set to now.
14. While an item stays completed, its completion date does not change, and its rating stays unless a new rating is sent.
15. When an item stops being completed, its rating and completion date are cleared.
16. The client cannot set the completion date directly.
17. An update must change at least one field. Unknown fields are rejected.
18. A user can read, change and delete only their own items. Another user's item returns 404.
19. The list is sorted newest first by default. Default page size is 20, maximum 100.
20. Deleting a user deletes their sessions and items.
21. The list can be sorted by rating (`sort=rating`): highest rating first, items without a rating last, items with the same rating newest first. `sort=newest` is the default. Any other value, an empty value or a repeated `sort` is a 400.
22. The list can be filtered by one or more types (`type=book&type=movie`). Without `type`, the list holds items of all types. A repeated type counts once. An unknown value, a value in another case or an empty value is a 400, also among valid values. `totalItems` and `totalPages` count only the filtered items. The filter combines with `status`, `sort` and pagination.

## Planned

Not built yet. The owner asked for these.

1. A completed item must have a rating. Creating a completed item or changing an item to completed without a rating is a 400. This replaces the current behaviour, where the rating is optional. When this change ships, completed items already stored without a rating move back to `in_progress`, and their completion date is cleared.

## Decisions

The owner confirmed these. Each one keeps the current behaviour.

1. A user may have two items with the same title and type.
2. The type of an item may change after creation.
3. A session is not extended when it is used. It ends 7 days after login.
4. There is no logout from all sessions, no password change and no account deletion.
5. A rating is a whole number from 1 to 5, and only completed items have one.
6. A user cannot set or correct the completion date.
7. There is no limit on the number of items per user or on login attempts.
8. The list has no text search.

## Open questions

None right now.
