const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { MongoClient } = require("mongoose").mongo;
const { setTimeout: wait } = require("node:timers/promises");
const { isDay, isPrice } = require("../utils/stays");
test("Only real calendar days and positive cent prices are accepted", () => {
  assert.equal(isDay("2032-02-29"), true);
  for (const date of [
    "2031-02-29",
    "2033-11-31",
    "2030-7-01",
    "2028-01-01T00:00:00Z",
    null,
  ])
    assert.equal(isDay(date), false);
  assert.equal(isPrice("1.45"), true);
  for (const price of ["0", "-50", "ten", "1.001", "1e2", "Infinity", "", null])
    assert.equal(isPrice(price), false);
});
test("React client", async (t) => {
  const { createServer } = await import(
    "../client/node_modules/vite/dist/node/index.js"
  );
  const server = await createServer({
    root: "client",
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  t.after(() => server.close());
  await t.test(
    "Late favourites responses never replace newer items or another account",
    async () => {
      const {
        default: reducer,
        loadFavourites,
        addFavouriteItem,
      } = await server.ssrLoadModule("/src/store/favouritesSlice.js");
      const { setAuth, clearAuth } = await server.ssrLoadModule(
        "/src/store/authSlice.js",
      );
      const home = { _id: "first-home" };
      let state = reducer(undefined, setAuth({ user: { _id: "a" } }));
      state = reducer(state, loadFavourites.pending("old"));
      state = reducer(state, addFavouriteItem({ userId: "a", home }));
      state = reducer(state, loadFavourites.fulfilled([], "old"));
      assert.deepEqual(state.items, [home]);
      state = reducer(state, loadFavourites.pending("another"));
      state = reducer(state, clearAuth());
      state = reducer(state, setAuth({ user: { _id: "b" } }));
      state = reducer(state, loadFavourites.fulfilled([home], "another"));
      state = reducer(state, addFavouriteItem({ userId: "a", home }));
      assert.equal(state.items.length, 0);
    },
  );
  await t.test(
    "HomeCard renders a local placeholder and action slot",
    async () => {
      const { default: Card } = await server.ssrLoadModule(
        "/src/components/HomeCard.jsx",
      );
      const { createElement: h } = require("../client/node_modules/react");
      const {
        MemoryRouter,
      } = require("../client/node_modules/react-router-dom");
      const {
        renderToString,
      } = require("../client/node_modules/react-dom/server");
      const html = renderToString(
        h(
          MemoryRouter,
          null,
          h(
            Card,
            { home: { name: "Cottage", _id: "abc", price: "40" } },
            "Save stay",
          ),
        ),
      );
      for (const text of [
        "Cottage",
        "/home/abc",
        "Save stay",
        "Photo unavailable",
      ])
        assert.ok(html.includes(text));
    },
  );
});
test(
  "Local Mongo integration",
  { skip: !process.env.TEST_MONGO_PORT },
  async (t) => {
    const port = Number(process.env.TEST_MONGO_PORT);
    assert.ok(Number.isInteger(port));
    const uri =
      "mongodb://127.0.0.1:" +
      port +
      "/staynest_test_" +
      randomUUID().replaceAll("-", "");
    const db = new MongoClient(uri);
    const child = spawn(process.execPath, ["app.js"], {
      env: {
        ...process.env,
        MONGO_URL: uri,
        NODE_ENV: "production",
        SESSION_SECRET: randomUUID(),
        PORT: "39761",
      },
      stdio: "ignore",
    });
    t.after(async () => {
      child.kill();
      await db.db().dropDatabase();
      await db.close();
    });
    const base = "http://127.0.0.1:39761/api/";
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(base + "auth/me")).ok) break;
      } catch {}
      await wait(100);
    }
    async function call(
      path,
      cookie = "",
      body,
      method = body ? "POST" : "GET",
    ) {
      const form = body instanceof FormData;
      return fetch(base + path, {
        method,
        headers: {
          cookie,
          "x-forwarded-proto": "https",
          ...(!form && { "Content-Type": "application/json" }),
        },
        body: form ? body : JSON.stringify(body),
      });
    }
    async function account(role) {
      const data = {
        role,
        email: randomUUID() + "@Example.org",
        firstName: "Demo",
        lastName: "Tester",
        terms: "yes",
        password: "Example1!",
        confirmPassword: "Example1!",
      };
      assert.equal((await call("auth/signup", "", data)).status, 201);
      const login = await call("auth/login", "", data);
      assert.equal(login.status, 200);
      const cookie = login.headers.get("set-cookie");
      for (const flag of ["HttpOnly", "Secure", "SameSite=Lax"])
        assert.ok(cookie.includes(flag));
      return cookie.split(";")[0];
    }
    await t.test(
      "Validation reports field names without echoing password values",
      async () => {
        const response = await call("auth/signup", "", {
          password: "bad",
          confirmPassword: "different",
        });
        assert.equal(response.status, 422);
        const { errors } = await response.json();
        assert.ok(errors.some((e) => e.path === "password"));
        assert.ok(errors.every((e) => !Object.hasOwn(e, "value")));
      },
    );
    const host = await account("host"),
      guest = await account("guest"),
      second = await account("host");
    const path = "host/homes";
    const form = new FormData();
    form.set("name", "Lodge");
    form.set("price", "50");
    form.set("location", "Swat");
    form.set(
      "photoUrl",
      new Blob(
        [
          Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
            "base64",
          ),
        ],
        { type: "image/png" },
      ),
      "local.png",
    );
    const { home } = await (await call(path, host, form)).json();
    const item = path + "/" + home._id;
    await t.test("Only the owner can manage a listing", async () => {
      assert.equal((await call(path)).status, 401);
      assert.equal((await call(path, guest)).status, 403);
      assert.equal((await call(item, second)).status, 404);
      assert.equal((await call(item, second, form, "PUT")).status, 404);
      assert.notEqual(
        (await call(item, second, undefined, "DELETE")).status,
        200,
      );
      assert.equal((await call(item, host)).status, 200);
    });
    await t.test(
      "Failed photo replacement preserves the original file",
      async () => {
        form.set("price", "abc");
        assert.equal((await call(item, host, form, "PUT")).status, 422);
        assert.equal((await fetch(new URL(home.photoUrl, base))).status, 200);
        assert.equal(
          (await (await call(item, host)).json()).home.photoUrl,
          home.photoUrl,
        );
      },
    );
    await t.test(
      "Old homes remain browsable, with no implied host ownership",
      async () => {
        const collection = db.db().collection("homes");
        await collection.insertMany(
          Array.from({ length: 10 }, (_, i) => ({
            name: "Hill [" + i + "]",
            price: String(10 + i),
            location: "Swat",
            photoUrl: "/uploads/missing.png",
          })),
        );
        const first = await (await call("homes?q=swat&max=40")).json();
        const last = await (await call("homes?q=swat&max=40&page=2")).json();
        assert.equal(first.homes.length, 9);
        assert.equal(last.homes.length, 1);
        assert.equal(first.pages, 2);
        assert.equal((await (await call("homes?q=%5B1%5D")).json()).total, 1);
        assert.equal((await (await call(path, host)).json()).homes.length, 1);
        assert.equal((await (await call(path, second)).json()).homes.length, 0);
        assert.equal(
          (await call(path + "/" + first.homes[0]._id, host)).status,
          404,
        );
      },
    );
    const stay = {
      homeId: home._id,
      arrival: "2095-01-01",
      departure: "2095-01-04",
      price: "50",
    };
    await t.test("Reject reversed dates and stale quotes", async () => {
      assert.equal(
        (await call("bookings", guest, { ...stay, arrival: stay.departure }))
          .status,
        422,
      );
      assert.equal(
        (await call("bookings", guest, { ...stay, price: "1" })).status,
        409,
      );
    });
    await t.test(
      "Concurrent requests cannot double-book the same listing",
      async () => {
        const responses = await Promise.all(
          [1, 2].map(() => call("bookings", guest, stay)),
        );
        assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
      },
    );
    await t.test(
      "Allow adjacent stays and cancellation without exposing other guests",
      async () => {
        const other = await account("guest");
        const next = {
          ...stay,
          arrival: stay.departure,
          departure: "2095-01-10",
        };
        assert.equal(
          (await call("bookings", other, { ...next, arrival: "2095-01-03" }))
            .status,
          409,
        );
        assert.equal((await call("bookings", other, next)).status, 201);
        const { bookings } = await (await call("bookings", other)).json();
        assert.equal(bookings.length, 1);
        const { home: details } = await (
          await call("homes/" + home._id)
        ).json();
        assert.equal(details.unavailable.length, 2);
        for (const key of ["stays", "photo", "owner", "mime"])
          assert.ok(!(key in details));
        const row = "bookings/" + bookings[0]._id;
        assert.equal((await call(row, guest, undefined, "DELETE")).status, 409);
        assert.equal((await call(row, other, undefined, "DELETE")).status, 200);
        assert.equal((await call(item, host, undefined, "DELETE")).status, 409);
      },
    );
    await t.test("Only completed stays allow a single review", async () => {
      const { bookings } = await (await call("bookings", guest)).json();
      assert.equal(bookings[0].total, 150);
      const review = "bookings/" + bookings[0]._id + "/review";
      const feedback = { stars: 5, review: "Excellent" };
      assert.equal((await call(review, guest, feedback)).status, 409);
      await db
        .db()
        .collection("homes")
        .updateOne(
          { "stays.0": { $exists: true } },
          {
            $set: {
              "stays.0.departure": "2020-01-02",
              "stays.0.arrival": "2020-01-01",
            },
          },
        );
      assert.equal((await call(review, guest, feedback)).status, 201);
      assert.equal((await call(review, guest, feedback)).status, 409);
      assert.equal(
        (await (await call("homes/" + home._id)).json()).home.reviews[0].stars,
        5,
      );
    });
    await t.test(
      "Session and favourite state survive reload, and logout invalidates the session",
      async () => {
        assert.equal(
          (await call("favourites", guest, { homeId: home._id })).status,
          200,
        );
        const { homes } = await (await call("favourites", guest)).json();
        assert.equal(homes.length, 1);
        assert.ok(!("stays" in homes[0]));
        assert.equal((await call("auth/logout", guest, {})).status, 200);
        assert.equal((await call("favourites", guest)).status, 401);
      },
    );
  },
);
