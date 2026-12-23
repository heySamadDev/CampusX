import mongoose from "mongoose";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";

import { connectDB } from "../../src/config/db.js";
import { User } from "../../src/models/User.js";
import { createInitialAdmin } from "../../src/services/adminBootstrapService.js";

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

test("should prevent concurrent initial administrator creation", async () => {
  const firstEmail = `bootstrap-${new mongoose.Types.ObjectId()}@example.com`;
  const secondEmail = `bootstrap-${new mongoose.Types.ObjectId()}@example.com`;

  const existingAdmin = await User.exists({ role: "admin" });

  assert.equal(
    existingAdmin,
    null,
    "Bootstrap concurrency test requires a database without administrators",
  );

  try {
    const results = await Promise.allSettled([
      createInitialAdmin({
        name: "Bootstrap Admin One",
        email: firstEmail,
        password: "SecureAdminPassword123!",
      }),
      createInitialAdmin({
        name: "Bootstrap Admin Two",
        email: secondEmail,
        password: "SecureAdminPassword123!",
      }),
    ]);

    const successful = results.filter(
      (result) => result.status === "fulfilled",
    );

    const rejected = results.filter((result) => result.status === "rejected");

    const adminCount = await User.countDocuments({
      email: { $in: [firstEmail, secondEmail] },
      role: "admin",
    });

    assert.equal(successful.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(adminCount, 1);

    assert.equal(rejected[0].reason.message, "An administrator already exists");

    const bootstrapAdmin = await User.findOne({
      email: { $in: [firstEmail, secondEmail] },
    }).select("+isBootstrapAdmin");

    assert.ok(bootstrapAdmin);
    assert.equal(bootstrapAdmin.role, "admin");
    assert.equal(bootstrapAdmin.isActive, true);
    assert.equal(bootstrapAdmin.isBootstrapAdmin, true);
  } finally {
    await User.deleteMany({
      email: { $in: [firstEmail, secondEmail] },
    });
  }
});

test("should reject bootstrap when an administrator already exists", async () => {
  const firstEmail = `bootstrap-${new mongoose.Types.ObjectId()}@example.com`;
  const secondEmail = `bootstrap-${new mongoose.Types.ObjectId()}@example.com`;

  assert.equal(
    await User.exists({ role: "admin" }),
    null,
    "Bootstrap test requires a database without administrators",
  );

  try {
    await createInitialAdmin({
      name: "First Administrator",
      email: firstEmail,
      password: "SecureAdminPassword123!",
    });

    await assert.rejects(
      () =>
        createInitialAdmin({
          name: "Second Administrator",
          email: secondEmail,
          password: "SecureAdminPassword123!",
        }),
      {
        message: "An administrator already exists",
      },
    );

    const adminCount = await User.countDocuments({
      email: { $in: [firstEmail, secondEmail] },
      role: "admin",
    });

    assert.equal(adminCount, 1);

    const secondUser = await User.exists({
      email: secondEmail,
    });

    assert.equal(secondUser, null);
  } finally {
    await User.deleteMany({
      email: { $in: [firstEmail, secondEmail] },
    });
  }
});

test("should enforce bootstrap administrator uniqueness at database level", async () => {
  const firstEmail = `bootstrap-${new mongoose.Types.ObjectId()}@example.com`;
  const secondEmail = `bootstrap-${new mongoose.Types.ObjectId()}@example.com`;

  await User.createIndexes();

  assert.equal(
    await User.exists({ isBootstrapAdmin: true }),
    null,
    "Test requires a database without a bootstrap administrator",
  );

  try {
    const adminData = {
      name: "Bootstrap Index Test",
      passwordHash: "test-only-password-hash",
      role: "admin",
      isActive: true,
      isBootstrapAdmin: true,
    };

    await User.create({
      ...adminData,
      email: firstEmail,
    });

    await assert.rejects(
      () =>
        User.create({
          ...adminData,
          email: secondEmail,
        }),
      (error) => {
        assert.equal(error.code, 11000);
        assert.equal(error.keyPattern?.isBootstrapAdmin, 1);

        return true;
      },
    );

    const adminCount = await User.countDocuments({
      email: { $in: [firstEmail, secondEmail] },
      isBootstrapAdmin: true,
    });

    assert.equal(adminCount, 1);
  } finally {
    await User.deleteMany({
      email: { $in: [firstEmail, secondEmail] },
    });
  }
});

test("should reject invalid administrator data", async () => {
  for (const adminData of [null, undefined, [], "invalid", 123]) {
    await assert.rejects(() => createInitialAdmin(adminData), {
      message: "Admin data must be an object",
    });
  }
});

test("should reject missing or invalid administrator credentials", async () => {
  const validData = {
    name: "Test Administrator",
    email: "bootstrap-validation@example.com",
    password: "SecureAdminPassword123!",
  };

  const invalidCredentials = [
    { name: undefined },
    { name: "   " },
    { name: 123 },
    { email: undefined },
    { email: "   " },
    { email: 123 },
    { password: undefined },
    { password: "" },
    { password: 123 },
  ];

  for (const invalidData of invalidCredentials) {
    await assert.rejects(
      () =>
        createInitialAdmin({
          ...validData,
          ...invalidData,
        }),
      {
        message: "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required",
      },
    );
  }
});

test("should reject invalid administrator email addresses", async () => {
  await assert.rejects(
    () =>
      createInitialAdmin({
        name: "Test Administrator",
        email: "invalid-email",
        password: "SecureAdminPassword123!",
      }),
    {
      message: "Invalid admin email address",
    },
  );
});

test("should reject administrator passwords shorter than 12 characters", async () => {
  await assert.rejects(
    () =>
      createInitialAdmin({
        name: "Test Administrator",
        email: "bootstrap-validation@example.com",
        password: "a".repeat(11),
      }),
    {
      message:
        "Admin password must be at least 12 characters and at most 72 bytes",
    },
  );
});

test("should reject administrator passwords exceeding 72 bytes", async () => {
  for (const password of ["a".repeat(73), "é".repeat(37)]) {
    await assert.rejects(
      () =>
        createInitialAdmin({
          name: "Test Administrator",
          email: "bootstrap-validation@example.com",
          password,
        }),
      {
        message:
          "Admin password must be at least 12 characters and at most 72 bytes",
      },
    );
  }
});
