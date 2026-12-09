import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import communityReducer from './slices/communitySlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    community: communityReducer,
  },
});

export default store;