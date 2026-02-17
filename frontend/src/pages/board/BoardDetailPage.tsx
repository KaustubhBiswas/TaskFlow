import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
    closestCorners,
    DndContext,
    DragOverlay,
    PointerSensor,
    useDroppable,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ActivityPanel from '../../components/board/ActivityPanel';
import InviteMemberModal from '../../components/board/InviteMemberModal';
import TaskCard from '../../components/board/TaskCard';
import TaskDetailModal from '../../components/board/TaskDetailModal';
import Header from '../../components/layout/Header';
import Sidebar from '../../components/layout/Sidebar';
import {
    clearCurrentBoard,
    createList,
    createTask,
    deleteList,
    deleteTask,
    fetchBoardById,
    moveTask,
    updateList,
} from '../../store/boardsSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openTaskDetail } from '../../store/uiSlice';
import type { Task } from '../../types';
import './BoardDetail.css';

// Wrapper that registers a list as a droppable zone (needed for empty lists)
function DroppableListZone({ listId, children }: { listId: string; children: React.ReactNode }) {
    const { setNodeRef, isOver } = useDroppable({
        id: `list-drop-${listId}`,
        data: { type: 'list', listId },
    });
    return (
        <div ref={setNodeRef} className={`list-tasks ${isOver ? 'list-tasks-over' : ''}`}>
            {children}
        </div>
    );
}

