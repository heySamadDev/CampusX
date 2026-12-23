import { test } from "node:test";
import assert from "node:assert/strict";

import { validateEnv } from "../src/config/validateEnv.js";

const createValidEnv = (overrides = {}) => ({
  NODE_ENV: "development",
  JWT_SECRET: "a".repeat(32),
  MONGO_URI: "mongodb://127.0.0.1:27017/CampusX",
  CAMPUSX_FRONTEND_ORIGIN: "http://localhost:5173",
  PORT: "4000",
  ...overrides,
});

test("should accept valid development configuration", () => {
  assert.doesNotThrow(() => validateEnv(createValidEnv()));
});

test("should accept valid production configuration", () => {
  const env = createValidEnv({
    NODE_ENV: "production",
    CAMPUSX_FRONTEND_ORIGIN: "https://example.com",
    PORT: "10000",
  });

  assert.doesNotThrow(() => validateEnv(env));
});

test("should reject missing or invalid JWT secrets", () => {
  for (const value of [undefined, null, "", "   ", 123]) {
    assert.throws(() => validateEnv(createValidEnv({ JWT_SECRET: value })), {
      message: "JWT_SECRET is required",
    });
  }
});

test("should reject JWT secrets shorter than 32 bytes", () => {
  assert.throws(
    () => validateEnv(createValidEnv({ JWT_SECRET: "a".repeat(31) })),
    { message: "JWT_SECRET must be at least 32 bytes" },
  );
});

test("should measure JWT secret length in bytes", () => {
  assert.doesNotThrow(() =>
    validateEnv(createValidEnv({ JWT_SECRET: "é".repeat(16) })),
  );
});

test("should reject missing or invalid MongoDB URI values", () => {
  for (const value of [undefined, null, "", "   ", 123]) {
    assert.throws(() => validateEnv(createValidEnv({ MONGO_URI: value })), {
      message: "MONGO_URI is required",
    });
  }
});

test("should reject missing or invalid frontend origin values", () => {
  for (const value of [undefined, null, "", "   ", 123]) {
    assert.throws(
      () => validateEnv(createValidEnv({ CAMPUSX_FRONTEND_ORIGIN: value })),
      { message: "CAMPUSX_FRONTEND_ORIGIN is required" },
    );
  }
});

test("should reject malformed frontend URLs", () => {
  assert.throws(
    () =>
      validateEnv(
        createValidEnv({
          CAMPUSX_FRONTEND_ORIGIN: "invalid-url",
        }),
      ),
    { message: "CAMPUSX_FRONTEND_ORIGIN must be a valid URL" },
  );
});

test("should reject unsupported protocols and non-canonical origins", () => {
  const invalidOrigins = [
    "ftp://example.com",
    "https://example.com/",
    "https://example.com/login",
    "https://example.com?query=1",
    "https://example.com#section",
    "https://user:password@example.com",
    "https://example.com:443",
    "https://EXAMPLE.com",
    " https://example.com",
  ];

  for (const origin of invalidOrigins) {
    assert.throws(
      () => validateEnv(createValidEnv({ CAMPUSX_FRONTEND_ORIGIN: origin })),
      {
        message: "CAMPUSX_FRONTEND_ORIGIN must be a valid HTTP or HTTPS origin",
      },
    );
  }
});

test("should reject HTTP frontend origins in production", () => {
  assert.throws(
    () =>
      validateEnv(
        createValidEnv({
          NODE_ENV: "production",
          CAMPUSX_FRONTEND_ORIGIN: "http://example.com",
        }),
      ),
    {
      message: "CAMPUSX_FRONTEND_ORIGIN must use HTTPS in production",
    },
  );
});

test("should allow PORT to be omitted", () => {
  const env = createValidEnv();

  delete env.PORT;

  assert.doesNotThrow(() => validateEnv(env));
});

test("should accept valid port numbers", () => {
  for (const port of ["1", "4000", "10000", "65535"]) {
    assert.doesNotThrow(() => validateEnv(createValidEnv({ PORT: port })));
  }
});

test("should reject invalid port numbers", () => {
  const invalidPorts = [
    "",
    " ",
    "abc",
    "0",
    "-1",
    "65536",
    "4000.5",
    "4e3",
    "0xFA0",
    " 4000 ",
    4000,
    null,
  ];

  for (const port of invalidPorts) {
    assert.throws(() => validateEnv(createValidEnv({ PORT: port })), {
      message: "PORT must be an integer between 1 and 65535",
    });
  }
});
