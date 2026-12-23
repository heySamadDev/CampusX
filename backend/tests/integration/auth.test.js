import mongoose from "mongoose";
import request from "supertest";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";

import app from "../../src/app.js";
import { connectDB } from "../../src/config/db.js";
import { User } from "../../src/models/User.js";

before(async () => {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Integration tests require NODE_ENV=test");
  }

  await connectDB();

  if (
    mongoose.connection.name !== "CampusX_Test" ||
    mongoose.connection.host !== "127.0.0.1"
  ) {
    throw new Error("Unsafe test database connection");
  }
});

after(async () => {
  await mongoose.disconnect();
});

test("GET /api/v1/auth/me rejects unauthenticated requests", async () => {
  const response = await request(app).get("/api/v1/auth/me");

  assert.equal(response.status, 401);
});

test("POST /api/v1/auth/login rejects invalid credentials", async () => {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .set("Origin", "http://localhost:5173")
    .send({
      email: "nonexistent-auth-test@example.invalid",
      password: "incorrect-password",
    });

  assert.equal(response.status, 401);
  assert.equal(response.body.message, "Invalid email or password");
});

test("POST /api/v1/auth/login authenticates a valid student", async () => {
  const email = `auth-${new mongoose.Types.ObjectId()}@example.com`;
  const password = "SecurePassword123!";

  try {
    const registerResponse = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Auth Test Student",
        email,
        password,
      });

    assert.equal(registerResponse.status, 201);

    // Login creates the HttpOnly session cookie.
    const loginResponse = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({ email, password });

    assert.equal(loginResponse.status, 200);

    // JWT must not be returned in JSON.
    assert.equal(
      Object.hasOwn(loginResponse.body.data, "accessToken"),
      false,
      "JWT must not be exposed in the login JSON response",
    );

    // Verify session cookie attributes.
    const cookies = loginResponse.headers["set-cookie"];

    assert.ok(Array.isArray(cookies), "Login must return a Set-Cookie header");

    const sessionCookie = cookies.find((cookie) =>
      cookie.startsWith("campusx_session="),
    );

    assert.ok(sessionCookie, "Authentication cookie is missing");
    assert.match(sessionCookie, /;\s*HttpOnly(?:;|$)/i);
    assert.match(sessionCookie, /;\s*SameSite=Lax(?:;|$)/i);

    const cookieHeader = sessionCookie.split(";")[0];

    // Verify safe user information.
    const { safeUser } = loginResponse.body.data;

    assert.equal(safeUser.email, email);
    assert.equal(safeUser.role, "student");

    // A valid session cookie authenticates /auth/me.
    const meResponse = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", cookieHeader);

    assert.equal(meResponse.status, 200);
    assert.equal(meResponse.body.data.id, safeUser.id);
    assert.equal(meResponse.body.data.name, safeUser.name);
    assert.equal(meResponse.body.data.email, safeUser.email);
    assert.equal(meResponse.body.data.role, safeUser.role);

    // Bearer authentication alone must not work.
    const bearerOnlyResponse = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token");

    assert.equal(bearerOnlyResponse.status, 401);

    // An Authorization header must not override a valid cookie.
    const conflictingResponse = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token")
      .set("Cookie", cookieHeader);

    assert.equal(conflictingResponse.status, 200);
    assert.equal(conflictingResponse.body.data.id, safeUser.id);

    // Logout must clear the browser session cookie.
    const logoutResponse = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", cookieHeader)
      .set("Origin", "http://localhost:5173")
      .set("X-CampusX-CSRF", "1");

    assert.equal(logoutResponse.status, 200);

    const clearedCookie = logoutResponse.headers["set-cookie"]?.find((cookie) =>
      cookie.startsWith("campusx_session="),
    );

    assert.ok(clearedCookie, "Logout must clear the session cookie");
    assert.match(clearedCookie, /campusx_session=;/);

    // Without the session cookie, access must be denied.
    const afterLogoutResponse = await request(app).get("/api/v1/auth/me");

    assert.equal(afterLogoutResponse.status, 401);
  } finally {
    await User.deleteOne({ email });
  }
});

test("POST /api/v1/events rejects cookie requests without CSRF protection", async () => {
  const response = await request(app)
    .post("/api/v1/events")
    .set("Cookie", "campusx_session=test-cookie")
    .send({});

  assert.equal(response.status, 403);
});

