import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { ArrowRight, Clock, FileText, UserCheck, UserMinus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { boardsApi } from '../../services/endpoints';
import { useAppDispatch } from '../../store/hooks';
import { toggleActivityPanel } from '../../store/uiSlice';
import type { ActivityLog } from '../../types';
import './ActivityPanel.css';

dayjs.extend(relativeTime);

interface Props {
    boardId: string;
}

const ACTION_CONFIG: Record<string, { icon: React.ReactNode; verb: string; color: string }> = {
    CREATED: { icon: <FileText size={14} />, verb: 'created', color: 'var(--success, #10b981)' },
    UPDATED: { icon: <FileText size={14} />, verb: 'updated', color: 'var(--accent-primary)' },
    DELETED: { icon: <FileText size={14} />, verb: 'deleted', color: 'var(--danger)' },
    MOVED: { icon: <ArrowRight size={14} />, verb: 'moved', color: 'var(--warning, #f59e0b)' },
    ASSIGNED: { icon: <UserCheck size={14} />, verb: 'assigned a user to', color: 'var(--accent-secondary, #8b5cf6)' },
    UNASSIGNED: { icon: <UserMinus size={14} />, verb: 'unassigned a user from', color: 'var(--text-tertiary)' },
};

function formatActivityMessage(activity: ActivityLog): React.ReactNode {
    const config = ACTION_CONFIG[activity.action] || { verb: activity.action.toLowerCase() };
    const meta = activity.metadata as Record<string, any>;

    const entityLabel = activity.entityType.toLowerCase();
    let detail = '';

    if (meta?.title) {
        detail = `"${meta.title}"`;
    } else if (meta?.changes?.title) {
        detail = `"${meta.changes.title}"`;
    }

    return (
        <span>
            <strong>{activity.user.username}</strong>{' '}
            {config.verb} {entityLabel}{' '}
            {detail && <span className="activity-detail">{detail}</span>}
        </span>
    );
}

export default function ActivityPanel({ boardId }: Props) {
    const dispatch = useAppDispatch();
    const [activities, setActivities] = useState<ActivityLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        loadActivities();
    }, [boardId, page]);

    const loadActivities = async () => {
        setIsLoading(true);
        try {
            const { data } = await boardsApi.getActivities(boardId, page, 30);
            if (page === 1) {
                setActivities(data.data.activities);
            } else {
                setActivities((prev) => [...prev, ...data.data.activities]);
            }
            setTotalPages(data.data.pagination.totalPages);
        } catch (err) {
            console.error('Failed to load activities:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => dispatch(toggleActivityPanel());

    // Group activities by date
    const grouped = activities.reduce<Record<string, ActivityLog[]>>((acc, activity) => {
        const dateKey = dayjs(activity.createdAt).format('YYYY-MM-DD');
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(activity);
        return acc;
    }, {});

    const dateKeys = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

    const formatDateLabel = (dateKey: string) => {
        const d = dayjs(dateKey);
        if (d.isSame(dayjs(), 'day')) return 'Today';
        if (d.isSame(dayjs().subtract(1, 'day'), 'day')) return 'Yesterday';
        return d.format('MMM D, YYYY');
    };

    return (
        <div className="activity-panel-overlay" onClick={handleClose}>
            <aside className="activity-panel" onClick={(e) => e.stopPropagation()}>
                <div className="activity-panel-header">
                    <div className="activity-panel-header-left">
                        <Clock size={18} />
                        <h3>Activity</h3>
                    </div>
                    <button className="btn btn-ghost btn-icon" onClick={handleClose}>
                        <X size={18} />
                    </button>
                </div>

                <div className="activity-panel-body">
                    {isLoading && activities.length === 0 ? (
                        <div className="activity-loading">
                            <div className="spinner spinner-lg" />
                        </div>
                    ) : activities.length === 0 ? (
                        <div className="activity-empty">
                            <Clock size={32} />
                            <p>No activity yet</p>
                            <span>Actions on this board will appear here</span>
                        </div>
                    ) : (
                        <>
                            {dateKeys.map((dateKey) => (
                                <div key={dateKey} className="activity-date-group">
                                    <div className="activity-date-label">{formatDateLabel(dateKey)}</div>
                                    {grouped[dateKey].map((activity) => {
                                        const config = ACTION_CONFIG[activity.action] || {
                                            icon: <FileText size={14} />,
                                            color: 'var(--text-tertiary)',
                                        };
                                        return (
                                            <div key={activity.id} className="activity-item">
                                                <div
                                                    className="activity-icon"
                                                    style={{ background: config.color }}
                                                >
                                                    {config.icon}
                                                </div>
                                                <div className="activity-content">
                                                    <p className="activity-message">
                                                        {formatActivityMessage(activity)}
                                                    </p>
                                                    <span className="activity-time">
                                                        {dayjs(activity.createdAt).format('h:mm A')}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}

                            {page < totalPages && (
                                <button
                                    className="activity-load-more"
                                    onClick={() => setPage((p) => p + 1)}
                                    disabled={isLoading}
                                >
                                    {isLoading ? <span className="spinner" /> : 'Load more'}
                                </button>
                            )}
                        </>
                    )}
                </div>
            </aside>
        </div>
    );
}
