const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { MongoClient } = require("mongoose").mongo;
const { setTimeout: wait } = require("node:timers/promises");
test("HomeCard renders listing and action slot", async (t) => {
  const { createServer } = await import(
    "../client/node_modules/vite/dist/node/index.js"
  );
  const server = await createServer({
    root: "client",
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  t.after(() => server.close());
  const { default: Card } = await server.ssrLoadModule(
    "/src/components/HomeCard.jsx",
  );
  const { createElement: h } = require("../client/node_modules/react");
  const { MemoryRouter } = require("../client/node_modules/react-router-dom");
  const { renderToString } = require("../client/node_modules/react-dom/server");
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
  for (const text of ["Cottage", "/home/abc", "Save stay"])
    assert.ok(html.includes(text));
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
        NODE_ENV: "test",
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
      return login.headers.get("set-cookie").split(";")[0];
    }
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
      new Blob([Buffer.from("89504e470d0a1a0a", "hex")]),
      "local.png",
    );
    const { home } = await (await call(path, host, form)).json();
    const item = path + "/" + home._id;
    assert.equal((await call(item, second)).status, 404);
    form.set("price", "abc");
    assert.equal((await call(item, host, form, "PUT")).status, 422);
    assert.equal((await fetch(new URL(home.photoUrl, base))).status, 200);
    assert.equal((await (await call("homes?q=swat&max=40")).json()).total, 0);
    const stay = {
      homeId: home._id,
      arrival: "2095-01-01",
      departure: "2095-01-04",
      price: "50",
    };
    const responses = await Promise.all(
      [1, 2].map(() => call("bookings", guest, stay)),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    const { bookings } = await (await call("bookings", guest)).json();
    assert.equal(bookings[0].total, 150);
    const review = "bookings/" + bookings[0]._id + "/review";
    const feedback = { stars: 5, review: "Excellent" };
    assert.equal((await call(review, guest, feedback)).status, 409);
    await db
      .db()
      .collection("homes")
      .updateOne(
        {},
        {
          $set: {
            "stays.0.departure": "2020-01-02",
            "stays.0.arrival": "2020-01-01",
          },
        },
      );
    assert.equal((await call(review, guest, feedback)).status, 201);
    assert.equal(
      (await (await call("homes/" + home._id)).json()).home.reviews[0].stars,
      5,
    );
  },
);
