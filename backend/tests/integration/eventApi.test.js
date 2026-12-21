import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "../../src/app.js";
import { connectDB } from "../../src/config/db.js";
import { User } from "../../src/models/User.js";
import { Event } from "../../src/models/Event.js";

const ENDPOINT = "/api/v1/events/mine";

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

const createTestUser = async (t, role) => {
  const user = await User.create({
    name: `Test ${role}`,
    email: `event-api-${new mongoose.Types.ObjectId()}@example.com`,
    passwordHash: "test-placeholder-hash",
    role,
    isActive: true,
  });

  t.after(async () => {
    await User.deleteOne({ _id: user._id });
  });

  return user;
};

const createTestEvent = async (t, organizerId, title, status = "pending") => {
  const event = await Event.create({
    title,
    description: "Integration test for organizer event management",
    organizer: organizerId,
    startDate: new Date(Date.now() + 60 * 60 * 1000),
    endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
    capacity: 10,
    status,
  });

  t.after(async () => {
    await Event.deleteOne({ _id: event._id });
  });

  return event;
};

const getMyEventsAs = (user) => {
  const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "10m",
  });

  return request(app).get(ENDPOINT).set("Cookie", `campusx_session=${token}`);
};

test("should reject unauthenticated access to organizer events", async () => {
  const response = await request(app).get(ENDPOINT);

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    success: false,
    message: "Authentication required",
  });
});

test("should reject student access to organizer events", async (t) => {
  const student = await createTestUser(t, "student");

  const response = await getMyEventsAs(student);

  assert.equal(response.status, 403);

  assert.deepEqual(response.body, {
    success: false,
    message: "Access denied",
  });
});

test("should return organizer events regardless of status", async (t) => {
  const organizer = await createTestUser(t, "organizer");

  const pendingEvent = await createTestEvent(
    t,
    organizer._id,
    "Pending Test Event",
    "pending",
  );

  const approvedEvent = await createTestEvent(
    t,
    organizer._id,
    "Approved Test Event",
    "approved",
  );

  const rejectedEvent = await createTestEvent(
    t,
    organizer._id,
    "Rejected Test Event",
    "rejected",
  );

  const response = await getMyEventsAs(organizer);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body.data));
  assert.equal(response.body.data.length, 3);

  const returnedIds = response.body.data.map((event) => event._id);

  assert.ok(returnedIds.includes(pendingEvent._id.toString()));
  assert.ok(returnedIds.includes(approvedEvent._id.toString()));
  assert.ok(returnedIds.includes(rejectedEvent._id.toString()));

  const returnedStatuses = response.body.data
    .map((event) => event.status)
    .sort();

  assert.deepEqual(returnedStatuses, ["approved", "pending", "rejected"]);
});

test("should not return events belonging to another organizer", async (t) => {
  const organizerA = await createTestUser(t, "organizer");
  const organizerB = await createTestUser(t, "organizer");

  const ownEvent = await createTestEvent(
    t,
    organizerA._id,
    "Organizer A Event",
  );

  const otherEvent = await createTestEvent(
    t,
    organizerB._id,
    "Organizer B Event",
  );

  const response = await getMyEventsAs(organizerA);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body.data));
  assert.equal(response.body.data.length, 1);

  assert.equal(response.body.data[0]._id, ownEvent._id.toString());

  assert.notEqual(response.body.data[0]._id, otherEvent._id.toString());
});

test("should return organizer events newest first", async (t) => {
  const organizer = await createTestUser(t, "organizer");

  const olderEvent = await createTestEvent(t, organizer._id, "Older Event");

  const newerEvent = await createTestEvent(t, organizer._id, "Newer Event");

  await Event.collection.updateOne(
    { _id: olderEvent._id },
    {
      $set: {
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
    },
  );

  const response = await getMyEventsAs(organizer);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body.data));
  assert.equal(response.body.data.length, 2);

  assert.equal(response.body.data[0]._id, newerEvent._id.toString());

  assert.equal(response.body.data[1]._id, olderEvent._id.toString());
});
