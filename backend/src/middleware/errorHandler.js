import AppError from "../utils/AppError.js";

const errorHandler = (error, req, res, next) => {
  if (!(error instanceof AppError)) {
    console.error(error);
  }

  let statusCode;
  let message;
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error.type === "entity.parse.failed" && error.status === 400) {
    statusCode = 400;
    message = "Malformed JSON request body";
  } else {
    statusCode = 500;
    message = "Internal Server Error";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorHandler;
