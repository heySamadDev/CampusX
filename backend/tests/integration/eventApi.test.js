import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "../../src/app.js";
import { connectDB } from "../../src/config/db.js";
import { User } from "../../src/models/User.js";
import { Event } from "../../src/models/Event.js";

const BASE_ENDPOINT = "/api/v1/events";
const ENDPOINT = `${BASE_ENDPOINT}/mine`;

before(async () => {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Integration tests require NODE_ENV=test");
  }

  if (!process.env.CAMPUSX_FRONTEND_ORIGIN) {
    throw new Error("Integration tests require CAMPUSX_FRONTEND_ORIGIN");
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

const createSessionCookie = (user) => {
  const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "10m",
  });

  return `campusx_session=${token}`;
};

const getMyEventsAs = (user) => {
  return request(app).get(ENDPOINT).set("Cookie", createSessionCookie(user));
};

const authenticatedMutation = (user, method, endpoint) => {
  return request(app)
    [method](endpoint)
    .set("Cookie", createSessionCookie(user))
    .set("X-CampusX-CSRF", "1")
    .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN);
};

const createValidEventPayload = () => ({
  title: `Security Test Event ${new mongoose.Types.ObjectId()}`,
  description: "Event security integration test",
  startDate: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  endDate: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
  capacity: 20,
});

// Existing organizer event retrieval tests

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

// Security regression tests

test("should prevent an organizer from resubmitting another organizer's event", async (t) => {
  const organizerA = await createTestUser(t, "organizer");
  const organizerB = await createTestUser(t, "organizer");

  const event = await createTestEvent(
    t,
    organizerB._id,
    "Another Organizer's Event",
    "rejected",
  );

  const response = await authenticatedMutation(
    organizerA,
    "patch",
    `${BASE_ENDPOINT}/${event._id}/resubmit`,
  ).send(createValidEventPayload());

  assert.equal(response.status, 403);

  assert.deepEqual(response.body, {
    success: false,
    message: "You can only resubmit your own events",
  });

  const persistedEvent = await Event.findById(event._id);

  assert.equal(persistedEvent.status, "rejected");
  assert.equal(persistedEvent.title, event.title);
  assert.equal(persistedEvent.organizer.toString(), organizerB._id.toString());
});

test("should ignore protected fields during event creation", async (t) => {
  const organizer = await createTestUser(t, "organizer");
  const otherOrganizer = await createTestUser(t, "organizer");

  const payload = {
    ...createValidEventPayload(),
    organizer: otherOrganizer._id.toString(),
    status: "approved",
    rejectionCount: 99,
    registeredCount: 15,
    rejectionReason: "Injected rejection reason",
    reviewHistory: [{ decision: "approved" }],
  };

  t.after(async () => {
    await Event.deleteMany({ title: payload.title });
  });

  const response = await authenticatedMutation(
    organizer,
    "post",
    BASE_ENDPOINT,
  ).send(payload);

  assert.equal(response.status, 201);

  const persistedEvent = await Event.findOne({
    title: payload.title,
  });

  assert.ok(persistedEvent);

  assert.equal(persistedEvent.organizer.toString(), organizer._id.toString());

  assert.equal(persistedEvent.status, "pending");
  assert.equal(persistedEvent.rejectionCount, 0);
  assert.equal(persistedEvent.registeredCount, 0);
  assert.equal(persistedEvent.reviewHistory.length, 0);
  assert.equal(persistedEvent.rejectionReason ?? null, null);
  assert.equal(persistedEvent.capacity, payload.capacity);
});

