import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";

import app from "../../src/app.js";
import { connectDB } from "../../src/config/db.js";

import jwt from "jsonwebtoken";
import { User } from "../../src/models/User.js";
import { OrganizerApplication } from "../../src/models/OrganizerApplication.js";

const endpoint = "/api/v1/organizer-applications";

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

test("POST /api/v1/organizer-applications rejects unauthenticated requests", async () => {
  const response = await request(app).post(endpoint).send({
    reason: "I want to organize technical workshops for students.",
  });

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    success: false,
    message: "Authentication required",
  });
});

test("should allow a student to submit an organizer application", async () => {
  let student;

  const reason = "I want to organize technical workshops for students.";

  try {
    student = await User.create({
      name: "Organizer Applicant",
      email: `organizer-applicant-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const token = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .post(endpoint)
      .set("Cookie", `campusx_session=${token}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1")
      .send({ reason });

    assert.equal(response.status, 201);

    assert.equal(
      response.body.message,
      "Organizer application submitted successfully",
    );

    assert.equal(response.body.data.status, "pending");
    assert.equal(response.body.data.reason, reason);

    assert.equal(response.body.data.user, student._id.toString());

    const savedApplication = await OrganizerApplication.findOne({
      user: student._id,
    });

    assert.ok(savedApplication);

    assert.equal(savedApplication.status, "pending");
    assert.equal(savedApplication.reason, reason);
    assert.equal(savedApplication.reviewedBy, null);
    assert.equal(savedApplication.reviewedAt, null);

    const savedUser = await User.findById(student._id);

    assert.equal(savedUser.role, "student");
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });

      await User.deleteOne({
        _id: student._id,
      });
    }
  }
});

