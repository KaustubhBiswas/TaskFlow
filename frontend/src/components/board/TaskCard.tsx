import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import dayjs from 'dayjs';
import { Calendar, GripVertical, Trash2 } from 'lucide-react';
import type { Task } from '../../types';

interface TaskCardProps {
    task: Task;
    onClick: () => void;
    onDelete: () => void;
    isDragOverlay?: boolean;
}

export default function TaskCard({ task, onClick, onDelete, isDragOverlay }: TaskCardProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: task.id,
        data: { type: 'task', task },
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
    };

    const isOverdue = task.dueDate && dayjs(task.dueDate).isBefore(dayjs());

    const priorityClass = {
        LOW: 'badge-low',
        MEDIUM: 'badge-medium',
        HIGH: 'badge-high',
    }[task.priority];

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`task-card ${isDragging ? 'task-card-dragging' : ''} ${isDragOverlay ? 'task-card-overlay' : ''}`}
            onClick={isDragging ? undefined : onClick}
        >
            {/* Drag handle */}
            <button
                className="task-card-grip"
                {...attributes}
                {...listeners}
                onClick={(e) => e.stopPropagation()}
                tabIndex={-1}
            >
                <GripVertical size={14} />
            </button>

            <button
                className="btn btn-ghost btn-icon btn-sm task-card-delete"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                title="Delete"
            >
                <Trash2 size={12} />
            </button>

            <div className="task-card-title">{task.title}</div>

            <div className="task-card-footer">
                <div className="task-card-tags">
                    <span className={`badge ${priorityClass}`}>{task.priority}</span>
                    {task.dueDate && (
                        <span className={`task-card-due ${isOverdue ? 'overdue' : ''}`}>
                            <Calendar size={11} />
                            {dayjs(task.dueDate).format('MMM D')}
                        </span>
                    )}
                </div>
                {task.assignments && task.assignments.length > 0 && (
                    <div className="task-card-assignees">
                        {task.assignments.slice(0, 3).map((a) => (
                            <div key={a.id} className="avatar avatar-sm" title={a.user.username} style={{ width: 22, height: 22, fontSize: 10 }}>
                                {a.user.username[0].toUpperCase()}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
