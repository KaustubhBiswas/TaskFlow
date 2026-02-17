import { AlertCircle, Mail, Shield, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { boardsApi } from '../../services/endpoints';
import { fetchBoardById } from '../../store/boardsSlice';
import { useAppDispatch } from '../../store/hooks';
import './InviteMemberModal.css';

interface Props {
    boardId: string;
    onClose: () => void;
}

export default function InviteMemberModal({ boardId, onClose }: Props) {
    const dispatch = useAppDispatch();
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim()) return;

        setIsLoading(true);
        setError(null);
        setSuccess(null);

        try {
            await boardsApi.addMember(boardId, email.trim(), role);
            setSuccess(`${email.trim()} has been added as ${role.toLowerCase()}`);
            setEmail('');
            // Refresh the board to show the new member
            dispatch(fetchBoardById(boardId));
        } catch (err: any) {
            const message = err.response?.data?.error?.message || 'Failed to add member. Make sure the email is registered.';
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal invite-modal animate-scaleIn" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title"><UserPlus size={20} /> Invite Member</h2>
                    <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
                </div>

                <form className="invite-body" onSubmit={handleInvite}>
                    <p className="invite-description">
                        Add a registered user to this board by their email address. They'll be able to view and collaborate on tasks.
                    </p>

                    <div className="input-group">
                        <label className="label"><Mail size={14} /> Email Address</label>
                        <input
                            className="input"
                            type="email"
                            placeholder="colleague@example.com"
                            value={email}
                            onChange={(e) => { setEmail(e.target.value); setError(null); setSuccess(null); }}
                            autoFocus
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label className="label"><Shield size={14} /> Role</label>
                        <div className="role-picker">
                            <button
                                type="button"
                                className={`role-option ${role === 'MEMBER' ? 'active' : ''}`}
                                onClick={() => setRole('MEMBER')}
                            >
                                <span className="role-option-title">Member</span>
                                <span className="role-option-desc">Can view, create, and edit tasks</span>
                            </button>
                            <button
                                type="button"
                                className={`role-option ${role === 'ADMIN' ? 'active' : ''}`}
                                onClick={() => setRole('ADMIN')}
                            >
                                <span className="role-option-title">Admin</span>
                                <span className="role-option-desc">Can manage board settings and members</span>
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="invite-message invite-error">
                            <AlertCircle size={14} /> {error}
                        </div>
                    )}

                    {success && (
                        <div className="invite-message invite-success">
                            <UserPlus size={14} /> {success}
                        </div>
                    )}

                    <div className="invite-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={isLoading || !email.trim()}>
                            {isLoading ? <span className="spinner" /> : 'Send Invite'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