test("should reject duplicate pending organizer applications", async () => {
  let student;

  try {
    student = await User.create({
      name: "Duplicate Application Student",
      email: `duplicate-organizer-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const token = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const firstResponse = await request(app)
      .post(endpoint)
      .set("Cookie", `campusx_session=${token}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1")
      .send({
        reason: "I want to organize coding workshops.",
      });

    assert.equal(firstResponse.status, 201);

    const secondResponse = await request(app)
      .post(endpoint)
      .set("Cookie", `campusx_session=${token}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1")
      .send({
        reason: "I want to organize another workshop.",
      });

    assert.equal(secondResponse.status, 409);

    assert.deepEqual(secondResponse.body, {
      success: false,
      message: "Organizer application is already pending",
    });

    const applications = await OrganizerApplication.find({
      user: student._id,
    });

    assert.equal(applications.length, 1);
    assert.equal(applications[0].status, "pending");
    assert.equal(
      applications[0].reason,
      "I want to organize coding workshops.",
    );
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });

      await User.deleteOne({
        _id: student._id,
      });
    }
  }
});

test("should reject organizer applications from organizer and admin accounts", async () => {
  for (const role of ["organizer", "admin"]) {
    let user;

    try {
      user = await User.create({
        name: `Role Restriction Test ${role}`,
        email: `role-restriction-${new mongoose.Types.ObjectId()}@example.com`,
        passwordHash: "test-placeholder-hash",
        role,
        isActive: true,
      });

      const token = jwt.sign(
        { sub: user._id.toString() },
        process.env.JWT_SECRET,
        {
          algorithm: "HS256",
          expiresIn: "10m",
        },
      );

      const response = await request(app)
        .post(endpoint)
        .set("Cookie", `campusx_session=${token}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .set("X-CampusX-CSRF", "1")
        .send({
          reason: "I want to become an organizer.",
        });

      assert.equal(response.status, 403);

      assert.deepEqual(response.body, {
        success: false,
        message: "Access denied",
      });

      const application = await OrganizerApplication.findOne({
        user: user._id,
      });

      assert.equal(application, null);
    } finally {
      if (user?._id) {
        await OrganizerApplication.deleteMany({
          user: user._id,
        });

        await User.deleteOne({
          _id: user._id,
        });
      }
    }
  }
});

test("should allow a student to resubmit a rejected organizer application", async () => {
  let student;

  try {
    student = await User.create({
      name: "Resubmission Test Student",
      email: `resubmit-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const originalApplication = await OrganizerApplication.create({
      user: student._id,
      reason: "Original application reason",
      status: "rejected",
      reviewedBy: new mongoose.Types.ObjectId(),
      reviewedAt: new Date(),
      reviewNote: "Please provide more details.",
    });

    const token = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .patch(`${endpoint}/resubmit`)
      .set("Cookie", `campusx_session=${token}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1")
      .send({
        reason: "I want to organize workshops for new developers.",
      });

    assert.equal(response.status, 200);

    assert.equal(
      response.body.message,
      "Organizer application resubmitted successfully",
    );

    assert.equal(response.body.data.status, "pending");

    const updatedApplication = await OrganizerApplication.findOne({
      user: student._id,
    });

    assert.ok(updatedApplication);

    assert.equal(
      updatedApplication._id.toString(),
      originalApplication._id.toString(),
    );

    assert.equal(
      updatedApplication.reason,
      "I want to organize workshops for new developers.",
    );

    assert.equal(updatedApplication.status, "pending");

    assert.equal(updatedApplication.reviewedBy, null);
    assert.equal(updatedApplication.reviewedAt, null);
    assert.equal(updatedApplication.reviewNote, "");

    const applicationCount = await OrganizerApplication.countDocuments({
      user: student._id,
    });

    assert.equal(applicationCount, 1);

    const savedStudent = await User.findById(student._id);

    assert.equal(savedStudent.role, "student");
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });

      await User.deleteOne({
        _id: student._id,
      });
    }
  }
});

test("should reject resubmission of pending and approved applications", async () => {
  for (const status of ["pending", "approved"]) {
    let student;

    try {
      student = await User.create({
        name: `Resubmission Restriction ${status}`,
        email: `resubmit-${status}-${new mongoose.Types.ObjectId()}@example.com`,
        passwordHash: "test-placeholder-hash",
        role: "student",
        isActive: true,
      });

      const application = await OrganizerApplication.create({
        user: student._id,
        reason: "Original application reason",
        status,
      });

      const token = jwt.sign(
        { sub: student._id.toString() },
        process.env.JWT_SECRET,
        {
          algorithm: "HS256",
          expiresIn: "10m",
        },
      );

      const response = await request(app)
        .patch(`${endpoint}/resubmit`)
        .set("Cookie", `campusx_session=${token}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .set("X-CampusX-CSRF", "1")
        .send({
          reason: "Updated application reason",
        });

      assert.equal(response.status, 409);

      assert.deepEqual(response.body, {
        success: false,
        message: "Only rejected applications can be resubmitted",
      });

      const savedApplication = await OrganizerApplication.findById(
        application._id,
      );

      assert.ok(savedApplication);

      assert.equal(savedApplication.status, status);

      assert.equal(savedApplication.reason, "Original application reason");

      const applicationCount = await OrganizerApplication.countDocuments({
        user: student._id,
      });

      assert.equal(applicationCount, 1);
    } finally {
      if (student?._id) {
        await OrganizerApplication.deleteMany({
          user: student._id,
        });

        await User.deleteOne({
          _id: student._id,
        });
      }
    }
  }
});

test("should allow admin to view only pending organizer applications", async () => {
  let admin;
  let studentA;
  let studentB;

  try {
    admin = await User.create({
      name: "Test Admin",
      email: `admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    studentA = await User.create({
      name: "Pending Applicant",
      email: `pending-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    studentB = await User.create({
      name: "Rejected Applicant",
      email: `rejected-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const pendingApplication = await OrganizerApplication.create({
      user: studentA._id,
      reason: "I want to organize coding events.",
      status: "pending",
    });

    const rejectedApplication = await OrganizerApplication.create({
      user: studentB._id,
      reason: "I want to organize workshops.",
      status: "rejected",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .get(`${endpoint}/pending`)
      .set("Cookie", `campusx_session=${adminToken}`);

    assert.equal(response.status, 200);

    assert.equal(
      response.body.message,
      "Pending organizer applications fetched successfully",
    );

    assert.ok(Array.isArray(response.body.data));

    const returnedApplication = response.body.data.find(
      (application) => application._id === pendingApplication._id.toString(),
    );

    assert.ok(returnedApplication);

    assert.equal(returnedApplication.status, "pending");
    assert.equal(returnedApplication.reason, pendingApplication.reason);

    assert.equal(returnedApplication.user._id, studentA._id.toString());

    assert.equal(returnedApplication.user.name, studentA.name);
    assert.equal(returnedApplication.user.email, studentA.email);
    assert.equal(returnedApplication.user.role, "student");
    assert.equal(
      Object.hasOwn(returnedApplication.user, "passwordHash"),
      false,
    );

    const rejectedReturned = response.body.data.some(
      (application) => application._id === rejectedApplication._id.toString(),
    );

    assert.equal(rejectedReturned, false);

    assert.ok(
      response.body.data.every(
        (application) => application.status === "pending",
      ),
    );
  } finally {
    const userIds = [admin?._id, studentA?._id, studentB?._id].filter(Boolean);

    await OrganizerApplication.deleteMany({
      user: { $in: userIds },
    });

    await User.deleteMany({
      _id: { $in: userIds },
    });
  }
});

test("should restrict pending organizer applications to admins", async () => {
  const unauthenticatedResponse = await request(app).get(`${endpoint}/pending`);

  assert.equal(unauthenticatedResponse.status, 401);

  assert.deepEqual(unauthenticatedResponse.body, {
    success: false,
    message: "Authentication required",
  });

  for (const role of ["student", "organizer"]) {
    let user;

    try {
      user = await User.create({
        name: `Pending Applications Access Test ${role}`,
        email: `pending-access-${new mongoose.Types.ObjectId()}@example.com`,
        passwordHash: "test-placeholder-hash",
        role,
        isActive: true,
      });

      const token = jwt.sign(
        { sub: user._id.toString() },
        process.env.JWT_SECRET,
        {
          algorithm: "HS256",
          expiresIn: "10m",
        },
      );

      const response = await request(app)
        .get(`${endpoint}/pending`)
        .set("Cookie", `campusx_session=${token}`);

      assert.equal(response.status, 403);

      assert.deepEqual(response.body, {
        success: false,
        message: "Access denied",
      });
    } finally {
      if (user?._id) {
        await User.deleteOne({ _id: user._id });
      }
    }
  }
});

test("should approve an organizer application and promote student", async () => {
  let admin;
  let student;

  try {
    admin = await User.create({
      name: "Approval Test Admin",
      email: `approval-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    student = await User.create({
      name: "Approval Test Student",
      email: `approval-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize technical workshops.",
      status: "pending",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .patch(`${endpoint}/${application._id}/approve`)
      .set("Cookie", `campusx_session=${adminToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(response.status, 200);

    assert.equal(
      response.body.message,
      "Organizer application approved successfully",
    );

    assert.equal(response.body.data.status, "approved");

    const updatedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(updatedApplication);

    assert.equal(updatedApplication.status, "approved");

    assert.equal(
      updatedApplication.reviewedBy.toString(),
      admin._id.toString(),
    );

    assert.ok(updatedApplication.reviewedAt instanceof Date);

    const updatedStudent = await User.findById(student._id);

    assert.ok(updatedStudent);

    assert.equal(updatedStudent.role, "organizer");

    assert.equal(updatedStudent.isActive, true);

    assert.equal(updatedApplication._id.toString(), application._id.toString());
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });
    }

    const userIds = [admin?._id, student?._id].filter(Boolean);

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should reject duplicate organizer application approval", async () => {
  let admin;
  let student;

  try {
    admin = await User.create({
      name: "Duplicate Approval Admin",
      email: `duplicate-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    student = await User.create({
      name: "Duplicate Approval Student",
      email: `duplicate-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize coding workshops.",
      status: "pending",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const approvalUrl = `${endpoint}/${application._id}/approve`;

    // First approval should succeed
    const firstResponse = await request(app)
      .patch(approvalUrl)
      .set("Cookie", `campusx_session=${adminToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(firstResponse.status, 200);

    // Second approval should be rejected
    const secondResponse = await request(app)
      .patch(approvalUrl)
      .set("Cookie", `campusx_session=${adminToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(secondResponse.status, 409);

    assert.deepEqual(secondResponse.body, {
      success: false,
      message: "Application does not exist or is no longer pending",
    });

    // Verify application remains approved
    const updatedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(updatedApplication);
    assert.equal(updatedApplication.status, "approved");

    assert.equal(
      updatedApplication.reviewedBy.toString(),
      admin._id.toString(),
    );

    // Verify user remains an organizer
    const updatedStudent = await User.findById(student._id);

    assert.ok(updatedStudent);
    assert.equal(updatedStudent.role, "organizer");
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });
    }

    const userIds = [admin?._id, student?._id].filter(Boolean);

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should rollback application approval when student promotion fails", async () => {
  let admin;
  let student;

  try {
    admin = await User.create({
      name: "Rollback Test Admin",
      email: `rollback-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    student = await User.create({
      name: "Rollback Test Student",
      email: `rollback-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: false,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize technical workshops.",
      status: "pending",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    // 5. Attempt approval
    const response = await request(app)
      .patch(`${endpoint}/${application._id}/approve`)
      .set("Cookie", `campusx_session=${adminToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1");

    assert.equal(response.status, 409);

    assert.deepEqual(response.body, {
      success: false,
      message: "Applicant is no longer an active student",
    });

    const savedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(savedApplication);

    assert.equal(savedApplication.status, "pending");
    assert.equal(savedApplication.reviewedBy, null);
    assert.equal(savedApplication.reviewedAt, null);

    const savedStudent = await User.findById(student._id);

    assert.ok(savedStudent);

    assert.equal(savedStudent.role, "student");
    assert.equal(savedStudent.isActive, false);
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });
    }

    const userIds = [admin?._id, student?._id].filter(Boolean);

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

export const rejectPendingOrganizerApplication = async (
  applicationId,
  adminId,
  reviewNote,
) => {
  return OrganizerApplication.findOneAndUpdate(
    {
      _id: applicationId,
      status: "pending",
    },
    {
      $set: {
        status: "rejected",
        reviewedBy: adminId,
        reviewedAt: new Date(),
        reviewNote,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );
};

test("should allow admin to reject a pending organizer application", async () => {
  let admin;
  let student;

  try {
    admin = await User.create({
      name: "Rejection Test Admin",
      email: `rejection-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    student = await User.create({
      name: "Rejection Test Student",
      email: `rejection-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize coding workshops.",
      status: "pending",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const reviewNote = "Please provide more details about your event plans.";

    const response = await request(app)
      .patch(`${endpoint}/${application._id}/reject`)
      .set("Cookie", `campusx_session=${adminToken}`)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1")
      .send({ reviewNote });

    assert.equal(response.status, 200);

    assert.equal(
      response.body.message,
      "Organizer application rejected successfully",
    );

    assert.equal(response.body.data.status, "rejected");
    assert.equal(response.body.data.reviewNote, reviewNote);

    const updatedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(updatedApplication);

    assert.equal(updatedApplication.status, "rejected");

    assert.equal(updatedApplication.reviewNote, reviewNote);

    assert.equal(
      updatedApplication.reviewedBy.toString(),
      admin._id.toString(),
    );

    assert.ok(updatedApplication.reviewedAt instanceof Date);

    assert.equal(updatedApplication._id.toString(), application._id.toString());

    const updatedStudent = await User.findById(student._id);

    assert.ok(updatedStudent);
    assert.equal(updatedStudent.role, "student");
    assert.equal(updatedStudent.isActive, true);

    const applicationCount = await OrganizerApplication.countDocuments({
      user: student._id,
    });

    assert.equal(applicationCount, 1);
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });
    }

    const userIds = [admin?._id, student?._id].filter(Boolean);

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should reject invalid organizer application rejection reasons", async () => {
  let admin;
  let student;

  try {
    admin = await User.create({
      name: "Validation Test Admin",
      email: `validation-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    student = await User.create({
      name: "Validation Test Student",
      email: `validation-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize programming events.",
      status: "pending",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const invalidBodies = [
      {},
      { reviewNote: "" },
      { reviewNote: "   " },
      { reviewNote: "A".repeat(501) },
      { reviewNote: 123 },
    ];

    for (const body of invalidBodies) {
      const response = await request(app)
        .patch(`${endpoint}/${application._id}/reject`)
        .set("Cookie", `campusx_session=${adminToken}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .set("X-CampusX-CSRF", "1")
        .send(body);

      assert.equal(response.status, 400);

      assert.equal(
        response.body.message,
        "Review note must contain between 1 and 500 characters",
      );
    }

    const savedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(savedApplication);

    assert.equal(savedApplication.status, "pending");
    assert.equal(savedApplication.reviewedBy, null);
    assert.equal(savedApplication.reviewedAt, null);
    assert.equal(savedApplication.reviewNote, "");

    const savedStudent = await User.findById(student._id);

    assert.ok(savedStudent);
    assert.equal(savedStudent.role, "student");
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });
    }

    const userIds = [admin?._id, student?._id].filter(Boolean);

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should prevent rejection of already reviewed organizer applications", async () => {
  let admin;
  const createdUsers = [];

  try {
    admin = await User.create({
      name: "Review Conflict Admin",
      email: `review-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const scenarios = [
      {
        status: "approved",
        userRole: "organizer",
      },
      {
        status: "rejected",
        userRole: "student",
      },
    ];

    for (const scenario of scenarios) {
      const user = await User.create({
        name: `Reviewed Application ${scenario.status}`,
        email: `review-${scenario.status}-${new mongoose.Types.ObjectId()}@example.com`,
        passwordHash: "test-placeholder-hash",
        role: scenario.userRole,
        isActive: true,
      });

      createdUsers.push(user);

      const application = await OrganizerApplication.create({
        user: user._id,
        reason: "I want to organize technical workshops.",
        status: scenario.status,
        reviewedBy: admin._id,
        reviewedAt: new Date(),
        reviewNote:
          scenario.status === "rejected" ? "Please provide more details." : "",
      });

      const response = await request(app)
        .patch(`${endpoint}/${application._id}/reject`)
        .set("Cookie", `campusx_session=${adminToken}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .set("X-CampusX-CSRF", "1")
        .send({
          reviewNote: "Attempting to reject again.",
        });

      assert.equal(response.status, 409);

      assert.equal(
        response.body.message,
        "Application does not exist or is no longer pending",
      );

      const savedApplication = await OrganizerApplication.findById(
        application._id,
      );

      assert.ok(savedApplication);

      assert.equal(savedApplication.status, scenario.status);

      assert.equal(
        savedApplication.reviewedBy.toString(),
        admin._id.toString(),
      );

      assert.equal(
        savedApplication.reviewedAt.getTime(),
        application.reviewedAt.getTime(),
      );

      assert.equal(savedApplication.reviewNote, application.reviewNote);

      const savedUser = await User.findById(user._id);

      assert.ok(savedUser);

      assert.equal(savedUser.role, scenario.userRole);
    }
  } finally {
    const userIds = createdUsers.map((user) => user._id);

    if (userIds.length > 0) {
      await OrganizerApplication.deleteMany({
        user: { $in: userIds },
      });
    }

    if (admin?._id) {
      userIds.push(admin._id);
    }

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should restrict organizer application rejection to admins", async () => {
  const createdUsers = [];

  try {
    const applicant = await User.create({
      name: "Authorization Test Applicant",
      email: `auth-applicant-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    createdUsers.push(applicant);

    const application = await OrganizerApplication.create({
      user: applicant._id,
      reason: "I want to organize technical workshops.",
      status: "pending",
    });

    const rejectionUrl = `${endpoint}/${application._id}/reject`;

    const unauthenticatedResponse = await request(app)
      .patch(rejectionUrl)
      .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
      .set("X-CampusX-CSRF", "1")
      .send({
        reviewNote: "Unauthorized rejection attempt.",
      });

    assert.equal(unauthenticatedResponse.status, 401);

    for (const role of ["student", "organizer"]) {
      const user = await User.create({
        name: `Authorization Test ${role}`,
        email: `auth-${role}-${new mongoose.Types.ObjectId()}@example.com`,
        passwordHash: "test-placeholder-hash",
        role,
        isActive: true,
      });

      createdUsers.push(user);

      const token = jwt.sign(
        { sub: user._id.toString() },
        process.env.JWT_SECRET,
        {
          algorithm: "HS256",
          expiresIn: "10m",
        },
      );

      const response = await request(app)
        .patch(rejectionUrl)
        .set("Cookie", `campusx_session=${token}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .set("X-CampusX-CSRF", "1")
        .send({
          reviewNote: "Unauthorized rejection attempt.",
        });

      assert.equal(response.status, 403);
    }

    const savedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(savedApplication);

    assert.equal(savedApplication.status, "pending");
    assert.equal(savedApplication.reviewedBy, null);
    assert.equal(savedApplication.reviewedAt, null);
    assert.equal(savedApplication.reviewNote, "");

    const savedApplicant = await User.findById(applicant._id);

    assert.ok(savedApplicant);
    assert.equal(savedApplicant.role, "student");
  } finally {
    const userIds = createdUsers.map((user) => user._id);

    if (userIds.length > 0) {
      await OrganizerApplication.deleteMany({
        user: { $in: userIds },
      });

      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should block admin review requests without CSRF header", async () => {
  let admin;
  let student;

  try {
    admin = await User.create({
      name: "CSRF Test Admin",
      email: `csrf-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    student = await User.create({
      name: "CSRF Test Student",
      email: `csrf-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize programming workshops.",
      status: "pending",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const scenarios = [
      {
        action: "approve",
        body: {},
      },
      {
        action: "reject",
        body: {
          reviewNote: "Please provide additional information.",
        },
      },
    ];

    for (const scenario of scenarios) {
      const response = await request(app)
        .patch(`${endpoint}/${application._id}/${scenario.action}`)
        .set("Cookie", `campusx_session=${adminToken}`)
        .set("Origin", process.env.CAMPUSX_FRONTEND_ORIGIN)
        .send(scenario.body);

      assert.equal(
        response.status,
        403,
        `${scenario.action} should be blocked without CSRF header`,
      );
    }

    const savedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(savedApplication);
    assert.equal(savedApplication.status, "pending");
    assert.equal(savedApplication.reviewedBy, null);
    assert.equal(savedApplication.reviewedAt, null);
    assert.equal(savedApplication.reviewNote, "");

    const savedStudent = await User.findById(student._id);

    assert.ok(savedStudent);
    assert.equal(savedStudent.role, "student");
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });
    }

    const userIds = [admin?._id, student?._id].filter(Boolean);

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should block admin review requests from untrusted origins", async () => {
  let admin;
  let student;

  try {
    admin = await User.create({
      name: "Origin Test Admin",
      email: `origin-admin-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "admin",
      isActive: true,
    });

    student = await User.create({
      name: "Origin Test Student",
      email: `origin-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize technical workshops.",
      status: "pending",
    });

    const adminToken = jwt.sign(
      { sub: admin._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const scenarios = [
      {
        action: "approve",
        body: {},
      },
      {
        action: "reject",
        body: {
          reviewNote: "Please provide more details.",
        },
      },
    ];

    for (const scenario of scenarios) {
      const response = await request(app)
        .patch(`${endpoint}/${application._id}/${scenario.action}`)
        .set("Cookie", `campusx_session=${adminToken}`)
        .set("Origin", "https://untrusted.example.com")
        .set("X-CampusX-CSRF", "1")
        .send(scenario.body);

      assert.equal(
        response.status,
        403,
        `${scenario.action} should reject an untrusted origin`,
      );
    }

    const savedApplication = await OrganizerApplication.findById(
      application._id,
    );

    assert.ok(savedApplication);

    assert.equal(savedApplication.status, "pending");
    assert.equal(savedApplication.reviewedBy, null);
    assert.equal(savedApplication.reviewedAt, null);
    assert.equal(savedApplication.reviewNote, "");

    const savedStudent = await User.findById(student._id);

    assert.ok(savedStudent);

    assert.equal(savedStudent.role, "student");
    assert.equal(savedStudent.isActive, true);
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });
    }

    const userIds = [admin?._id, student?._id].filter(Boolean);

    if (userIds.length > 0) {
      await User.deleteMany({
        _id: { $in: userIds },
      });
    }
  }
});

test("should allow a student to retrieve their organizer application", async () => {
  let student;

  try {
    student = await User.create({
      name: "Application Status Student",
      email: `status-student-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const application = await OrganizerApplication.create({
      user: student._id,
      reason: "I want to organize technical workshops.",
      status: "pending",
    });

    const studentToken = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .get(`${endpoint}/me`)
      .set("Cookie", `campusx_session=${studentToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(
      response.body.message,
      "Organizer application fetched successfully",
    );

    assert.ok(response.body.data);

    assert.equal(response.body.data._id, application._id.toString());

    assert.equal(response.body.data.user, student._id.toString());

    assert.equal(response.body.data.status, "pending");

    assert.equal(
      response.body.data.reason,
      "I want to organize technical workshops.",
    );

    const savedStudent = await User.findById(student._id);

    assert.ok(savedStudent);
    assert.equal(savedStudent.role, "student");
  } finally {
    if (student?._id) {
      await OrganizerApplication.deleteMany({
        user: student._id,
      });

      await User.deleteOne({
        _id: student._id,
      });
    }
  }
});

test("should return null when student has no organizer application", async () => {
  let student;

  try {
    student = await User.create({
      name: "Student Without Application",
      email: `no-application-${new mongoose.Types.ObjectId()}@example.com`,
      passwordHash: "test-placeholder-hash",
      role: "student",
      isActive: true,
    });

    const studentToken = jwt.sign(
      { sub: student._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "10m",
      },
    );

    const response = await request(app)
      .get(`${endpoint}/me`)
      .set("Cookie", `campusx_session=${studentToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(
      response.body.message,
      "Organizer application fetched successfully",
    );

    assert.equal(response.body.data, null);

    const applicationCount = await OrganizerApplication.countDocuments({
      user: student._id,
    });

    assert.equal(applicationCount, 0);

    const savedStudent = await User.findById(student._id);

    assert.ok(savedStudent);
    assert.equal(savedStudent.role, "student");
  } finally {
    if (student?._id) {
      await User.deleteOne({
        _id: student._id,
      });
    }
  }
});

test("GET /api/v1/organizer-applications/me rejects unauthenticated requests", async () => {
  const response = await request(app).get(`${endpoint}/me`);

  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});
