import jwt from "jsonwebtoken";

export const generateAccessToken = (userId) => {
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: "15m",
    algorithm: "HS256",
  });

  return token;
};
