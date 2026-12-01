import mongoose from "mongoose";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { Event } from "../../src/models/Event.js";
import { connectDB } from "../../src/config/db.js";
import { rejectPendingEvent } from "../../src/repositories/eventRepository.js";
import { Registration } from "../../src/models/Registration.js";

const testEventData = {
  title: "Integration Test Workshop",
  description: "Testing the CampusX rejection repository",
  organizer: new mongoose.Types.ObjectId(),
  startDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
  endDate: new Date(Date.now() + 26 * 60 * 60 * 1000),
  capacity: 30,
};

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

test("should create a valid event with defaults", async () => {
  const event = new Event(testEventData);

  await event.validate();

  assert.equal(event.status, "pending");
  assert.equal(event.rejectionCount, 0);
  assert.equal(event.rejectionReason, null);
  assert.equal(event.reviewHistory.length, 0);
});

test("should save and clean up a test event", async () => {
  let createdEvent;

  try {
    createdEvent = await Event.create(testEventData);

    const storedEvent = await Event.findById(createdEvent._id);

    assert.ok(storedEvent);
    assert.equal(storedEvent.title, "Integration Test Workshop");
    assert.equal(storedEvent.status, "pending");
  } finally {
    if (createdEvent?._id) {
      await Event.deleteOne({ _id: createdEvent._id });
    }
  }
});

test("should reject a pending event in mongodb", async () => {
  let createdEvent;

  try {
    createdEvent = await Event.create(testEventData);

    const updatedEvent = await rejectPendingEvent(
      createdEvent._id,
      "Missing workshop agenda",
    );

    assert.ok(updatedEvent);
    assert.equal(updatedEvent.status, "rejected");

    const storedEvent = await Event.findById(createdEvent._id);

    assert.ok(storedEvent);
    assert.equal(storedEvent.status, "rejected");
    assert.equal(storedEvent.rejectionReason, "Missing workshop agenda");
    assert.equal(storedEvent.rejectionCount, 1);
    assert.equal(storedEvent.reviewHistory.length, 1);
    assert.equal(storedEvent.reviewHistory[0].decision, "rejected");
    assert.equal(
      storedEvent.reviewHistory[0].reason,
      "Missing workshop agenda",
    );
  } finally {
    if (createdEvent?._id) {
      await Event.deleteOne({ _id: createdEvent._id });
    }
  }
});

test("should not reject already approved event", async () => {
  let createdEvent;

  try {
    createdEvent = await Event.create({
      ...testEventData,
      status: "approved",
    });

    const result = await rejectPendingEvent(
      createdEvent._id,
      "Missing workshop agenda",
    );

    assert.equal(result, null);

    const storedEvent = await Event.findById(createdEvent._id);

    assert.ok(storedEvent);
    assert.equal(storedEvent.status, "approved");
    assert.equal(storedEvent.rejectionCount, 0);
    assert.equal(storedEvent.reviewHistory.length, 0);
  } finally {
    if (createdEvent?._id) {
      await Event.deleteOne({ _id: createdEvent._id });
    }
  }
});

test("should create a unique student-event index", async () => {
  await Registration.init();

  const indexes = await Registration.listIndexes();

  const registrationIndex = indexes.find(
    (index) => index.key.student === 1 && index.key.event === 1,
  );

  assert.ok(registrationIndex);
  assert.equal(registrationIndex.unique, true);
});

test("should prevent duplicate student-event registrations", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const eventId = new mongoose.Types.ObjectId();

  const registrationData = {
    student: studentId,
    event: eventId,
  };

  try {
    await Registration.init();

    await Registration.create(registrationData);

    await assert.rejects(() => Registration.create(registrationData), {
      code: 11000,
    });

    const count = await Registration.countDocuments(registrationData);

    assert.equal(count, 1);
  } finally {
    await Registration.deleteMany(registrationData);
  }
});
