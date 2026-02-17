// ==================== User Types ====================
export interface User {
    id: string;
    email: string;
    username: string;
    avatarUrl: string | null;
    createdAt: string;
    updatedAt?: string;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterCredentials {
    email: string;
    password: string;
    username: string;
}

// ==================== Board Types ====================
export interface Board {
    id: string;
    title: string;
    description: string | null;
    ownerId: string;
    owner: Pick<User, 'id' | 'username' | 'avatarUrl'>;
    members: BoardMember[];
    lists?: List[];
    _count?: { lists: number };
    createdAt: string;
    updatedAt: string;
}

export interface BoardMember {
    id: string;
    boardId: string;
    userId: string;
    role: 'OWNER' | 'ADMIN' | 'MEMBER';
    joinedAt: string;
    user: Pick<User, 'id' | 'username' | 'avatarUrl'> & { email?: string };
}

export interface CreateBoardData {
    title: string;
    description?: string;
}

// ==================== List Types ====================
export interface List {
    id: string;
    boardId: string;
    title: string;
    position: number;
    tasks: Task[];
    _count?: { tasks: number };
    createdAt: string;
    updatedAt: string;
}

export interface CreateListData {
    title: string;
    position?: number;
}

// ==================== Task Types ====================
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Task {
    id: string;
    listId: string;
    title: string;
    description: string | null;
    position: number;
    dueDate: string | null;
    priority: TaskPriority;
    createdBy: string;
    creator: Pick<User, 'id' | 'username' | 'avatarUrl'>;
    assignments: TaskAssignment[];
    list?: Pick<List, 'id' | 'title' | 'boardId'>;
    createdAt: string;
    updatedAt: string;
}

export interface TaskAssignment {
    id: string;
    taskId: string;
    userId: string;
    assignedAt: string;
    user: Pick<User, 'id' | 'username' | 'avatarUrl'>;
}

export interface CreateTaskData {
    title: string;
    description?: string;
    dueDate?: string;
    priority?: TaskPriority;
    position?: number;
}

export interface MoveTaskData {
    targetListId: string;
    position: number;
}

// ==================== Activity Types ====================
export type EntityType = 'BOARD' | 'LIST' | 'TASK';
export type ActionType = 'CREATED' | 'UPDATED' | 'DELETED' | 'MOVED' | 'ASSIGNED' | 'UNASSIGNED';

export interface ActivityLog {
    id: string;
    boardId: string;
    userId: string;
    entityType: EntityType;
    entityId: string;
    action: ActionType;
    metadata: Record<string, any>;
    createdAt: string;
    user: Pick<User, 'id' | 'username' | 'avatarUrl'>;
}

// ==================== API Response Types ====================
export interface ApiResponse<T> {
    success: boolean;
    data: T;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface ApiError {
    success: false;
    error: {
        message: string;
        statusCode: number;
    };
}
