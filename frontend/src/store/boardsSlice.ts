import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { boardsApi, listsApi, tasksApi } from '../services/endpoints';
import type { ActivityLog, Board, CreateBoardData, CreateListData, CreateTaskData, List, MoveTaskData, Task } from '../types';

interface BoardsState {
    boards: Board[];
    currentBoard: Board | null;
    activities: ActivityLog[];
    isLoading: boolean;
    error: string | null;
    pagination: { page: number; total: number; totalPages: number } | null;
}

const initialState: BoardsState = {
    boards: [],
    currentBoard: null,
    activities: [],
    isLoading: false,
    error: null,
    pagination: null,
};

// ==================== Board Thunks ====================
export const fetchBoards = createAsyncThunk('boards/fetchAll', async (params: { page?: number; limit?: number } = {}, { rejectWithValue }) => {
    try {
        const { data } = await boardsApi.getAll(params.page, params.limit);
        return data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to load boards');
    }
});

export const searchBoards = createAsyncThunk('boards/search', async (params: { query: string; page?: number; limit?: number }, { rejectWithValue }) => {
    try {
        const { data } = await boardsApi.search(params.query, params.page, params.limit);
        return data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Search failed');
    }
});

export const fetchBoardById = createAsyncThunk('boards/fetchById', async (id: string, { rejectWithValue }) => {
    try {
        const { data } = await boardsApi.getById(id);
        return data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Board not found');
    }
});

export const createBoard = createAsyncThunk('boards/create', async (boardData: CreateBoardData, { rejectWithValue }) => {
    try {
        const { data } = await boardsApi.create(boardData);
        return data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to create board');
    }
});

export const deleteBoard = createAsyncThunk('boards/delete', async (id: string, { rejectWithValue }) => {
    try {
        await boardsApi.delete(id);
        return id;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to delete board');
    }
});

// ==================== List Thunks ====================
export const createList = createAsyncThunk('boards/createList', async ({ boardId, data }: { boardId: string; data: CreateListData }, { rejectWithValue }) => {
    try {
        const response = await listsApi.create(boardId, data);
        return response.data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to create list');
    }
});

export const updateList = createAsyncThunk('boards/updateList', async ({ listId, title }: { listId: string; title: string }, { rejectWithValue }) => {
    try {
        const { data } = await listsApi.update(listId, title);
        return data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to update list');
    }
});

export const deleteList = createAsyncThunk('boards/deleteList', async (listId: string, { rejectWithValue }) => {
    try {
        await listsApi.delete(listId);
        return listId;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to delete list');
    }
});

// ==================== Task Thunks ====================
export const createTask = createAsyncThunk('boards/createTask', async ({ listId, data }: { listId: string; data: CreateTaskData }, { rejectWithValue }) => {
    try {
        const response = await tasksApi.create(listId, data);
        return { task: response.data.data, listId };
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to create task');
    }
});

export const updateTask = createAsyncThunk('boards/updateTask', async ({ taskId, data }: { taskId: string; data: Partial<CreateTaskData> }, { rejectWithValue }) => {
    try {
        const response = await tasksApi.update(taskId, data);
        return response.data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to update task');
    }
});

export const deleteTask = createAsyncThunk('boards/deleteTask', async ({ taskId, listId }: { taskId: string; listId: string }, { rejectWithValue }) => {
    try {
        await tasksApi.delete(taskId);
        return { taskId, listId };
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to delete task');
    }
});

export const moveTask = createAsyncThunk('boards/moveTask', async ({ taskId, data }: { taskId: string; data: MoveTaskData }, { rejectWithValue }) => {
    try {
        const response = await tasksApi.move(taskId, data);
        return { task: response.data.data, targetListId: data.targetListId, position: data.position };
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to move task');
    }
});

// ==================== Activity Thunks ====================
export const fetchActivities = createAsyncThunk('boards/fetchActivities', async ({ boardId, page }: { boardId: string; page?: number }, { rejectWithValue }) => {
    try {
        const { data } = await boardsApi.getActivities(boardId, page);
        return data.data;
    } catch (error: any) {
        return rejectWithValue(error.response?.data?.error?.message || 'Failed to load activities');
    }
});

