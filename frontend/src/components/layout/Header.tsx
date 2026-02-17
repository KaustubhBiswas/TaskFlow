import { Activity, Menu } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { toggleActivityPanel, toggleSidebar } from '../../store/uiSlice';
import './Header.css';

interface HeaderProps {
    title?: string;
    subtitle?: string;
    actions?: React.ReactNode;
}

export default function Header({ title, subtitle, actions }: HeaderProps) {
    const dispatch = useAppDispatch();
    const { sidebarOpen } = useAppSelector((s) => s.ui);

    return (
        <header className="app-header">
            <div className="header-left">
                {!sidebarOpen && (
                    <button className="btn btn-ghost btn-icon" onClick={() => dispatch(toggleSidebar())}>
                        <Menu size={20} />
                    </button>
                )}
                <div className="header-titles">
                    {title && <h1 className="header-title">{title}</h1>}
                    {subtitle && <p className="header-subtitle">{subtitle}</p>}
                </div>
            </div>
            <div className="header-actions">
                {actions}
                <button className="btn btn-ghost btn-icon" onClick={() => dispatch(toggleActivityPanel())} title="Activity feed">
                    <Activity size={18} />
                </button>
            </div>
        </header>
    );
}
