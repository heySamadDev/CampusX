import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address",
      ],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["student", "organizer", "admin"],
      default: "student",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isBootstrapAdmin: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  { timestamps: true },
);

userSchema.index(
  { isBootstrapAdmin: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isBootstrapAdmin: true,
    },
  },
);

export const User = mongoose.model("User", userSchema);
