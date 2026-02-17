import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

interface UiState {
    sidebarOpen: boolean;
    activityPanelOpen: boolean;
    createBoardModalOpen: boolean;
    taskDetailModalOpen: boolean;
    selectedTaskId: string | null;
    theme: 'light' | 'dark';
}

const initialState: UiState = {
    sidebarOpen: true,
    activityPanelOpen: false,
    createBoardModalOpen: false,
    taskDetailModalOpen: false,
    selectedTaskId: null,
    theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'dark',
};

const uiSlice = createSlice({
    name: 'ui',
    initialState,
    reducers: {
        toggleSidebar(state) { state.sidebarOpen = !state.sidebarOpen; },
        toggleActivityPanel(state) { state.activityPanelOpen = !state.activityPanelOpen; },
        openCreateBoardModal(state) { state.createBoardModalOpen = true; },
        closeCreateBoardModal(state) { state.createBoardModalOpen = false; },
        openTaskDetail(state, action: PayloadAction<string>) {
            state.taskDetailModalOpen = true;
            state.selectedTaskId = action.payload;
        },
        closeTaskDetail(state) {
            state.taskDetailModalOpen = false;
            state.selectedTaskId = null;
        },
        setTheme(state, action: PayloadAction<'light' | 'dark'>) {
            state.theme = action.payload;
            localStorage.setItem('theme', action.payload);
        },
        toggleTheme(state) {
            state.theme = state.theme === 'dark' ? 'light' : 'dark';
            localStorage.setItem('theme', state.theme);
        },
    },
});

export const {
    toggleSidebar, toggleActivityPanel,
    openCreateBoardModal, closeCreateBoardModal,
    openTaskDetail, closeTaskDetail,
    setTheme, toggleTheme,
} = uiSlice.actions;
export default uiSlice.reducer;
