import {
    ChevronLeft,
    Kanban,
    LayoutDashboard,
    LogOut,
    Moon,
    Plus,
    Sun
} from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../../store/authSlice';
import { fetchBoards } from '../../store/boardsSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openCreateBoardModal, toggleSidebar, toggleTheme } from '../../store/uiSlice';
import './Sidebar.css';

export default function Sidebar() {
    const dispatch = useAppDispatch();
    const location = useLocation();
    const navigate = useNavigate();
    const { sidebarOpen, theme } = useAppSelector((s) => s.ui);
    const { boards } = useAppSelector((s) => s.boards);
    const { user } = useAppSelector((s) => s.auth);

    useEffect(() => {
        dispatch(fetchBoards({}));
    }, [dispatch]);

    const handleLogout = () => {
        dispatch(logout());
        navigate('/login');
    };

    if (!sidebarOpen) return null;

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <div className="logo-icon"><Kanban size={20} /></div>
                    <span className="logo-text">TaskFlow</span>
                </div>
                <button className="btn btn-ghost btn-icon" onClick={() => dispatch(toggleSidebar())} title="Collapse sidebar">
                    <ChevronLeft size={18} />
                </button>
            </div>

            <nav className="sidebar-nav">
                <div className="nav-section">
                    <Link to="/dashboard" className={`nav-item ${location.pathname === '/dashboard' ? 'active' : ''}`}>
                        <LayoutDashboard size={18} />
                        <span>Dashboard</span>
                    </Link>
                </div>

                <div className="nav-section">
                    <div className="nav-section-header">
                        <span className="nav-section-title">Your Boards</span>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => dispatch(openCreateBoardModal())} title="Create board">
                            <Plus size={16} />
                        </button>
                    </div>
                    <div className="boards-list">
                        {boards.slice(0, 12).map((board) => (
                            <Link key={board.id} to={`/boards/${board.id}`} className={`nav-item ${location.pathname === `/boards/${board.id}` ? 'active' : ''}`}>
                                <span className="board-dot" />
                                <span className="nav-item-text">{board.title}</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </nav>

            <div className="sidebar-footer">
                <button className="btn btn-ghost sidebar-footer-btn" onClick={() => dispatch(toggleTheme())}>
                    {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                    <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
                <div className="sidebar-user">
                    <div className="avatar avatar-sm">{user?.username?.[0]?.toUpperCase() || '?'}</div>
                    <span className="sidebar-username">{user?.username}</span>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={handleLogout} title="Logout">
                        <LogOut size={14} />
                    </button>
                </div>
            </div>
        </aside>
    );
}
