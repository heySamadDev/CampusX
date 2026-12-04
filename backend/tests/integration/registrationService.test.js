import mongoose from "mongoose";
import { connectDB } from "../../src/config/db.js";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { Event } from "../../src/models/Event.js";
import { Registration } from "../../src/models/Registration.js";
import {
  registerForEventService,
  cancelRegistrationService,
} from "../../src/services/registrationService.js";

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

test("should register a student for approved event", async () => {
  let event;
  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "React Workshop",
      description: "Registration integration test",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    };

    event = await Event.create(eventData);

    assert.ok(event);

    const storedEvent = await Event.findOne({ _id: event._id });

    assert.equal(storedEvent.title, "React Workshop");
    assert.equal(storedEvent.status, "approved");

    const registration = await registerForEventService(
      studentId,
      event._id.toString(),
    );

    assert.ok(registration);

    const updatedEvent = await Event.findById(event._id);

    assert.equal(updatedEvent.registeredCount, 1);

    const storedRegistration = await Registration.findOne({
      student: studentId,
      event: event._id,
    });

    assert.ok(storedRegistration);

    await assert.rejects(
      registerForEventService(studentId, event._id.toString()),
      {
        message: "Already registered for this event",
      },
    );

    const eventAfterDuplicate = await Event.findById(event._id);

    assert.equal(eventAfterDuplicate.registeredCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should reject registration when event is full", async () => {
  let event;

  try {
    const studentA = new mongoose.Types.ObjectId();
    const studentB = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "React Workshop",
      description: "Registration integration test",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 1,
      status: "approved",
    };

    event = await Event.create(eventData);

    assert.ok(event);
    assert.equal(event.registeredCount, 0);

    const registrationA = await registerForEventService(
      studentA,
      event._id.toString(),
    );

    assert.ok(registrationA);

    const updatedEvent = await Event.findById(event._id);

    assert.equal(updatedEvent.registeredCount, 1);

    await assert.rejects(
      registerForEventService(studentB, event._id.toString()),
      {
        message: "Event is no longer available",
      },
    );

    const eventAfterRejection = await Event.findById(event._id);

    assert.equal(eventAfterRejection.registeredCount, 1);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 1);

    const registrationB = await Registration.findOne({
      student: studentB,
      event: event._id,
    });

    assert.equal(registrationB, null);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should prevent overbooking during concurrent registrations", async () => {
  let event;

  try {
    const studentA = new mongoose.Types.ObjectId();
    const studentB = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "Concurrent Registration Workshop",
      description: "Concurrency integration test",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 1,
      status: "approved",
    };
    event = await Event.create(eventData);

    assert.ok(event);
    assert.equal(event.registeredCount, 0);

    const results = await Promise.allSettled([
      registerForEventService(studentA, event._id.toString()),
      registerForEventService(studentB, event._id.toString()),
    ]);

    assert.equal(results.length, 2);

    const successfulRequests = results.filter(
      (result) => result.status === "fulfilled",
    );

    const failedRequests = results.filter(
      (result) => result.status === "rejected",
    );

    assert.equal(successfulRequests.length, 1);
    assert.equal(failedRequests.length, 1);

    assert.equal(failedRequests[0].reason.statusCode, 409);
    assert.equal(
      failedRequests[0].reason.message,
      "Event is no longer available",
    );

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.registeredCount, 1);

    const storedRegistrations = await Registration.find({
      event: event._id,
    });

    assert.equal(storedRegistrations.length, 1);

    assert.equal(
      storedRegistrations[0].student.toString(),
      successfulRequests[0].value.student.toString(),
    );
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should reject registration for pending event", async () => {
  let event;
  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "Pending React Workshop",
      description: "Pending registration integration test",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 10,
      status: "pending",
    };
    event = await Event.create(eventData);

    assert.ok(event);

    const storedEvent = await Event.findOne({ _id: event._id });

    assert.ok(storedEvent);
    assert.equal(storedEvent.title, "Pending React Workshop");
    assert.equal(storedEvent.status, "pending");

    await assert.rejects(
      registerForEventService(studentId, event._id.toString()),
      {
        message: "Only approved events can accept registrations",
      },
    );

    const eventAfterRejection = await Event.findOne({ _id: event._id });

    assert.ok(eventAfterRejection);
    assert.equal(eventAfterRejection.capacity, 10);
    assert.equal(eventAfterRejection.status, "pending");
    assert.equal(eventAfterRejection.registeredCount, 0);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 0);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should reject registration for rejected event", async () => {
  let event;
  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "Rejected React Workshop",
      description: "Rejected registration integration test",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 10,
      status: "rejected",
      rejectionReason: "Event details are incomplete",
    };
    event = await Event.create(eventData);

    assert.ok(event);

    const storedEvent = await Event.findOne({ _id: event._id });

    assert.ok(storedEvent);
    assert.equal(storedEvent.title, "Rejected React Workshop");
    assert.equal(storedEvent.status, "rejected");

    await assert.rejects(
      registerForEventService(studentId, event._id.toString()),
      {
        statusCode: 409,
        message: "Only approved events can accept registrations",
      },
    );

    const eventAfterRejection = await Event.findOne({ _id: event._id });

    assert.ok(eventAfterRejection);
    assert.equal(eventAfterRejection.capacity, 10);
    assert.equal(eventAfterRejection.status, "rejected");
    assert.equal(
      eventAfterRejection.rejectionReason,
      "Event details are incomplete",
    );
    assert.equal(eventAfterRejection.registeredCount, 0);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 0);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should reject registration for expired event", async () => {
  let event;
  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "Expired React Workshop",
      description: "Expired registration integration test",
      organizer: organizerId,
      startDate: new Date(Date.now() - 2 * 60 * 60 * 1000),
      endDate: new Date(Date.now() - 60 * 60 * 1000),
      capacity: 10,
      status: "approved",
    };
    event = await Event.create(eventData);

    assert.ok(event);

    const storedEvent = await Event.findOne({ _id: event._id });

    assert.ok(storedEvent);
    assert.equal(storedEvent.title, "Expired React Workshop");

    await assert.rejects(
      registerForEventService(studentId, event._id.toString()),
      {
        statusCode: 409,
        message: "Event registration is closed",
      },
    );

    const eventAfterRejection = await Event.findOne({ _id: event._id });

    assert.ok(eventAfterRejection);
    assert.equal(eventAfterRejection.capacity, 10);
    assert.equal(eventAfterRejection.status, "approved");
    assert.equal(eventAfterRejection.registeredCount, 0);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 0);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should allow registration during ongoing event", async () => {
  let event;
  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "Ongoing React Workshop",
      description: "Ongoing event registration test",
      organizer: organizerId,
      startDate: new Date(Date.now() - 60 * 60 * 1000),
      endDate: new Date(Date.now() + 60 * 60 * 1000),
      capacity: 10,
      status: "approved",
    };
    event = await Event.create(eventData);

    assert.ok(event);
    assert.equal(event.status, "approved");
    assert.equal(event.registeredCount, 0);

    const storedEvent = await Event.findOne({ _id: event._id });

    assert.ok(storedEvent);
    assert.equal(storedEvent.title, "Ongoing React Workshop");

    const registration = await registerForEventService(
      studentId,
      event._id.toString(),
    );

    assert.ok(registration);

    const afterRegistration = await Event.findOne({ _id: event._id });

    assert.ok(afterRegistration);
    assert.equal(afterRegistration.registeredCount, 1);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should reject invalid event ID", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const invalidEventId = "invalid-id";

  await assert.rejects(registerForEventService(studentId, invalidEventId), {
    statusCode: 400,
    message: "Invalid event ID",
  });
});

