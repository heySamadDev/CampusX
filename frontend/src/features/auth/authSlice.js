import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  status: "checking",
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    restoreSession(state, action) {
      state.user = action.payload;
      state.status = "authenticated";
    },

    sessionCheckFailed(state) {
      state.user = null;
      state.status = "unauthenticated";
    },

    clearUser(state) {
      state.user = null;
      state.status = "unauthenticated";
    },
  },
});

export const { restoreSession, sessionCheckFailed, clearUser } =
  authSlice.actions;

export default authSlice.reducer;
