import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`CampusX API is running on port ${PORT}`);
    });
  } catch (error) {
    console.error(`Server Startup Failed: ${error.message}`);
    process.exit(1);
  }
}

startServer();
