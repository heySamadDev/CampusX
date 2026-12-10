import { loginUser, registerUser } from "../services/authService.js";
import ApiResponse from "../utils/ApiResponse.js";
import { setAuthCookie, clearAuthCookie } from "../utils/authCookies.js";

export const register = async (req, res) => {
  const result = await registerUser(req.body);

  return res
    .status(201)
    .json(new ApiResponse(result, "User created successfully"));
};

export const login = async (req, res) => {
  const result = await loginUser(req.body);

  setAuthCookie(res, result.accessToken);

  return res
    .status(200)
    .json(new ApiResponse({ safeUser: result.safeUser }, "Login successful"));
};

export const logout = (req, res) => {
  clearAuthCookie(res);

  return res.status(200).json(new ApiResponse(null, "Logout successful"));
};

export const getCurrentUser = (req, res) => {
  const data = req.user;

  return res
    .status(200)
    .json(new ApiResponse(data, "Authenticated user fetched successfully"));
};
