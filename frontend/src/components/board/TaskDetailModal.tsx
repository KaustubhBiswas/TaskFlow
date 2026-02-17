import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { AlignLeft, Calendar, Check, Flag, Lock, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { boardsApi, tasksApi } from '../../services/endpoints';
import { fetchBoardById, updateTask } from '../../store/boardsSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { closeTaskDetail } from '../../store/uiSlice';
import type { BoardMember, Task, TaskAssignment, TaskPriority } from '../../types';
import './TaskDetailModal.css';

dayjs.extend(relativeTime);

interface Props {
    taskId: string;
    boardId: string;
}

export default function TaskDetailModal({ taskId, boardId }: Props) {
    const dispatch = useAppDispatch();
    const currentUser = useAppSelector((s) => s.auth.user);
    const [task, setTask] = useState<Task | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
    const [dueDate, setDueDate] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Assignment state
    const [boardMembers, setBoardMembers] = useState<BoardMember[]>([]);
    const [showMemberPicker, setShowMemberPicker] = useState(false);
    const [assigning, setAssigning] = useState<string | null>(null);

    // Role-based permissions
    const [userRole, setUserRole] = useState<'OWNER' | 'ADMIN' | 'MEMBER'>('MEMBER');
    const canEdit = userRole === 'OWNER' || userRole === 'ADMIN';

    useEffect(() => {
        loadTask();
        loadBoardMembers();
    }, [taskId, boardId]);

    const loadTask = async () => {
        try {
            const { data } = await tasksApi.getById(taskId);
            const t = data.data;
            setTask(t);
            setTitle(t.title);
            setDescription(t.description || '');
            setPriority(t.priority);
            setDueDate(t.dueDate ? dayjs(t.dueDate).format('YYYY-MM-DD') : '');
        } catch {
            // task may have been deleted
        } finally {
            setIsLoading(false);
        }
    };

    const loadBoardMembers = async () => {
        try {
            const { data } = await boardsApi.getById(boardId);
            setBoardMembers(data.data.members || []);
            // Determine current user's role on this board
            if (currentUser) {
                const me = data.data.members?.find((m: BoardMember) => m.userId === currentUser.id);
                if (me) setUserRole(me.role);
            }
        } catch {
            // board fetch failed
        }
    };

    const isUserAssigned = (userId: string) => {
        return task?.assignments?.some((a) => a.userId === userId) ?? false;
    };

    const handleToggleAssign = async (userId: string) => {
        if (assigning || !canEdit) return;
        setAssigning(userId);

        try {
            if (isUserAssigned(userId)) {
                await tasksApi.unassign(taskId, userId);
                setTask((prev) => {
                    if (!prev) return prev;
                    return { ...prev, assignments: prev.assignments.filter((a) => a.userId !== userId) };
                });
            } else {
                const { data } = await tasksApi.assign(taskId, userId);
                const newAssignment = data.data;
                const member = boardMembers.find((m) => m.userId === userId);
                setTask((prev) => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        assignments: [
                            ...prev.assignments,
                            { ...newAssignment, user: member?.user || { id: userId, username: '?', avatarUrl: null } } as TaskAssignment,
                        ],
                    };
                });
            }
            dispatch(fetchBoardById(boardId));
        } catch (err) {
            console.error('Assignment failed:', err);
        } finally {
            setAssigning(null);
        }
    };

    const handleSave = async () => {
        if (!title.trim() || !canEdit) return;
        setIsSaving(true);
        try {
            await dispatch(updateTask({
                taskId,
                data: {
                    title: title.trim(),
                    description: description.trim() || undefined,
                    priority,
                    dueDate: dueDate || undefined,
                },
            }));
            dispatch(closeTaskDetail());
        } finally {
            setIsSaving(false);
        }
    };

    const handleClose = () => dispatch(closeTaskDetail());

    return (
        <div className="modal-overlay" onClick={handleClose}>
            <div className="modal task-detail-modal animate-scaleIn" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Task Details</h2>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                        {!canEdit && (
                            <span className="readonly-badge"><Lock size={12} /> View Only</span>
                        )}
                        <button className="btn btn-ghost btn-icon" onClick={handleClose}><X size={18} /></button>
                    </div>
                </div>

                {isLoading ? (
                    <div style={{ padding: 40, textAlign: 'center' }}>
                        <div className="spinner spinner-lg" style={{ margin: '0 auto' }} />
                    </div>
                ) : task ? (
                    <div className="task-detail-body">
                        <div className="input-group">
                            <label className="label"><AlignLeft size={14} /> Title</label>
                            <input
                                className="input"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                disabled={!canEdit}
                            />
                        </div>

                        <div className="input-group">
                            <label className="label"><AlignLeft size={14} /> Description</label>
                            <textarea
                                className="input textarea"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder={canEdit ? 'Add a description...' : 'No description'}
                                rows={3}
                                disabled={!canEdit}
                            />
                        </div>

                        <div className="task-detail-row">
                            <div className="input-group" style={{ flex: 1 }}>
                                <label className="label"><Flag size={14} /> Priority</label>
                                <select
                                    className="input"
                                    value={priority}
                                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                                    disabled={!canEdit}
                                >
                                    <option value="LOW">Low</option>
                                    <option value="MEDIUM">Medium</option>
                                    <option value="HIGH">High</option>
                                </select>
                            </div>
                            <div className="input-group" style={{ flex: 1 }}>
                                <label className="label"><Calendar size={14} /> Due Date</label>
                                <input
                                    type="date"
                                    className="input"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    disabled={!canEdit}
                                />
                            </div>
                        </div>

                        {/* ==================== Assignees Section ==================== */}
                        <div className="task-detail-section">
                            <div className="assign-header">
                                <label className="label"><Users size={14} /> Assignees</label>
                                {canEdit && (
                                    <button className="btn btn-ghost btn-sm" onClick={() => setShowMemberPicker(!showMemberPicker)}>
                                        <UserPlus size={14} />
                                        {showMemberPicker ? 'Close' : 'Manage'}
                                    </button>
                                )}
                            </div>

                            {task.assignments && task.assignments.length > 0 ? (
                                <div className="assigned-list">
                                    {task.assignments.map((a) => (
                                        <div key={a.id} className="assigned-chip">
                                            <div className="avatar avatar-sm">{a.user.username[0].toUpperCase()}</div>
                                            <span>{a.user.username}</span>
                                            {canEdit && (
                                                <button
                                                    className="assigned-chip-remove"
                                                    onClick={() => handleToggleAssign(a.userId)}
                                                    disabled={assigning === a.userId}
                                                    title="Unassign"
                                                >
                                                    <X size={12} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="assign-empty">No one assigned yet</p>
                            )}

                            {showMemberPicker && canEdit && (
                                <div className="member-picker">
                                    <p className="member-picker-title">Board Members</p>
                                    {boardMembers.length === 0 ? (
                                        <p className="assign-empty">No members found</p>
                                    ) : (
                                        boardMembers.map((member) => {
                                            const assigned = isUserAssigned(member.userId);
                                            const isToggling = assigning === member.userId;
                                            return (
                                                <button
                                                    key={member.id}
                                                    className={`member-picker-item ${assigned ? 'assigned' : ''}`}
                                                    onClick={() => handleToggleAssign(member.userId)}
                                                    disabled={isToggling}
                                                >
                                                    <div className="avatar avatar-sm">{member.user.username[0].toUpperCase()}</div>
                                                    <div className="member-picker-info">
                                                        <span className="member-picker-name">{member.user.username}</span>
                                                        <span className="member-picker-role">{member.role}</span>
                                                    </div>
                                                    {isToggling ? (
                                                        <span className="spinner" style={{ width: 16, height: 16 }} />
                                                    ) : assigned ? (
                                                        <Check size={16} className="member-picker-check" />
                                                    ) : null}
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="task-detail-meta">
                            <span>Created {dayjs(task.createdAt).format('MMM D, YYYY')}</span>
                            <span>Updated {dayjs(task.updatedAt).fromNow()}</span>
                        </div>

                        <div className="task-detail-actions">
                            <button className="btn btn-secondary" onClick={handleClose}>
                                {canEdit ? 'Cancel' : 'Close'}
                            </button>
                            {canEdit && (
                                <button className="btn btn-primary" onClick={handleSave} disabled={isSaving}>
                                    {isSaving ? <span className="spinner" /> : 'Save Changes'}
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <p style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: 40 }}>Task not found</p>
                )}
            </div>
        </div>
    );
}
