import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  accessToken: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
    },

    setCredentials(state, action) {
      state.user = action.payload.safeUser;
      state.accessToken = action.payload.accessToken;
    },

    clearUser(state) {
      state.user = null;
      state.accessToken = null;
    },
  },
});

export const { setUser, setCredentials, clearUser } = authSlice.actions;

export default authSlice.reducer;
