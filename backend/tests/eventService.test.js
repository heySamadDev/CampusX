import test, { describe, mock } from "node:test";
import assert from "node:assert/strict";
import {
  rejectEventService,
  getEventForReviewService,
} from "../src/services/eventService.js";

describe("rejectEventService", () => {
  test("should reject an empty rejection reason", async () => {
    const fakeEventForReview = mock.fn(async () => {
      return {
        status: "pending",
      };
    });

    const fakePendingReject = mock.fn(async () => {
      return {
        status: "rejected",
      };
    });

    await assert.rejects(
      () =>
        rejectEventService(
          "507f1f77bcf86cd799439011",
          " ",
          fakeEventForReview,
          fakePendingReject,
        ),
      {
        statusCode: 400,
        message: "Rejection reason is required",
      },
    );

    assert.equal(fakeEventForReview.mock.callCount(), 0);
    assert.equal(fakePendingReject.mock.callCount(), 0);
  });
  test("should reject an invalid event ID", async () => {
    await assert.rejects(
      () => rejectEventService("invalid-id", "Missing workshop agenda"),
      {
        statusCode: 400,
        message: "Invalid event ID",
      },
    );
  });
  test("should reject a non-string rejection reason", async () => {
    await assert.rejects(
      () => rejectEventService("507f1f77bcf86cd799439011", null),
      {
        statusCode: 400,
        message: "Rejection reason is required",
      },
    );
  });
});

test("should retrieve an event using a mocked repository", async () => {
  const eventId = "507f1f77bcf86cd799439011";

  const fakeEvent = {
    status: "approved",
  };

  const fakeFindById = mock.fn(() => {
    return fakeEvent;
  });

  const result = await getEventForReviewService(eventId, fakeFindById);

  assert.equal(result.status, "approved");
  assert.equal(fakeFindById.mock.callCount(), 1);
  assert.equal(fakeFindById.mock.calls[0].arguments[0], eventId);
});

test("should throw 404 when event does not exist", async () => {
  const eventId = "507f1f77bcf86cd799439011";

  const fakeFindById = mock.fn(async () => null);

  await assert.rejects(() => getEventForReviewService(eventId, fakeFindById), {
    statusCode: 404,
    message: "Event not found",
  });
});

test("should not call repository for invalid event ID", async () => {
  const eventId = "invalid-id";

  const fakeFindById = mock.fn(async () => null);

  await assert.rejects(() => getEventForReviewService(eventId, fakeFindById), {
    statusCode: 400,
    message: "Invalid event ID",
  });

  assert.equal(fakeFindById.mock.callCount(), 0);
});

test("should not reject already approved event", async () => {
  const eventId = "507f1f77bcf86cd799439011";

  const fakePendingEvent = mock.fn(async () => {
    return {
      status: "rejected",
    };
  });

  const fakeGetEventForReview = mock.fn(async () => {
    return {
      status: "approved",
    };
  });

  await assert.rejects(
    () =>
      rejectEventService(
        eventId,
        "Missing workshop agenda",
        fakeGetEventForReview,
        fakePendingEvent,
      ),
    {
      statusCode: 409,
      message: "Only pending events can be rejected",
    },
  );

  assert.equal(fakeGetEventForReview.mock.callCount(), 1);
  assert.equal(fakePendingEvent.mock.callCount(), 0);
});

test("should successfully reject a pending event", async () => {
  const eventId = "507f1f77bcf86cd799439011";

  const fakeEventForReview = mock.fn(async () => {
    return {
      status: "pending",
    };
  });

  const fakeRejectPending = mock.fn(async () => {
    return {
      status: "rejected",
    };
  });

  const result = await rejectEventService(
    eventId,
    "Missing workshop agenda",
    fakeEventForReview,
    fakeRejectPending,
  );

  assert.equal(result.status, "rejected");

  assert.equal(fakeEventForReview.mock.callCount(), 1);
  assert.equal(fakeRejectPending.mock.callCount(), 1);
  assert.equal(
    fakeRejectPending.mock.calls[0].arguments[1],
    "Missing workshop agenda",
  );
  assert.equal(fakeRejectPending.mock.calls[0].arguments[0], eventId);
});

test("should reject when event is no longer pending", async () => {
  const eventId = "507f1f77bcf86cd799439011";

  const fakeGetEventForReview = mock.fn(async () => {
    return {
      status: "pending",
    };
  });

  const fakeRejectPending = mock.fn(async () => null);

  await assert.rejects(
    () =>
      rejectEventService(
        eventId,
        "Missing workshop agenda",
        fakeGetEventForReview,
        fakeRejectPending,
      ),
    {
      statusCode: 409,
      message: "Event is no longer pending",
    },
  );

  assert.equal(fakeGetEventForReview.mock.callCount(), 1);
  assert.equal(fakeRejectPending.mock.callCount(), 1);
});
