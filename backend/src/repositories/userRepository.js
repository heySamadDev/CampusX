import { User } from "../models/User.js";

export const findUserByEmail = (email) => {
  return User.findOne({ email });
};

export const createUser = (userData) => {
  return User.create(userData);
};

export const findUserByEmailWithPassword = (email) => {
  return User.findOne({ email }).select("+passwordHash");
};

export const findUserById = (userId) => {
  return User.findById(userId);
};

export const promoteStudentToOrganizer = async (userId, session) => {
  return User.findOneAndUpdate(
    {
      _id: userId,
      role: "student",
      isActive: true,
    },
    {
      $set: {
        role: "organizer",
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
      session,
    },
  );
};
