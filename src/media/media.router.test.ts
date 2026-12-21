import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media?sort", () => {
  beforeEach(async () => {
    // Created in this order, so "Hades" is the newest.
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });
    await agent.post("/media").send({ title: "Alien", type: "movie" });
    await agent
      .post("/media")
      .send({ title: "Lost", type: "series", status: "completed", rating: 3 });
    await agent
      .post("/media")
      .send({ title: "Tetris", type: "game", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "completed", rating: 5 });
  });

  function titles(res: request.Response): string[] {
    const body = res.body as { items: { title: string }[] };
    return body.items.map((item) => item.title);
  }

  it("lists by rating, unrated last, ties newest first", async () => {
    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Hades", "Dune", "Lost", "Tetris", "Alien"]);
  });

  it("lists newest first with sort=newest, the same as the default", async () => {
    const byDefault = await agent.get("/media");
    const newest = await agent.get("/media?sort=newest");

    expect(titles(newest)).toEqual([
      "Hades",
      "Tetris",
      "Lost",
      "Alien",
      "Dune",
    ]);
    expect(titles(newest)).toEqual(titles(byDefault));
  });

  it("combines sort with the status filter", async () => {
    const res = await agent.get("/media?status=completed&sort=rating");

    expect(titles(res)).toEqual(["Hades", "Dune", "Lost", "Tetris"]);
  });

  it("gives the newest order for a status without ratings", async () => {
    await agent.post("/media").send({ title: "Halo", type: "game" });

    const res = await agent.get("/media?status=planned&sort=rating");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Halo", "Alien"]);
  });

  it("pages through the sorted list with unchanged totals", async () => {
    const first = await agent.get("/media?sort=rating&perPage=2&page=1");
    const second = await agent.get("/media?sort=rating&perPage=2&page=2");
    const newest = await agent.get("/media?sort=newest&perPage=2&page=2");

    expect(titles(first)).toEqual(["Hades", "Dune"]);
    expect(titles(second)).toEqual(["Lost", "Tetris"]);
    expect(second.body).toMatchObject({ totalItems: 5, totalPages: 3 });
    expect(newest.body).toMatchObject({ totalItems: 5, totalPages: 3 });
  });

  it.each([
    ["an unknown value", "sort=title"],
    ["a value in another case", "sort=RATING"],
    ["an empty value", "sort="],
    ["a repeated parameter", "sort=rating&sort=newest"],
  ])("rejects %s", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });
});

describe("GET /media?type", () => {
  beforeEach(async () => {
    // Created in this order, so "Heat" is the newest.
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });
    await agent.post("/media").send({ title: "Alien", type: "movie" });
    await agent
      .post("/media")
      .send({ title: "Lost", type: "series", status: "completed", rating: 3 });
    await agent.post("/media").send({ title: "Hades", type: "game" });
    await agent.post("/media").send({
      title: "Solaris",
      type: "book",
      status: "completed",
      rating: 4,
    });
    await agent
      .post("/media")
      .send({ title: "Heat", type: "movie", status: "completed", rating: 2 });
  });

  function titles(res: request.Response): string[] {
    const body = res.body as { items: { title: string }[] };
    return body.items.map((item) => item.title);
  }

  it("lists only items of one type", async () => {
    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Solaris", "Dune"]);
    expect(res.body).toMatchObject({ totalItems: 2, totalPages: 1 });
  });

  it("lists only items of several types", async () => {
    const res = await agent.get("/media?type=book&type=movie");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Heat", "Solaris", "Alien", "Dune"]);
  });

  it("lists items of all types without type", async () => {
    const res = await agent.get("/media");

    expect(titles(res)).toEqual([
      "Heat",
      "Solaris",
      "Hades",
      "Lost",
      "Alien",
      "Dune",
    ]);
  });

  it("counts only the filtered items in the totals", async () => {
    const res = await agent.get("/media?type=book&type=movie&perPage=3");

    expect(titles(res)).toEqual(["Heat", "Solaris", "Alien"]);
    expect(res.body).toMatchObject({ totalItems: 4, totalPages: 2 });
  });

  it("combines type with status, sort and pages", async () => {
    const res = await agent.get(
      "/media?type=book&type=movie&status=completed&sort=rating&perPage=2&page=2",
    );

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Heat"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("returns an empty page when no item matches", async () => {
    const res = await agent.get("/media?type=series&status=planned");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      items: [],
      page: 1,
      perPage: 20,
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("returns an empty page past the end", async () => {
    const res = await agent.get("/media?type=book&page=5");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], totalItems: 2, totalPages: 1 });
  });

  it("gives the same answer for a repeated type as for one type", async () => {
    const once = await agent.get("/media?type=book");
    const twice = await agent.get("/media?type=book&type=book");

    expect(twice.status).toBe(200);
    expect(twice.body).toEqual(once.body);
  });

  it("leaves out another user's items of the same type", async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Emma", type: "book" });

    const res = await agent.get("/media?type=book");

    expect(titles(res)).toEqual(["Solaris", "Dune"]);
  });

  it.each([
    ["an unknown value", "type=comic"],
    ["a value in another case", "type=BOOK"],
    ["an empty value", "type="],
    ["an invalid value among valid ones", "type=book&type=comic"],
  ])("rejects %s", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
