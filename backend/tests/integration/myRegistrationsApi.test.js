import { before, after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "../../src/app.js";
import { connectDB } from "../../src/config/db.js";
import { User } from "../../src/models/User.js";
import { Event } from "../../src/models/Event.js";
import { Registration } from "../../src/models/Registration.js";

const endpoint = "/api/v1/registrations/me";

let createdUsers = [];
let createdEvents = [];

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

afterEach(async () => {
  if (createdEvents.length > 0) {
    const eventIds = createdEvents.map((event) => event._id);

    await Registration.deleteMany({
      event: { $in: eventIds },
    });

    await Event.deleteMany({
      _id: { $in: eventIds },
    });
  }

  if (createdUsers.length > 0) {
    await User.deleteMany({
      _id: { $in: createdUsers.map((user) => user._id) },
    });
  }

  createdUsers = [];
  createdEvents = [];
});

after(async () => {
  await mongoose.disconnect();
});

const createTestUser = async (role = "student") => {
  const user = await User.create({
    name: `My Registrations Test ${role}`,
    email: `my-registrations-${role}-${new mongoose.Types.ObjectId()}@example.com`,
    passwordHash: "test-placeholder-hash",
    role,
    isActive: true,
  });

  createdUsers.push(user);

  return user;
};

const createTestEvent = async (title) => {
  const event = await Event.create({
    title,
    description: "Testing the My Registrations API",
    organizer: new mongoose.Types.ObjectId(),
    startDate: new Date(Date.now() + 60 * 60 * 1000),
    endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
    capacity: 5,
    status: "approved",
  });

  createdEvents.push(event);

  return event;
};

const createToken = (user) => {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "10m",
  });
};

const registerStudent = async (token, event) => {
  const response = await request(app)
    .post(`/api/v1/events/${event._id}/register`)
    .set("Cookie", `campusx_session=${token}`)
    .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
    .set("X-CampusX-CSRF", "1");

  assert.equal(response.status, 201);

  return response;
};

test("should reject My Registrations without authentication", async () => {
  const response = await request(app).get(endpoint);

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    success: false,
    message: "Authentication required",
  });
});

test("should reject organizer access to My Registrations", async () => {
  const organizer = await createTestUser("organizer");
  const organizerToken = createToken(organizer);

  const response = await request(app)
    .get(endpoint)
    .set("Cookie", `campusx_session=${organizerToken}`);

  assert.equal(response.status, 403);

  assert.deepEqual(response.body, {
    success: false,
    message: "Access denied",
  });
});

test("should return an empty array when student has no registrations", async () => {
  const student = await createTestUser();
  const studentToken = createToken(student);

  const response = await request(app)
    .get(endpoint)
    .set("Cookie", `campusx_session=${studentToken}`);

  assert.equal(response.status, 200);

  assert.equal(
    response.body.message,
    "Student registrations fetched successfully.",
  );

  assert.deepEqual(response.body.data, []);
});

test("should return only authenticated student's registrations with event details", async () => {
  const studentA = await createTestUser();
  const studentB = await createTestUser();

  const tokenA = createToken(studentA);
  const tokenB = createToken(studentB);

  const eventA = await createTestEvent("React Workshop");
  const eventB = await createTestEvent("Node.js Workshop");
  const eventC = await createTestEvent("MongoDB Workshop");

  await registerStudent(tokenA, eventA);
  await registerStudent(tokenA, eventB);
  await registerStudent(tokenB, eventC);

  const responseA = await request(app)
    .get(endpoint)
    .set("Cookie", `campusx_session=${tokenA}`);

  assert.equal(responseA.status, 200);
  assert.equal(responseA.body.data.length, 2);

  const expectedEvents = new Map([
    [eventA._id.toString(), eventA],
    [eventB._id.toString(), eventB],
  ]);

  for (const registration of responseA.body.data) {
    assert.ok(registration._id);

    assert.equal(registration.student, studentA._id.toString());

    assert.ok(registration.event);
    assert.ok(registration.event._id);

    const eventId = registration.event._id;
    const expectedEvent = expectedEvents.get(eventId);

    assert.ok(expectedEvent, "Student A received an unexpected event");

    assert.equal(registration.event.title, expectedEvent.title);

    assert.equal(
      registration.event.startDate,
      expectedEvent.startDate.toISOString(),
    );

    assert.equal(
      registration.event.endDate,
      expectedEvent.endDate.toISOString(),
    );
  }

  const returnedEventIds = responseA.body.data.map(
    (registration) => registration.event._id,
  );

  assert.equal(new Set(returnedEventIds).size, 2);

  assert.deepEqual(
    new Set(returnedEventIds),
    new Set([eventA._id.toString(), eventB._id.toString()]),
  );

  assert.ok(
    !returnedEventIds.includes(eventC._id.toString()),
    "Student B's registration must not be visible",
  );

  const responseB = await request(app)
    .get(endpoint)
    .set("Cookie", `campusx_session=${tokenB}`);

  assert.equal(responseB.status, 200);
  assert.equal(responseB.body.data.length, 1);

  assert.equal(responseB.body.data[0].student, studentB._id.toString());

  assert.equal(responseB.body.data[0].event._id, eventC._id.toString());
});

test("should exclude cancelled registrations from My Registrations", async () => {
  const student = await createTestUser();
  const token = createToken(student);
  const event = await createTestEvent("Cancellation Test Workshop");

  await registerStudent(token, event);

  const beforeCancellation = await request(app)
    .get(endpoint)
    .set("Cookie", `campusx_session=${token}`);

  assert.equal(beforeCancellation.status, 200);
  assert.equal(beforeCancellation.body.data.length, 1);

  const cancellationResponse = await request(app)
    .delete(`/api/v1/events/${event._id}/register`)
    .set("Cookie", `campusx_session=${token}`)
    .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
    .set("X-CampusX-CSRF", "1");

  assert.equal(cancellationResponse.status, 200);

  const afterCancellation = await request(app)
    .get(endpoint)
    .set("Cookie", `campusx_session=${token}`);

  assert.equal(afterCancellation.status, 200);
  assert.deepEqual(afterCancellation.body.data, []);

  const registrationCount = await Registration.countDocuments({
    student: student._id,
    event: event._id,
  });

  assert.equal(registrationCount, 0);
});