test("POST /api/v1/events rejects requests from untrusted origins", async () => {
  const response = await request(app)
    .post("/api/v1/events")
    .set("Cookie", "campusx_session=test-cookie")
    .set("X-CampusX-CSRF", "1")
    .set("Origin", "https://evil.example")
    .send({});

  assert.equal(response.status, 403);
});

test("POST /api/v1/events passes CSRF checks for trusted origin", async () => {
  const response = await request(app)
    .post("/api/v1/events")
    .set("Cookie", "campusx_session=test-cookie")
    .set("X-CampusX-CSRF", "1")
    .set("Origin", "http://localhost:5173")
    .send({});

  assert.equal(response.status, 401);
  assert.equal(response.body.message, "Invalid or expired token");
});

test("POST /api/v1/auth/login rejects untrusted origins", async () => {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .set("Origin", "https://evil.example")
    .send({
      email: "nonexistent-auth-test@example.invalid",
      password: "incorrect-password",
    });

  assert.equal(response.status, 403);
});

test("POST /api/v1/auth/login accepts trusted origin", async () => {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .set("Origin", "http://localhost:5173")
    .send({
      email: "nonexistent-auth-test@example.invalid",
      password: "incorrect-password",
    });

  assert.equal(response.status, 401);
  assert.equal(response.body.message, "Invalid email or password");
});

test("POST /api/v1/auth/login rejects missing Origin header", async () => {
  const response = await request(app).post("/api/v1/auth/login").send({
    email: "nonexistent-auth-test@example.invalid",
    password: "incorrect-password",
  });

  assert.equal(response.status, 403);
});

test("POST /api/v1/auth/login allows trusted origin with existing cookie", async () => {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .set("Origin", "http://localhost:5173")
    .set("Cookie", "campusx_session=expired-or-invalid-token")
    .send({
      email: "nonexistent-auth-test@example.invalid",
      password: "incorrect-password",
    });

  assert.equal(response.status, 401);
  assert.equal(response.body.message, "Invalid email or password");
});

test("POST /api/v1/auth/register prevents role escalation", async () => {
  for (const attemptedRole of ["organizer", "admin"]) {
    const email = `role-test-${new mongoose.Types.ObjectId()}@example.com`;

    try {
      const response = await request(app).post("/api/v1/auth/register").send({
        name: "Role Security Test",
        email,
        password: "SecurePassword123!",
        role: attemptedRole,
      });

      assert.equal(response.status, 201);
      assert.equal(response.body.data.role, "student");

      const savedUser = await User.findOne({ email });

      assert.ok(savedUser);
      assert.equal(savedUser.role, "student");
    } finally {
      await User.deleteOne({ email });
    }
  }
});

test("POST /api/v1/auth/login rejects disabled accounts", async () => {
  const email = `disabled-${new mongoose.Types.ObjectId()}@example.com`;
  const password = "SecurePassword123!";

  try {
    const registerResponse = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Disabled Account Test",
        email,
        password,
      });

    assert.equal(registerResponse.status, 201);

    const updateResult = await User.updateOne(
      { email },
      { $set: { isActive: false } },
    );

    assert.equal(updateResult.modifiedCount, 1);

    const loginResponse = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({ email, password });

    assert.equal(loginResponse.status, 403);
    assert.equal(loginResponse.body.message, "Account is disabled");

    const sessionCookie = loginResponse.headers["set-cookie"]?.find((cookie) =>
      cookie.startsWith("campusx_session="),
    );

    assert.equal(
      sessionCookie,
      undefined,
      "Disabled accounts must not receive a session cookie",
    );
  } finally {
    await User.deleteOne({ email });
  }
});

test("POST /api/v1/auth/login rejects passwords exceeding 72 bytes", async () => {
  const email = `password-limit-${new mongoose.Types.ObjectId()}@example.com`;

  const password = "a".repeat(72);
  const oversizedPassword = password + "extra";

  try {
    const registerResponse = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Password Limit Test",
        email,
        password,
      });

    assert.equal(registerResponse.status, 201);

    const loginResponse = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({
        email,
        password: oversizedPassword,
      });

    assert.equal(loginResponse.status, 400);
    assert.equal(
      loginResponse.body.message,
      "Password must not exceed 72 bytes",
    );

    const sessionCookie = loginResponse.headers["set-cookie"]?.find((cookie) =>
      cookie.startsWith("campusx_session="),
    );

    assert.equal(
      sessionCookie,
      undefined,
      "Oversized passwords must not create a session cookie",
    );
  } finally {
    await User.deleteOne({ email });
  }
});
