import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authApi } from '../services/endpoints';
import type { LoginCredentials, RegisterCredentials, User } from '../types';

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
}

const initialState: AuthState = {
    user: null,
    isAuthenticated: !!localStorage.getItem('accessToken'),
    isLoading: false,
    error: null,
};

export const login = createAsyncThunk(
    'auth/login',
    async (credentials: LoginCredentials, { rejectWithValue }) => {
        try {
            const { data } = await authApi.login(credentials);
            localStorage.setItem('accessToken', data.data.accessToken);
            localStorage.setItem('refreshToken', data.data.refreshToken);
            return data.data.user;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.error?.message || 'Login failed');
        }
    }
);

export const register = createAsyncThunk(
    'auth/register',
    async (credentials: RegisterCredentials, { rejectWithValue }) => {
        try {
            const { data } = await authApi.register(credentials);
            localStorage.setItem('accessToken', data.data.accessToken);
            localStorage.setItem('refreshToken', data.data.refreshToken);
            return data.data.user;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.error?.message || 'Registration failed');
        }
    }
);

export const fetchCurrentUser = createAsyncThunk(
    'auth/fetchCurrentUser',
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await authApi.getMe();
            return data.data;
        } catch (error: any) {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            return rejectWithValue('Session expired');
        }
    }
);

export const updateProfile = createAsyncThunk(
    'auth/updateProfile',
    async (profileData: { username?: string; avatarUrl?: string | null }, { rejectWithValue }) => {
        try {
            const { data } = await authApi.updateProfile(profileData);
            return data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.error?.message || 'Update failed');
        }
    }
);

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        logout(state) {
            state.user = null;
            state.isAuthenticated = false;
            state.error = null;
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
        },
        clearError(state) {
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        // Login
        builder.addCase(login.pending, (state) => { state.isLoading = true; state.error = null; });
        builder.addCase(login.fulfilled, (state, action: PayloadAction<User>) => {
            state.isLoading = false; state.user = action.payload; state.isAuthenticated = true;
        });
        builder.addCase(login.rejected, (state, action) => {
            state.isLoading = false; state.error = action.payload as string;
        });
        // Register
        builder.addCase(register.pending, (state) => { state.isLoading = true; state.error = null; });
        builder.addCase(register.fulfilled, (state, action: PayloadAction<User>) => {
            state.isLoading = false; state.user = action.payload; state.isAuthenticated = true;
        });
        builder.addCase(register.rejected, (state, action) => {
            state.isLoading = false; state.error = action.payload as string;
        });
        // Fetch current user
        builder.addCase(fetchCurrentUser.pending, (state) => { state.isLoading = true; });
        builder.addCase(fetchCurrentUser.fulfilled, (state, action: PayloadAction<User>) => {
            state.isLoading = false; state.user = action.payload; state.isAuthenticated = true;
        });
        builder.addCase(fetchCurrentUser.rejected, (state) => {
            state.isLoading = false; state.isAuthenticated = false; state.user = null;
        });
        // Update profile
        builder.addCase(updateProfile.fulfilled, (state, action: PayloadAction<User>) => {
            state.user = action.payload;
        });
    },
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
