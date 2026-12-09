import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode'; // jwtDecode(token) (la librería) lee los datos que el server metió en el token: id, email, role y exp (cuándo vence). No valida, solo lee.
import { API } from '../../config';

// Al abrir la página, recuperamos la sesión guardada (si el token no venció)
function leerSesionGuardada() {
  try {
    const token = localStorage.getItem('token'); //localStorage es una memoria del navegador, y la usamos para que al apretar F5 siga la sesión.
    if (!token) {
      return { token: null, user: null };
    }
    const datos = jwtDecode(token);
    if (datos.exp * 1000 < Date.now()) {
      localStorage.removeItem('token');
      localStorage.removeItem('name');
      return { token: null, user: null };
    }
    return {
      token,
      user: { id: datos.id, email: datos.email, role: datos.role, name: localStorage.getItem('name') },
    };
  } catch (error) {
    return { token: null, user: null };
  }
}

export const login = createAsyncThunk('auth/login', async (credenciales, thunkAPI) => {
  try {
    const response = await axios.post(`${API}/login`, credenciales);
    return response.data; // { token, role, name }
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.error || 'No se pudo conectar con el servidor');
  }
});

export const registrar = createAsyncThunk('auth/registrar', async (datos, thunkAPI) => {
  try {
    const response = await axios.post(`${API}/register`, datos);
    return response.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.error || 'No se pudo conectar con el servidor');
  }
});

const sesion = leerSesionGuardada();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: sesion.token,
    user: sesion.user,
    status: 'idle',
    error: null,
    registroStatus: 'idle',
    registroError: null,
  },
  reducers: {
    logout(state) {
      state.token = null;
      state.user = null;
      state.status = 'idle';
      localStorage.removeItem('token');
      localStorage.removeItem('name');
    },
    limpiarErrores(state) {
      state.status = 'idle';
      state.error = null;
      state.registroStatus = 'idle';
      state.registroError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const datos = jwtDecode(action.payload.token);
        state.token = action.payload.token;
        state.user = { id: datos.id, email: datos.email, role: datos.role, name: action.payload.name };
        localStorage.setItem('token', action.payload.token);
        localStorage.setItem('name', action.payload.name);
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(registrar.pending, (state) => {
        state.registroStatus = 'loading';
        state.registroError = null;
      })
      .addCase(registrar.fulfilled, (state) => {
        state.registroStatus = 'succeeded';
      })
      .addCase(registrar.rejected, (state, action) => {
        state.registroStatus = 'failed';
        state.registroError = action.payload;
      });
  },
});

export const { logout, limpiarErrores } = authSlice.actions;
export default authSlice.reducer;