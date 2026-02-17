import type {
    ActivityLog, ApiResponse,
    AuthResponse,
    Board,
    BoardMember,
    CreateBoardData,
    CreateListData,
    CreateTaskData,
    List,
    LoginCredentials,
    MoveTaskData,
    RegisterCredentials,
    Task,
    TaskAssignment,
    TaskPriority,
    User,
} from '../types';
import api from './api';

// ==================== Auth ====================
export const authApi = {
    register: (data: RegisterCredentials) =>
        api.post<ApiResponse<AuthResponse>>('/auth/register', data),

    login: (data: LoginCredentials) =>
        api.post<ApiResponse<AuthResponse>>('/auth/login', data),

    logout: () =>
        api.post<ApiResponse<{ message: string }>>('/auth/logout'),

    getMe: () =>
        api.get<ApiResponse<User>>('/auth/me'),

    updateProfile: (data: { username?: string; avatarUrl?: string | null }) =>
        api.put<ApiResponse<User>>('/auth/profile', data),

    refreshToken: (refreshToken: string) =>
        api.post<ApiResponse<{ accessToken: string }>>('/auth/refresh-token', { refreshToken }),
};

// ==================== Boards ====================
export const boardsApi = {
    getAll: (page = 1, limit = 10) =>
        api.get<ApiResponse<{ boards: Board[]; pagination: any }>>('/boards', { params: { page, limit } }),

    getById: (id: string) =>
        api.get<ApiResponse<Board>>(`/boards/${id}`),

    create: (data: CreateBoardData) =>
        api.post<ApiResponse<Board>>('/boards', data),

    update: (id: string, data: Partial<CreateBoardData>) =>
        api.put<ApiResponse<Board>>(`/boards/${id}`, data),

    delete: (id: string) =>
        api.delete<ApiResponse<{ message: string }>>(`/boards/${id}`),

    search: (q: string, page = 1, limit = 10) =>
        api.get<ApiResponse<{ boards: Board[]; pagination: any }>>('/boards/search', { params: { q, page, limit } }),

    addMember: (boardId: string, email: string, role = 'MEMBER') =>
        api.post<ApiResponse<BoardMember>>(`/boards/${boardId}/members`, { email, role }),

    removeMember: (boardId: string, userId: string) =>
        api.delete<ApiResponse<{ message: string }>>(`/boards/${boardId}/members/${userId}`),

    updateMemberRole: (boardId: string, userId: string, role: string) =>
        api.put<ApiResponse<BoardMember>>(`/boards/${boardId}/members/${userId}/role`, { role }),

    getActivities: (boardId: string, page = 1, limit = 20) =>
        api.get<ApiResponse<{ activities: ActivityLog[]; pagination: any }>>(`/boards/${boardId}/activities`, { params: { page, limit } }),
};

// ==================== Lists ====================
export const listsApi = {
    getByBoard: (boardId: string) =>
        api.get<ApiResponse<List[]>>(`/boards/${boardId}/lists`),

    create: (boardId: string, data: CreateListData) =>
        api.post<ApiResponse<List>>(`/boards/${boardId}/lists`, data),

    update: (listId: string, title: string) =>
        api.put<ApiResponse<List>>(`/lists/${listId}`, { title }),

    delete: (listId: string) =>
        api.delete<ApiResponse<{ message: string }>>(`/lists/${listId}`),

    reorder: (listId: string, position: number) =>
        api.put<ApiResponse<List>>(`/lists/${listId}/position`, { position }),
};

// ==================== Tasks ====================
export const tasksApi = {
    getByList: (listId: string) =>
        api.get<ApiResponse<Task[]>>(`/lists/${listId}/tasks`),

    getById: (taskId: string) =>
        api.get<ApiResponse<Task>>(`/tasks/${taskId}`),

    create: (listId: string, data: CreateTaskData) =>
        api.post<ApiResponse<Task>>(`/lists/${listId}/tasks`, data),

    update: (taskId: string, data: Partial<CreateTaskData>) =>
        api.put<ApiResponse<Task>>(`/tasks/${taskId}`, data),

    delete: (taskId: string) =>
        api.delete<ApiResponse<{ message: string }>>(`/tasks/${taskId}`),

    move: (taskId: string, data: MoveTaskData) =>
        api.put<ApiResponse<Task>>(`/tasks/${taskId}/move`, data),

    assign: (taskId: string, userId: string) =>
        api.post<ApiResponse<TaskAssignment>>(`/tasks/${taskId}/assign`, { userId }),

    unassign: (taskId: string, userId: string) =>
        api.delete<ApiResponse<{ message: string }>>(`/tasks/${taskId}/assign/${userId}`),

    filter: (boardId: string, filters: {
        assigneeId?: string; priority?: TaskPriority;
        dueBefore?: string; dueAfter?: string; search?: string;
        page?: number; limit?: number;
    }) =>
        api.get<ApiResponse<{ tasks: Task[]; pagination: any }>>(`/boards/${boardId}/tasks`, { params: filters }),
};