export default function BoardDetailPage() {
    const { id } = useParams<{ id: string }>();
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { currentBoard, isLoading, error } = useAppSelector((s) => s.boards);
    const { taskDetailModalOpen, selectedTaskId, activityPanelOpen } = useAppSelector((s) => s.ui);

    const [newListTitle, setNewListTitle] = useState('');
    const [showAddList, setShowAddList] = useState(false);
    const [editingListId, setEditingListId] = useState<string | null>(null);
    const [editListTitle, setEditListTitle] = useState('');
    const [addingTaskToList, setAddingTaskToList] = useState<string | null>(null);
    const [newTaskTitle, setNewTaskTitle] = useState('');

    // Invite modal state
    const [showInviteModal, setShowInviteModal] = useState(false);

    // Drag state
    const [activeTask, setActiveTask] = useState<Task | null>(null);

    // dnd-kit sensor — require 5px movement before drag starts (avoids accidental drags on click)
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
    );

    useEffect(() => {
        if (id) dispatch(fetchBoardById(id));
        return () => { dispatch(clearCurrentBoard()); };
    }, [id, dispatch]);

    // ==================== List CRUD ====================
    const handleCreateList = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newListTitle.trim() || !id) return;
        await dispatch(createList({ boardId: id, data: { title: newListTitle } }));
        setNewListTitle('');
        setShowAddList(false);
    };

    const handleUpdateList = async (listId: string) => {
        if (!editListTitle.trim()) return;
        await dispatch(updateList({ listId, title: editListTitle }));
        setEditingListId(null);
    };

    const handleDeleteList = async (listId: string) => {
        if (window.confirm('Delete this list and all its tasks?')) {
            dispatch(deleteList(listId));
        }
    };

    // ==================== Task CRUD ====================
    const handleCreateTask = async (e: React.FormEvent, listId: string) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;
        await dispatch(createTask({ listId, data: { title: newTaskTitle } }));
        setNewTaskTitle('');
        setAddingTaskToList(null);
    };

    const handleDeleteTask = (taskId: string, listId: string) => {
        dispatch(deleteTask({ taskId, listId }));
    };

    // ==================== Drag Handlers ====================
    const handleDragStart = useCallback((event: DragStartEvent) => {
        const { active } = event;
        const taskData = active.data.current;
        if (taskData?.type === 'task') {
            setActiveTask(taskData.task as Task);
        }
    }, []);

    const handleDragEnd = useCallback((event: DragEndEvent) => {
        const { active, over } = event;
        setActiveTask(null);

        if (!over || !currentBoard?.lists) return;

        const activeTaskData = active.data.current;
        if (activeTaskData?.type !== 'task') return;

        const draggedTask = activeTaskData.task as Task;

        // Find the source list (the list containing the dragged task)
        const sourceList = currentBoard.lists.find(
            (l) => l.tasks.some((t) => t.id === draggedTask.id)
        );
        if (!sourceList) return;

        // Figure out the target list and position
        let targetListId: string;
        let targetPosition: number;

        const overData = over.data.current;

        if (overData?.type === 'task') {
            // Dropped on another task — find which list that task belongs to
            const overTask = overData.task as Task;
            const targetList = currentBoard.lists.find(
                (l) => l.tasks.some((t) => t.id === overTask.id)
            );
            if (!targetList) return;

            targetListId = targetList.id;
            const sortedTasks = [...targetList.tasks].sort((a, b) => a.position - b.position);
            const overIndex = sortedTasks.findIndex((t) => t.id === overTask.id);
            targetPosition = overIndex >= 0 ? overIndex : sortedTasks.length;
        } else if (overData?.type === 'list') {
            // Dropped on an empty list droppable area
            targetListId = overData.listId as string;
            targetPosition = 0;
        } else {
            return;
        }

        // Don't move if dropped in the same position
        if (sourceList.id === targetListId) {
            const sortedTasks = [...sourceList.tasks].sort((a, b) => a.position - b.position);
            const currentIndex = sortedTasks.findIndex((t) => t.id === draggedTask.id);
            if (currentIndex === targetPosition) return;
        }

        // Dispatch the move
        dispatch(moveTask({
            taskId: draggedTask.id,
            data: {
                targetListId,
                position: targetPosition,
            },
        })).then(() => {
            // Re-fetch the board to get the updated state
            if (id) dispatch(fetchBoardById(id));
        });
    }, [currentBoard, dispatch, id]);

    // ==================== Early Returns ====================
    if (isLoading && !currentBoard) {
        return (
            <div className="app-layout">
                <Sidebar />
                <div className="main-content">
                    <Header title="Loading..." />
                    <div className="page-content" style={{ display: 'flex', justifyContent: 'center', paddingTop: 100 }}>
                        <div className="spinner spinner-lg" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !currentBoard) {
        return (
            <div className="app-layout">
                <Sidebar />
                <div className="main-content">
                    <Header title="Board Not Found" />
                    <div className="page-content">
                        <div className="empty-state">
                            <div className="empty-state-icon">😕</div>
                            <h2>{error || 'Board not found'}</h2>
                            <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const lists = [...(currentBoard.lists || [])].sort((a, b) => a.position - b.position);

    return (
        <div className="app-layout">
            <Sidebar />
            <div className="main-content">
                <Header
                    title={currentBoard.title}
                    subtitle={`${lists.length} lists · ${currentBoard.members?.length || 1} members`}
                    actions={
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                            <div className="avatar-stack">
                                {currentBoard.members?.slice(0, 4).map((m) => (
                                    <div key={m.id} className="avatar avatar-sm" title={m.user.username}>
                                        {m.user.username[0].toUpperCase()}
                                    </div>
                                ))}
                                {(currentBoard.members?.length || 0) > 4 && (
                                    <div className="avatar avatar-sm" style={{ background: 'var(--bg-hover)', color: 'var(--text-secondary)' }}>
                                        +{currentBoard.members!.length - 4}
                                    </div>
                                )}
                            </div>
                            <button className="btn btn-primary btn-sm" onClick={() => setShowInviteModal(true)}>
                                <UserPlus size={14} /> Invite
                            </button>
                        </div>
                    }
                />

                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCorners}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                >
                    <div className="board-canvas">
                        {lists.map((list) => {
                            const sortedTasks = [...(list.tasks || [])].sort((a, b) => a.position - b.position);
                            const taskIds = sortedTasks.map((t) => t.id);

                            return (
                                <div key={list.id} className="list-column animate-slideUp">
                                    <div className="list-header">
                                        {editingListId === list.id ? (
                                            <div className="list-edit-form">
                                                <input className="input" value={editListTitle}
                                                    onChange={(e) => setEditListTitle(e.target.value)}
                                                    onBlur={() => handleUpdateList(list.id)}
                                                    onKeyDown={(e) => { if (e.key === 'Enter') handleUpdateList(list.id); if (e.key === 'Escape') setEditingListId(null); }}
                                                    autoFocus />
                                            </div>
                                        ) : (
                                            <>
                                                <h3 className="list-title" onClick={() => { setEditingListId(list.id); setEditListTitle(list.title); }}>
                                                    {list.title}
                                                    <span className="list-count">{list.tasks?.length || 0}</span>
                                                </h3>
                                                <div className="list-header-actions">
                                                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setAddingTaskToList(list.id)} title="Add task">
                                                        <Plus size={14} />
                                                    </button>
                                                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDeleteList(list.id)} title="Delete list">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
                                        <DroppableListZone listId={list.id}>
                                            {addingTaskToList === list.id && (
                                                <form className="add-task-form" onSubmit={(e) => handleCreateTask(e, list.id)}>
                                                    <input className="input" placeholder="Task title..." value={newTaskTitle}
                                                        onChange={(e) => setNewTaskTitle(e.target.value)} autoFocus
                                                        onBlur={() => { if (!newTaskTitle.trim()) setAddingTaskToList(null); }}
                                                        onKeyDown={(e) => { if (e.key === 'Escape') { setAddingTaskToList(null); setNewTaskTitle(''); } }} />
                                                    <div className="add-task-actions">
                                                        <button type="submit" className="btn btn-primary btn-sm">Add</button>
                                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAddingTaskToList(null); setNewTaskTitle(''); }}>Cancel</button>
                                                    </div>
                                                </form>
                                            )}
                                            {sortedTasks.map((task) => (
                                                <TaskCard
                                                    key={task.id}
                                                    task={task}
                                                    onDelete={() => handleDeleteTask(task.id, list.id)}
                                                    onClick={() => dispatch(openTaskDetail(task.id))}
                                                />
                                            ))}
                                            {sortedTasks.length === 0 && !addingTaskToList && (
                                                <div className="list-empty-drop">
                                                    Drop tasks here
                                                </div>
                                            )}
                                        </DroppableListZone>
                                    </SortableContext>

                                    {addingTaskToList !== list.id && (
                                        <button className="add-task-btn" onClick={() => { setAddingTaskToList(list.id); setNewTaskTitle(''); }}>
                                            <Plus size={14} /> Add a card
                                        </button>
                                    )}
                                </div>
                            );
                        })}

                        {/* Add List Column */}
                        <div className="add-list-column">
                            {showAddList ? (
                                <form className="add-list-form" onSubmit={handleCreateList}>
                                    <input className="input" placeholder="List title..." value={newListTitle}
                                        onChange={(e) => setNewListTitle(e.target.value)} autoFocus
                                        onKeyDown={(e) => { if (e.key === 'Escape') { setShowAddList(false); setNewListTitle(''); } }} />
                                    <div className="add-list-actions">
                                        <button type="submit" className="btn btn-primary btn-sm">Add List</button>
                                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowAddList(false)}>
                                            <X size={16} />
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <button className="add-list-btn" onClick={() => setShowAddList(true)}>
                                    <Plus size={16} /> Add another list
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Drag Overlay — floating card that follows the cursor */}
                    <DragOverlay dropAnimation={null}>
                        {activeTask ? (
                            <TaskCard
                                task={activeTask}
                                onClick={() => { }}
                                onDelete={() => { }}
                                isDragOverlay
                            />
                        ) : null}
                    </DragOverlay>
                </DndContext>
            </div>

            {taskDetailModalOpen && selectedTaskId && (
                <TaskDetailModal taskId={selectedTaskId} boardId={id!} />
            )}

            {showInviteModal && (
                <InviteMemberModal boardId={id!} onClose={() => setShowInviteModal(false)} />
            )}

            {activityPanelOpen && (
                <ActivityPanel boardId={id!} />
            )}
        </div>
    );
}
