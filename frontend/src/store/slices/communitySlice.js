// muestra todas las publicaciones y permite filtrarlas por categoría.

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { API } from '../../config';

export const listarCategorias = createAsyncThunk('community/listarCategorias', async () => {
  const response = await axios.get(`${API}/categories`);
  return response.data;
});

// Si le pasamos un id de categoría, pide solo las de esa categoría
export const listarPosts = createAsyncThunk('community/listarPosts', async (categoryId) => {
  const url = categoryId ? `${API}/posts?category=${categoryId}` : `${API}/posts`;
  const response = await axios.get(url);
  return response.data;
});

const communitySlice = createSlice({
  name: 'community',
  initialState: {
    posts: [],
    categorias: [],
    status: 'idle',
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(listarCategorias.fulfilled, (state, action) => {
        state.categorias = action.payload;
      })
      .addCase(listarPosts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(listarPosts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.posts = action.payload;
      })
      .addCase(listarPosts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      });
  },
});

export default communitySlice.reducer;