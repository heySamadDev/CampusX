import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "../../src/app.js";
import { connectDB } from "../../src/config/db.js";
import { User } from "../../src/models/User.js";
import { Event } from "../../src/models/Event.js";
import { Registration } from "../../src/models/Registration.js";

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

test("should reject registration without authentication", async () => {
  const response = await request(app).post(
    "/api/v1/events/507f1f77bcf86cd799439011/register",
  );

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    success: false,
    message: "Authentication required",
  });
});

test("should reject organizer registration with 403", async () => {
  let organizer;

  try {
    organizer = await User.create({
      name: "Test Organizer",
      email: `test-organizer-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "organizer",
      isActive: true,
    });

    const organizerToken = jwt.sign(
      { sub: organizer._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .post("/api/v1/events/507f1f77bcf86cd799439011/register")
      .set("Cookie", `campusx_session=${organizerToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(response.status, 403);

    assert.deepEqual(response.body, {
      success: false,
      message: "Access denied",
    });
  } finally {
    if (organizer?._id) {
      await User.deleteOne({ _id: organizer._id });
    }
  }
});

test("should register an authenticated student with 201", async () => {
  let student;
  let event;

  try {
    student = await User.create({
      name: "Test Student",
      email: `test-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    event = await Event.create({
      title: "Registration API Test Workshop",
      description: "Testing successful registration through HTTP",
      organizer: new mongoose.Types.ObjectId(),
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    });

    assert.equal(event.registeredCount, 0);

    const studentToken = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .post(`/api/v1/events/${event._id}/register`)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(response.status, 201);

    assert.equal(
      response.body.message,
      "Event registration confirmed. Your seat has been reserved.",
    );

    assert.equal(response.body.data.student, student._id.toString());
    assert.equal(response.body.data.event, event._id.toString());

    const savedRegistration = await Registration.findOne({
      student: student._id,
      event: event._id,
    });

    assert.ok(savedRegistration);

    assert.equal(response.body.data._id, savedRegistration._id.toString());

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.registeredCount, 1);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }

    if (student?._id) {
      await User.deleteOne({ _id: student._id });
    }
  }
});

test("should reject duplicate student registration with 409", async () => {
  let student;
  let event;

  try {
    student = await User.create({
      name: "Duplicate Registration Student",
      email: `duplicate-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    event = await Event.create({
      title: "Duplicate Registration Workshop",
      description: "Testing duplicate registration through HTTP",
      organizer: new mongoose.Types.ObjectId(),
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    });

    const studentToken = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const registrationUrl = `/api/v1/events/${event._id}/register`;

    const firstResponse = await request(app)
      .post(registrationUrl)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(firstResponse.status, 201);

    const secondResponse = await request(app)
      .post(registrationUrl)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(secondResponse.status, 409);

    assert.deepEqual(secondResponse.body, {
      success: false,
      message: "Already registered for this event",
    });

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.registeredCount, 1);

    const registrationCount = await Registration.countDocuments({
      student: student._id,
      event: event._id,
    });

    assert.equal(registrationCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }

    if (student?._id) {
      await User.deleteOne({ _id: student._id });
    }
  }
});

test("should reject registration when event capacity is full", async () => {
  let studentA;
  let studentB;
  let event;

  try {
    studentA = await User.create({
      name: "Capacity Test Student A",
      email: `capacity-a-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    studentB = await User.create({
      name: "Capacity Test Student B",
      email: `capacity-b-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    event = await Event.create({
      title: "Event Capacity API Test",
      description: "Testing event capacity enforcement through HTTP",
      organizer: new mongoose.Types.ObjectId(),
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 1,
      status: "approved",
    });

    assert.equal(event.registeredCount, 0);

    const studentAToken = jwt.sign(
      { sub: studentA._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const studentBToken = jwt.sign(
      { sub: studentB._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const registrationUrl = `/api/v1/events/${event._id}/register`;

    const firstResponse = await request(app)
      .post(registrationUrl)
      .set("Cookie", `campusx_session=${studentAToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(firstResponse.status, 201);

    const secondResponse = await request(app)
      .post(registrationUrl)
      .set("Cookie", `campusx_session=${studentBToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(secondResponse.status, 409);

    assert.deepEqual(secondResponse.body, {
      success: false,
      message: "Event is no longer available",
    });

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.capacity, 1);
    assert.equal(updatedEvent.registeredCount, 1);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 1);

    const registrationA = await Registration.findOne({
      student: studentA._id,
      event: event._id,
    });

    assert.ok(registrationA);

    const registrationB = await Registration.findOne({
      student: studentB._id,
      event: event._id,
    });

    assert.equal(registrationB, null);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }

    if (studentA?._id) {
      await User.deleteOne({ _id: studentA._id });
    }

    if (studentB?._id) {
      await User.deleteOne({ _id: studentB._id });
    }
  }
});

test("should prevent overbooking during concurrent HTTP registrations", async () => {
  let studentA;
  let studentB;
  let event;

  try {
    studentA = await User.create({
      name: "Concurrent Student A",
      email: `concurrent-a-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    studentB = await User.create({
      name: "Concurrent Student B",
      email: `concurrent-b-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    event = await Event.create({
      title: "Concurrent Registration Workshop",
      description: "Testing simultaneous HTTP registration requests",
      organizer: new mongoose.Types.ObjectId(),
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 1,
      status: "approved",
    });

    assert.equal(event.registeredCount, 0);

    const tokenA = jwt.sign(
      { sub: studentA._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const tokenB = jwt.sign(
      { sub: studentB._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const registrationUrl = `/api/v1/events/${event._id}/register`;

    const [responseA, responseB] = await Promise.all([
      request(app)
        .post(registrationUrl)
        .set("Cookie", `campusx_session=${tokenA}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .set("X-CampusX-CSRF", "1"),

      request(app)
        .post(registrationUrl)
        .set("Cookie", `campusx_session=${tokenB}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .set("X-CampusX-CSRF", "1"),
    ]);

    const statuses = [responseA.status, responseB.status].sort((a, b) => a - b);

    assert.deepEqual(statuses, [201, 409]);

    const successfulResponse = responseA.status === 201 ? responseA : responseB;

    const rejectedResponse = responseA.status === 409 ? responseA : responseB;

    assert.deepEqual(rejectedResponse.body, {
      success: false,
      message: "Event is no longer available",
    });

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.capacity, 1);
    assert.equal(updatedEvent.registeredCount, 1);

    const registrations = await Registration.find({
      event: event._id,
    });

    assert.equal(registrations.length, 1);

    assert.equal(
      registrations[0].student.toString(),
      successfulResponse.body.data.student,
    );
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }

    if (studentA?._id) {
      await User.deleteOne({ _id: studentA._id });
    }

    if (studentB?._id) {
      await User.deleteOne({ _id: studentB._id });
    }
  }
});

test("should reject cancellation without authentication", async () => {
  const response = await request(app).delete(
    "/api/v1/events/507f1f77bcf86cd799439011/register",
  );

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    success: false,
    message: "Authentication required",
  });
});

test("should reject organizer cancellation with 403", async () => {
  let organizer;

  try {
    organizer = await User.create({
      name: "Cancellation Test Organizer",
      email: `cancel-organizer-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "organizer",
      isActive: true,
    });

    const organizerToken = jwt.sign(
      { sub: organizer._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .delete("/api/v1/events/507f1f77bcf86cd799439011/register")
      .set("Cookie", `campusx_session=${organizerToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(response.status, 403);

    assert.deepEqual(response.body, {
      success: false,
      message: "Access denied",
    });
  } finally {
    if (organizer?._id) {
      await User.deleteOne({ _id: organizer._id });
    }
  }
});

test("should cancel student registration and reject a second cancellation", async () => {
  let student;
  let event;

  try {
    student = await User.create({
      name: "Cancellation Test Student",
      email: `cancel-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    event = await Event.create({
      title: "Cancellation API Test Workshop",
      description: "Testing cancellation through HTTP",
      organizer: new mongoose.Types.ObjectId(),
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    });

    assert.equal(event.registeredCount, 0);

    const studentToken = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const registrationUrl = `/api/v1/events/${event._id}/register`;

    const registrationResponse = await request(app)
      .post(registrationUrl)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(registrationResponse.status, 201);

    const registeredEvent = await Event.findById(event._id);

    assert.ok(registeredEvent);
    assert.equal(registeredEvent.registeredCount, 1);

    const cancellationResponse = await request(app)
      .delete(registrationUrl)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(cancellationResponse.status, 200);

    assert.equal(
      cancellationResponse.body.message,
      "Event registration cancelled successfully. Your seat has been released.",
    );

    assert.equal(
      cancellationResponse.body.data._id,
      registrationResponse.body.data._id,
    );

    assert.equal(
      cancellationResponse.body.data.student,
      student._id.toString(),
    );

    assert.equal(cancellationResponse.body.data.event, event._id.toString());

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 0);

    const eventAfterCancellation = await Event.findById(event._id);

    assert.ok(eventAfterCancellation);
    assert.equal(eventAfterCancellation.registeredCount, 0);

    const secondCancellationResponse = await request(app)
      .delete(registrationUrl)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(secondCancellationResponse.status, 404);

    assert.deepEqual(secondCancellationResponse.body, {
      success: false,
      message: "Registration not found",
    });

    const finalEvent = await Event.findById(event._id);

    assert.ok(finalEvent);
    assert.equal(finalEvent.registeredCount, 0);

    const finalRegistrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(finalRegistrationCount, 0);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }

    if (student?._id) {
      await User.deleteOne({ _id: student._id });
    }
  }
});

test("should reject cancellation after event has started with 409", async () => {
  let student;
  let event;

  try {
    student = await User.create({
      name: "Ongoing Cancellation Test Student",
      email: `ongoing-cancel-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    event = await Event.create({
      title: "Ongoing Event Cancellation Test",
      description: "Testing cancellation restrictions through HTTP",
      organizer: new mongoose.Types.ObjectId(),
      startDate: new Date(Date.now() - 60 * 60 * 1000),
      endDate: new Date(Date.now() + 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    });

    const studentToken = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const registrationUrl = `/api/v1/events/${event._id}/register`;

    const registrationResponse = await request(app)
      .post(registrationUrl)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(registrationResponse.status, 201);

    const cancellationResponse = await request(app)
      .delete(registrationUrl)
      .set("Cookie", `campusx_session=${studentToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(cancellationResponse.status, 409);

    assert.deepEqual(cancellationResponse.body, {
      success: false,
      message: "Event cancellation is closed",
    });

    const savedRegistration = await Registration.findOne({
      student: student._id,
      event: event._id,
    });

    assert.ok(savedRegistration);

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.registeredCount, 1);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }

    if (student?._id) {
      await User.deleteOne({ _id: student._id });
    }
  }
});

test("should prevent a student from cancelling another student's registration", async () => {
  let studentA;
  let studentB;
  let event;

  try {
    studentA = await User.create({
      name: "Cancellation Ownership Student A",
      email: `cancel-owner-a-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    studentB = await User.create({
      name: "Cancellation Ownership Student B",
      email: `cancel-owner-b-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    event = await Event.create({
      title: "Registration Ownership Test",
      description: "Testing cancellation registration ownership",
      organizer: new mongoose.Types.ObjectId(),
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    });

    const tokenA = jwt.sign(
      { sub: studentA._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const tokenB = jwt.sign(
      { sub: studentB._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const registrationUrl = `/api/v1/events/${event._id}/register`;

    const registrationResponse = await request(app)
      .post(registrationUrl)
      .set("Cookie", `campusx_session=${tokenA}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(registrationResponse.status, 201);

    const cancellationResponse = await request(app)
      .delete(registrationUrl)
      .set("Cookie", `campusx_session=${tokenB}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(cancellationResponse.status, 404);

    assert.deepEqual(cancellationResponse.body, {
      success: false,
      message: "Registration not found",
    });

    const registrationA = await Registration.findOne({
      student: studentA._id,
      event: event._id,
    });

    assert.ok(registrationA);

    assert.equal(
      registrationA._id.toString(),
      registrationResponse.body.data._id,
    );

    const registrationB = await Registration.findOne({
      student: studentB._id,
      event: event._id,
    });

    assert.equal(registrationB, null);

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.registeredCount, 1);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }

    if (studentA?._id) {
      await User.deleteOne({ _id: studentA._id });
    }

    if (studentB?._id) {
      await User.deleteOne({ _id: studentB._id });
    }
  }
});