test("should ignore protected fields during event resubmission", async (t) => {
  const organizer = await createTestUser(t, "organizer");
  const otherOrganizer = await createTestUser(t, "organizer");

  const event = await createTestEvent(
    t,
    organizer._id,
    "Rejected Event",
    "rejected",
  );

  await Event.updateOne(
    { _id: event._id },
    {
      $set: {
        rejectionCount: 1,
        rejectionReason: "Original rejection reason",
      },
      $push: {
        reviewHistory: {
          decision: "rejected",
          reason: "Original rejection reason",
        },
      },
    },
  );

  const originalEvent = await Event.findById(event._id).lean();

  const payload = {
    ...createValidEventPayload(),
    organizer: otherOrganizer._id.toString(),
    status: "approved",
    rejectionCount: 0,
    registeredCount: 15,
    rejectionReason: "Injected reason",
    reviewHistory: [],
  };

  const response = await authenticatedMutation(
    organizer,
    "patch",
    `${BASE_ENDPOINT}/${event._id}/resubmit`,
  ).send(payload);

  assert.equal(response.status, 200);

  const persistedEvent = await Event.findById(event._id).lean();

  assert.equal(persistedEvent.organizer.toString(), organizer._id.toString());

  assert.equal(persistedEvent.status, "pending");
  assert.equal(persistedEvent.rejectionCount, 1);
  assert.equal(persistedEvent.registeredCount, 0);
  assert.equal(persistedEvent.rejectionReason, null);

  assert.deepEqual(persistedEvent.reviewHistory, originalEvent.reviewHistory);

  assert.equal(persistedEvent.title, payload.title);
  assert.equal(persistedEvent.capacity, payload.capacity);
});

test("should expose only approved upcoming events to public users", async (t) => {
  const organizer = await createTestUser(t, "organizer");

  const approvedEvent = await createTestEvent(
    t,
    organizer._id,
    "Public Approved Event",
    "approved",
  );

  const pendingEvent = await createTestEvent(
    t,
    organizer._id,
    "Private Pending Event",
    "pending",
  );

  const rejectedEvent = await createTestEvent(
    t,
    organizer._id,
    "Private Rejected Event",
    "rejected",
  );

  const pastEvent = await createTestEvent(
    t,
    organizer._id,
    "Past Approved Event",
    "approved",
  );

  await Event.collection.updateOne(
    { _id: pastEvent._id },
    {
      $set: {
        startDate: new Date(Date.now() - 2 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 60 * 60 * 1000),
      },
    },
  );

  const response = await request(app).get(BASE_ENDPOINT);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body.data));

  const returnedIds = response.body.data.map((event) => event._id);

  assert.ok(returnedIds.includes(approvedEvent._id.toString()));
  assert.ok(!returnedIds.includes(pendingEvent._id.toString()));
  assert.ok(!returnedIds.includes(rejectedEvent._id.toString()));
  assert.ok(!returnedIds.includes(pastEvent._id.toString()));

  const publicEvent = response.body.data.find(
    (event) => event._id === approvedEvent._id.toString(),
  );

  assert.ok(publicEvent);

  assert.deepEqual(Object.keys(publicEvent).sort(), [
    "_id",
    "capacity",
    "description",
    "endDate",
    "startDate",
    "title",
  ]);
});

test("should prevent an organizer from approving an event", async (t) => {
  const organizer = await createTestUser(t, "organizer");

  const event = await createTestEvent(
    t,
    organizer._id,
    "Unauthorized Approval Event",
  );

  const response = await authenticatedMutation(
    organizer,
    "patch",
    `${BASE_ENDPOINT}/${event._id}/approve`,
  );

  assert.equal(response.status, 403);

  assert.deepEqual(response.body, {
    success: false,
    message: "Access denied",
  });

  const persistedEvent = await Event.findById(event._id);

  assert.equal(persistedEvent.status, "pending");
  assert.equal(persistedEvent.reviewHistory.length, 0);
});

test("should prevent an organizer from rejecting an event", async (t) => {
  const organizer = await createTestUser(t, "organizer");

  const event = await createTestEvent(
    t,
    organizer._id,
    "Unauthorized Rejection Event",
  );

  const response = await authenticatedMutation(
    organizer,
    "patch",
    `${BASE_ENDPOINT}/${event._id}/reject`,
  ).send({
    reason: "Unauthorized rejection attempt",
  });

  assert.equal(response.status, 403);

  assert.deepEqual(response.body, {
    success: false,
    message: "Access denied",
  });

  const persistedEvent = await Event.findById(event._id);

  assert.equal(persistedEvent.status, "pending");
  assert.equal(persistedEvent.rejectionCount, 0);
  assert.equal(persistedEvent.reviewHistory.length, 0);
});
