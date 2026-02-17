import { Eye, EyeOff, Kanban, Lock, Mail, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearError, register } from '../../store/authSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import './Auth.css';

export default function RegisterPage() {
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { isLoading, error } = useAppSelector((s) => s.auth);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        dispatch(clearError());
        const result = await dispatch(register({ email, password, username }));
        if (register.fulfilled.match(result)) {
            navigate('/dashboard');
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-bg-gradient" />
            <div className="auth-container animate-slideUp">
                <div className="auth-logo">
                    <div className="logo-icon"><Kanban size={24} /></div>
                    <h1 className="auth-brand">TaskFlow</h1>
                </div>
                <p className="auth-subtitle">Create your account to get started.</p>

                {error && <div className="auth-error">{error}</div>}

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="input-group">
                        <label className="label">Username</label>
                        <div className="input-wrapper">
                            <User size={16} className="input-icon" />
                            <input type="text" className="input input-with-icon" placeholder="johndoe"
                                value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} />
                        </div>
                    </div>
                    <div className="input-group">
                        <label className="label">Email</label>
                        <div className="input-wrapper">
                            <Mail size={16} className="input-icon" />
                            <input type="email" className="input input-with-icon" placeholder="you@example.com"
                                value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                    </div>
                    <div className="input-group">
                        <label className="label">Password</label>
                        <div className="input-wrapper">
                            <Lock size={16} className="input-icon" />
                            <input type={showPassword ? 'text' : 'password'} className="input input-with-icon"
                                placeholder="Min 8 characters" value={password}
                                onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                            <button type="button" className="input-action" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={isLoading}>
                        {isLoading ? <span className="spinner" /> : 'Create Account'}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </div>
        </div>
    );
}
