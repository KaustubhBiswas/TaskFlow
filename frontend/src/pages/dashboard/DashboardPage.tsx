import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { ChevronLeft, ChevronRight, Clock, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../components/layout/Header';
import Sidebar from '../../components/layout/Sidebar';
import { createBoard, deleteBoard, fetchBoards, searchBoards } from '../../store/boardsSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { closeCreateBoardModal, openCreateBoardModal } from '../../store/uiSlice';
import './Dashboard.css';

dayjs.extend(relativeTime);

export default function DashboardPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { boards, isLoading, pagination } = useAppSelector((s) => s.boards);
    const { createBoardModalOpen } = useAppSelector((s) => s.ui);
    const [newBoardTitle, setNewBoardTitle] = useState('');
    const [newBoardDesc, setNewBoardDesc] = useState('');

    // Search & Pagination state
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const loadBoards = useCallback((page: number, query: string) => {
        if (query.trim()) {
            dispatch(searchBoards({ query: query.trim(), page, limit: 12 }));
        } else {
            dispatch(fetchBoards({ page, limit: 12 }));
        }
    }, [dispatch]);

    useEffect(() => {
        loadBoards(currentPage, searchQuery);
    }, [currentPage]);

    // Debounced search
    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = setTimeout(() => {
            setCurrentPage(1);
            loadBoards(1, value);
        }, 350);
    };

    const clearSearch = () => {
        setSearchQuery('');
        setCurrentPage(1);
        loadBoards(1, '');
    };

    const handleCreateBoard = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newBoardTitle.trim()) return;
        const result = await dispatch(createBoard({ title: newBoardTitle, description: newBoardDesc || undefined }));
        if (createBoard.fulfilled.match(result)) {
            dispatch(closeCreateBoardModal());
            setNewBoardTitle('');
            setNewBoardDesc('');
            navigate(`/boards/${result.payload.id}`);
        }
    };

    const handleDeleteBoard = async (e: React.MouseEvent, boardId: string) => {
        e.preventDefault();
        e.stopPropagation();
        if (window.confirm('Delete this board and all its contents?')) {
            dispatch(deleteBoard(boardId));
        }
    };

    const totalPages = pagination?.totalPages || 1;

    return (
        <div className="app-layout">
            <Sidebar />
            <div className="main-content">
                <Header
                    title="Dashboard"
                    subtitle="Your workspace overview"
                    actions={
                        <button className="btn btn-primary" onClick={() => dispatch(openCreateBoardModal())}>
                            <Plus size={16} /> New Board
                        </button>
                    }
                />

                <div className="page-content">
                    {/* Search Bar */}
                    <div className="dashboard-toolbar">
                        <div className="search-box">
                            <Search size={16} className="search-icon" />
                            <input
                                className="search-input"
                                type="text"
                                placeholder="Search boards..."
                                value={searchQuery}
                                onChange={(e) => handleSearchChange(e.target.value)}
                            />
                            {searchQuery && (
                                <button className="search-clear" onClick={clearSearch}>
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                        {pagination && (
                            <span className="dashboard-count">
                                {pagination.total} board{pagination.total !== 1 ? 's' : ''}
                            </span>
                        )}
                    </div>

                    {isLoading && boards.length === 0 ? (
                        <div className="boards-grid">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className="board-card-skeleton">
                                    <div className="skeleton" style={{ height: 20, width: '60%' }} />
                                    <div className="skeleton" style={{ height: 14, width: '80%', marginTop: 12 }} />
                                    <div className="skeleton" style={{ height: 14, width: '40%', marginTop: 24 }} />
                                </div>
                            ))}
                        </div>
                    ) : boards.length === 0 ? (
                        <div className="empty-state animate-slideUp">
                            <div className="empty-state-icon">{searchQuery ? '🔍' : '📋'}</div>
                            <h2>{searchQuery ? 'No boards found' : 'No boards yet'}</h2>
                            <p>{searchQuery
                                ? `No boards match "${searchQuery}". Try a different search.`
                                : 'Create your first board to start organizing tasks.'
                            }</p>
                            {searchQuery ? (
                                <button className="btn btn-secondary btn-lg" onClick={clearSearch}>
                                    Clear Search
                                </button>
                            ) : (
                                <button className="btn btn-primary btn-lg" onClick={() => dispatch(openCreateBoardModal())}>
                                    <Plus size={18} /> Create Board
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="boards-grid animate-fadeIn">
                                {boards.map((board, idx) => (
                                    <Link to={`/boards/${board.id}`} key={board.id} className="board-card" style={{ animationDelay: `${idx * 50}ms` }}>
                                        <div className="board-card-gradient" />
                                        <div className="board-card-content">
                                            <div className="board-card-header">
                                                <h3 className="board-card-title">{board.title}</h3>
                                                <button className="btn btn-ghost btn-icon btn-sm board-card-action" onClick={(e) => handleDeleteBoard(e, board.id)}>
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                            {board.description && (
                                                <p className="board-card-desc">{board.description}</p>
                                            )}
                                            <div className="board-card-footer">
                                                <div className="board-card-meta">
                                                    <Users size={13} />
                                                    <span>{board.members?.length || 1}</span>
                                                </div>
                                                <div className="board-card-meta">
                                                    <Clock size={13} />
                                                    <span>{dayjs(board.updatedAt).fromNow()}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="pagination-bar">
                                    <button
                                        className="btn btn-ghost btn-sm pagination-btn"
                                        disabled={currentPage <= 1}
                                        onClick={() => setCurrentPage((p) => p - 1)}
                                    >
                                        <ChevronLeft size={16} /> Prev
                                    </button>

                                    <div className="pagination-pages">
                                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                                            .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                                            .reduce<(number | string)[]>((acc, p, i, arr) => {
                                                if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push('...');
                                                acc.push(p);
                                                return acc;
                                            }, [])
                                            .map((item, i) =>
                                                item === '...' ? (
                                                    <span key={`dots-${i}`} className="pagination-dots">…</span>
                                                ) : (
                                                    <button
                                                        key={item}
                                                        className={`btn btn-sm pagination-page ${currentPage === item ? 'active' : ''}`}
                                                        onClick={() => setCurrentPage(item as number)}
                                                    >
                                                        {item}
                                                    </button>
                                                )
                                            )}
                                    </div>

                                    <button
                                        className="btn btn-ghost btn-sm pagination-btn"
                                        disabled={currentPage >= totalPages}
                                        onClick={() => setCurrentPage((p) => p + 1)}
                                    >
                                        Next <ChevronRight size={16} />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Create Board Modal */}
            {createBoardModalOpen && (
                <div className="modal-overlay" onClick={() => dispatch(closeCreateBoardModal())}>
                    <div className="modal animate-scaleIn" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">Create New Board</h2>
                            <button className="btn btn-ghost btn-icon" onClick={() => dispatch(closeCreateBoardModal())}>✕</button>
                        </div>
                        <form onSubmit={handleCreateBoard}>
                            <div className="input-group">
                                <label className="label">Board Title</label>
                                <input className="input" placeholder="e.g. Product Roadmap" value={newBoardTitle}
                                    onChange={(e) => setNewBoardTitle(e.target.value)} autoFocus required />
                            </div>
                            <div className="input-group">
                                <label className="label">Description (optional)</label>
                                <textarea className="input textarea" placeholder="What's this board about?"
                                    value={newBoardDesc} onChange={(e) => setNewBoardDesc(e.target.value)} />
                            </div>
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => dispatch(closeCreateBoardModal())}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Create Board</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
