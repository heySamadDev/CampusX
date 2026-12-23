import mongoose from "mongoose";

import { connectDB } from "../src/config/db.js";
import { createInitialAdmin } from "../src/services/adminBootstrapService.js";

async function bootstrapAdmin() {
  if (process.env.NODE_ENV === "test") {
    throw new Error("Admin bootstrap cannot run in the test environment");
  }

  try {
    await connectDB();

    await createInitialAdmin({
      name: process.env.ADMIN_NAME,
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });

    console.log("Initial administrator created successfully");
  } finally {
    await mongoose.disconnect();
  }
}

bootstrapAdmin().catch((error) => {
  console.error("Admin bootstrap failed:", error.message);
  process.exitCode = 1;
});