test("should reject registration for nonexistent event", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const nonexistentEventId = new mongoose.Types.ObjectId().toString();

  await assert.rejects(registerForEventService(studentId, nonexistentEventId), {
    statusCode: 404,
    message: "Event not found",
  });
});

test("should rollback seat reservation when registration creation fails", async (t) => {
  let event;

  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    const eventData = {
      title: "Transaction Rollback Workshop",
      description: "Transaction rollback integration test",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    };
    event = await Event.create(eventData);

    assert.ok(event);
    assert.equal(event.registeredCount, 0);

    t.mock.method(Registration.prototype, "save", async function () {
      throw new Error("Simulated registration save failure");
    });

    await assert.rejects(
      registerForEventService(studentId, event._id.toString()),
      {
        message: "Simulated registration save failure",
      },
    );

    const eventAfterRollback = await Event.findById(event._id);

    assert.ok(eventAfterRollback);
    assert.equal(eventAfterRollback.registeredCount, 0);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 0);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should cancel registration and reject duplicate cancellation", async () => {
  let event;

  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    event = await Event.create({
      title: "Registration Cancellation Workshop",
      description: "Testing student registration cancellation",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    });

    assert.ok(event);
    assert.equal(event.registeredCount, 0);

    const eventId = event._id.toString();

    const registration = await registerForEventService(studentId, eventId);

    assert.ok(registration);

    const eventBeforeCancellation = await Event.findById(event._id);

    assert.equal(eventBeforeCancellation.registeredCount, 1);

    const cancelledRegistration = await cancelRegistrationService(
      studentId,
      eventId,
    );

    assert.ok(cancelledRegistration);

    assert.equal(
      cancelledRegistration._id.toString(),
      registration._id.toString(),
    );

    const eventAfterCancellation = await Event.findById(event._id);

    assert.ok(eventAfterCancellation);
    assert.equal(eventAfterCancellation.registeredCount, 0);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 0);

    await assert.rejects(cancelRegistrationService(studentId, eventId), {
      message: "Registration not found",
    });

    const eventAfterSecondAttempt = await Event.findById(event._id);

    assert.ok(eventAfterSecondAttempt);
    assert.equal(eventAfterSecondAttempt.registeredCount, 0);

    const finalRegistrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(finalRegistrationCount, 0);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should reject cancellation after event has started", async () => {
  let event;

  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    event = await Event.create({
      title: "Ongoing Cancellation Test",
      description: "Testing cancellation after event start",
      organizer: organizerId,
      startDate: new Date(Date.now() - 60 * 60 * 1000),
      endDate: new Date(Date.now() + 60 * 60 * 1000),
      capacity: 2,
      status: "approved",
    });

    const eventId = event._id.toString();

    const registration = await registerForEventService(studentId, eventId);

    assert.ok(registration);

    await assert.rejects(cancelRegistrationService(studentId, eventId), {
      message: "Event cancellation is closed",
    });

    const savedRegistration = await Registration.findOne({
      student: studentId,
      event: event._id,
    });

    assert.ok(savedRegistration);

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.registeredCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});

test("should rollback registration deletion when seat release fails", async () => {
  let event;

  try {
    const studentId = new mongoose.Types.ObjectId();
    const organizerId = new mongoose.Types.ObjectId();

    event = await Event.create({
      title: "Cancellation Rollback Test",
      description: "Testing cancellation transaction rollback",
      organizer: organizerId,
      startDate: new Date(Date.now() + 60 * 60 * 1000),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
      capacity: 2,
      registeredCount: 0,
      status: "approved",
    });

    const registration = await Registration.create({
      student: studentId,
      event: event._id,
    });

    assert.ok(registration);

    const eventId = event._id.toString();

    await assert.rejects(cancelRegistrationService(studentId, eventId), {
      message: "Unable to release event seat",
    });

    const restoredRegistration = await Registration.findById(registration._id);

    assert.ok(restoredRegistration);

    assert.equal(
      restoredRegistration._id.toString(),
      registration._id.toString(),
    );

    const updatedEvent = await Event.findById(event._id);

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.registeredCount, 0);

    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    assert.equal(registrationCount, 1);
  } finally {
    if (event?._id) {
      await Registration.deleteMany({ event: event._id });
      await Event.deleteOne({ _id: event._id });
    }
  }
});
