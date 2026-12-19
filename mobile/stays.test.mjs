import { test } from "node:test";
import assert from "node:assert/strict";
import { localSearch, examples, estimate, dayAfter } from "./stays.js";
import { request, origin } from "./api.js";
const home = {
  price: "39.99",
  today: "2027-03-01",
  unavailable: [{ arrival: "2027-03-05", departure: "2027-03-07" }],
};
test("local search on unpaginated server ignores case, trims query and includes the max rate", () => {
  assert.deepEqual(localSearch(examples, "  MuRRee ", 86), [examples[0]]);
  assert.equal(localSearch(examples, "house", 119).length, 0);
  assert.equal(localSearch(examples, "", "").length, 3);
});
test("reservation totals use whole nights and integer cents", () => {
  assert.deepEqual(estimate(home, "2027-03-02", "2027-03-05"), {
    nights: 3,
    total: 119.97,
  });
  assert.equal(estimate(home, "2027-03-07", "2027-03-08").total, 39.99);
  assert.equal(dayAfter("2028-02-28"), "2028-02-29");
  assert.equal(dayAfter("2027-12-31"), "2028-01-01");
});
test("reject past, reversed, empty or overlapping nights", () => {
  for (const [a, b] of [
    ["02-28", "03-02"],
    ["03-01", "03-01"],
    ["03-03", "03-01"],
    ["03-03", "03-06"],
    ["03-06", "03-08"],
    ["03-04", "03-08"],
  ])
    assert.equal(estimate(home, "2027-" + a, "2027-" + b), null);
});
test("session requests send credentials and match Express JSON contract", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url, origin + "/api/favourites");
    assert.equal(opts.credentials, "include");
    assert.equal(opts.method, "POST");
    assert.equal(opts.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(opts.body), { homeId: "abc" });
    return Response.json({ message: "Added" });
  });
  assert.deepEqual(await request("/favourites", "POST", { homeId: "abc" }), {
    message: "Added",
  });
});
test("server validation feedback and status reach the UI", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ errors: [{ msg: "Invalid email" }] }, { status: 422 }),
  );
  await assert.rejects(request("/auth/signup", "POST", {}), {
    status: 422,
    message: "Invalid email",
  });
});