// ==================== Slice ====================
const boardsSlice = createSlice({
    name: 'boards',
    initialState,
    reducers: {
        clearCurrentBoard(state) {
            state.currentBoard = null;
            state.activities = [];
        },
        clearError(state) {
            state.error = null;
        },
        // Real-time updates
        addListRealtime(state, action: PayloadAction<List>) {
            if (state.currentBoard?.lists) {
                state.currentBoard.lists.push(action.payload);
            }
        },
        updateListRealtime(state, action: PayloadAction<List>) {
            if (state.currentBoard?.lists) {
                const idx = state.currentBoard.lists.findIndex(l => l.id === action.payload.id);
                if (idx !== -1) state.currentBoard.lists[idx] = { ...state.currentBoard.lists[idx], ...action.payload };
            }
        },
        removeListRealtime(state, action: PayloadAction<string>) {
            if (state.currentBoard?.lists) {
                state.currentBoard.lists = state.currentBoard.lists.filter(l => l.id !== action.payload);
            }
        },
        addTaskRealtime(state, action: PayloadAction<{ task: Task; listId: string }>) {
            if (state.currentBoard?.lists) {
                const list = state.currentBoard.lists.find(l => l.id === action.payload.listId);
                if (list) list.tasks.push(action.payload.task);
            }
        },
        updateTaskRealtime(state, action: PayloadAction<Task>) {
            if (state.currentBoard?.lists) {
                for (const list of state.currentBoard.lists) {
                    const idx = list.tasks.findIndex(t => t.id === action.payload.id);
                    if (idx !== -1) {
                        list.tasks[idx] = action.payload;
                        break;
                    }
                }
            }
        },
        removeTaskRealtime(state, action: PayloadAction<{ taskId: string; listId: string }>) {
            if (state.currentBoard?.lists) {
                const list = state.currentBoard.lists.find(l => l.id === action.payload.listId);
                if (list) list.tasks = list.tasks.filter(t => t.id !== action.payload.taskId);
            }
        },
        moveTaskRealtime(state, action: PayloadAction<{ task: Task; sourceListId: string; targetListId: string }>) {
            if (state.currentBoard?.lists) {
                const sourceList = state.currentBoard.lists.find(l => l.id === action.payload.sourceListId);
                const targetList = state.currentBoard.lists.find(l => l.id === action.payload.targetListId);
                if (sourceList) sourceList.tasks = sourceList.tasks.filter(t => t.id !== action.payload.task.id);
                if (targetList) {
                    targetList.tasks.push(action.payload.task);
                    targetList.tasks.sort((a, b) => a.position - b.position);
                }
            }
        },
    },
    extraReducers: (builder) => {
        // Fetch boards
        builder.addCase(fetchBoards.pending, (state) => { state.isLoading = true; state.error = null; });
        builder.addCase(fetchBoards.fulfilled, (state, action) => {
            state.isLoading = false;
            state.boards = action.payload.boards;
            state.pagination = action.payload.pagination;
        });
        builder.addCase(fetchBoards.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; });

        // Search boards
        builder.addCase(searchBoards.pending, (state) => { state.isLoading = true; state.error = null; });
        builder.addCase(searchBoards.fulfilled, (state, action) => {
            state.isLoading = false;
            state.boards = action.payload.boards;
            state.pagination = action.payload.pagination;
        });
        builder.addCase(searchBoards.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; });

        // Fetch board by ID
        builder.addCase(fetchBoardById.pending, (state) => { state.isLoading = true; state.error = null; });
        builder.addCase(fetchBoardById.fulfilled, (state, action: PayloadAction<Board>) => {
            state.isLoading = false;
            state.currentBoard = action.payload;
        });
        builder.addCase(fetchBoardById.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; });

        // Create board
        builder.addCase(createBoard.fulfilled, (state, action: PayloadAction<Board>) => {
            state.boards.unshift(action.payload);
        });

        // Delete board
        builder.addCase(deleteBoard.fulfilled, (state, action: PayloadAction<string>) => {
            state.boards = state.boards.filter(b => b.id !== action.payload);
        });

        // Create list
        builder.addCase(createList.fulfilled, (state, action: PayloadAction<List>) => {
            if (state.currentBoard?.lists) {
                state.currentBoard.lists.push(action.payload);
            }
        });

        // Update list
        builder.addCase(updateList.fulfilled, (state, action: PayloadAction<List>) => {
            if (state.currentBoard?.lists) {
                const idx = state.currentBoard.lists.findIndex(l => l.id === action.payload.id);
                if (idx !== -1) state.currentBoard.lists[idx] = { ...state.currentBoard.lists[idx], ...action.payload };
            }
        });

        // Delete list
        builder.addCase(deleteList.fulfilled, (state, action: PayloadAction<string>) => {
            if (state.currentBoard?.lists) {
                state.currentBoard.lists = state.currentBoard.lists.filter(l => l.id !== action.payload);
            }
        });

        // Create task
        builder.addCase(createTask.fulfilled, (state, action) => {
            if (state.currentBoard?.lists) {
                const list = state.currentBoard.lists.find(l => l.id === action.payload.listId);
                if (list) list.tasks.push(action.payload.task);
            }
        });

        // Update task
        builder.addCase(updateTask.fulfilled, (state, action: PayloadAction<Task>) => {
            if (state.currentBoard?.lists) {
                for (const list of state.currentBoard.lists) {
                    const idx = list.tasks.findIndex(t => t.id === action.payload.id);
                    if (idx !== -1) { list.tasks[idx] = action.payload; break; }
                }
            }
        });

        // Delete task
        builder.addCase(deleteTask.fulfilled, (state, action) => {
            if (state.currentBoard?.lists) {
                const list = state.currentBoard.lists.find(l => l.id === action.payload.listId);
                if (list) list.tasks = list.tasks.filter(t => t.id !== action.payload.taskId);
            }
        });

        // Move task
        builder.addCase(moveTask.fulfilled, () => { });

        // Activities
        builder.addCase(fetchActivities.fulfilled, (state, action) => {
            state.activities = action.payload.activities;
        });
    },
});

export const {
    clearCurrentBoard, clearError,
    addListRealtime, updateListRealtime, removeListRealtime,
    addTaskRealtime, updateTaskRealtime, removeTaskRealtime, moveTaskRealtime,
} = boardsSlice.actions;
export default boardsSlice.reducer;
