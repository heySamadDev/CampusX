import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const isTest = process.env.NODE_ENV === "test";

    if (isTest && !process.env.TEST_MONGO_URI) {
      throw new Error("TEST_MONGO_URI is required for testing");
    }

    const mongoUri = isTest
      ? process.env.TEST_MONGO_URI
      : process.env.MONGO_URI;

    await mongoose.connect(mongoUri, {
      dbName: isTest ? "CampusX_Test" : "CampusX",
    });
    console.log("Database connected successfully");
  } catch (error) {
    console.error("Database connection error:", error);
    throw error;
  }
};
