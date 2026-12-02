import React, { useState, useEffect } from 'react';
import {
    AlertCircle,
    Check,
    Key,
    Lock,
    Save,
    ShieldCheck,
    User,
} from 'lucide-react';
import axios from 'axios';
import ErrorBoundary from '../../common/ErrorBoundary.jsx';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useAdmin } from './AdminContext';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';

const FIELD =
    'h-10 w-full border border-border bg-card px-3 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40';

const LABEL =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';

const ProfileEditor = () => {
    const { user, userRoles } = useAdmin();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    const [formData, setFormData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        if (user) {
            setFormData((prev) => ({
                ...prev,
                name: user.name,
                email: user.email,
            }));
        }

        const fetchProfile = async () => {
            if (!user) setLoading(true);
            try {
                const token =
                    localStorage.getItem('admin_token') ||
                    sessionStorage.getItem('admin_token');
                const res = await axios.get('/api/v1/admin/user', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setFormData((prev) => ({
                    ...prev,
                    name: res.data.name,
                    email: res.data.email,
                }));
            } catch (err) {
                console.error('Error fetching profile:', err);
                if (!user) setError('Could not load your profile.');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [user]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            const token =
                localStorage.getItem('admin_token') ||
                sessionStorage.getItem('admin_token');
            await axios.put('/api/v1/user/profile', formData, {
                headers: { Authorization: `Bearer ${token}` },
            });

            setSuccess('Profile saved.');
            setFormData((prev) => ({
                ...prev,
                current_password: '',
                password: '',
                password_confirmation: '',
            }));
        } catch (err) {
            console.error('Error saving profile:', err);
            setError(
                err.response?.data?.message ||
                    'Could not save. Check your current password.'
            );
        } finally {
            setSaving(false);
        }
    };

    const set = (field) => (e) =>
        setFormData({ ...formData, [field]: e.target.value });

    if (loading) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
                <LumaSpin size="lg" />
            </div>
        );
    }

    const role = userRoles?.[0] || 'Member';
    const initial = formData.name
        ? formData.name.substring(0, 1).toUpperCase()
        : null;

    return (
        <ErrorBoundary>
            <div className="mx-auto max-w-[1040px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
                <header className="border-b border-border pb-5">
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Account
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Your profile
                    </h1>
                </header>

                <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
                    {/* identity */}
                    <aside className="border border-border bg-card">
                        <div className="flex h-[132px] items-center justify-center border-b border-border">
                            {initial ? (
                                <span className="font-serif text-[40px] leading-none text-primary">
                                    {initial}
                                </span>
                            ) : (
                                <User
                                    size={30}
                                    strokeWidth={1.25}
                                    className="text-muted-foreground"
                                />
                            )}
                        </div>
                        <div className="px-4 py-4">
                            <p className="text-[14px] text-foreground">
                                {formData.name || 'Unnamed'}
                            </p>
                            <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                                {formData.email || 'No email'}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 border-t border-border px-4 py-3">
                            <ShieldCheck
                                size={13}
                                strokeWidth={1.5}
                                className="text-muted-foreground"
                            />
                            <span className={MICRO}>Role</span>
                            <span className="ml-auto text-[11px] uppercase tracking-[0.14em] text-foreground">
                                {role}
                            </span>
                        </div>
                    </aside>

                    {/* form */}
                    <form
                        onSubmit={handleSubmit}
                        className="border border-border bg-card"
                    >
                        <section className="border-b border-border px-5 py-5">
                            <h2 className="text-[13px] font-medium uppercase tracking-[0.16em] text-foreground">
                                Personal
                            </h2>
                            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label
                                        className={LABEL}
                                        htmlFor="profile-name"
                                    >
                                        Name
                                    </label>
                                    <input
                                        id="profile-name"
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={set('name')}
                                        className={FIELD}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        className={LABEL}
                                        htmlFor="profile-email"
                                    >
                                        Email
                                    </label>
                                    <input
                                        id="profile-email"
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={set('email')}
                                        className={FIELD}
                                    />
                                </div>
                            </div>
                        </section>

                        <section className="border-b border-border px-5 py-5">
                            <h2 className="text-[13px] font-medium uppercase tracking-[0.16em] text-foreground">
                                Password
                            </h2>
                            <div className="mt-4 space-y-4">
                                <div className="space-y-1.5">
                                    <label
                                        className={LABEL}
                                        htmlFor="profile-password"
                                    >
                                        New password
                                    </label>
                                    <div className="relative">
                                        <Lock
                                            size={13}
                                            strokeWidth={1.5}
                                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                        />
                                        <input
                                            id="profile-password"
                                            type="password"
                                            value={formData.password}
                                            onChange={set('password')}
                                            placeholder="Leave empty to keep the current one"
                                            className={`${FIELD} pl-9`}
                                        />
                                    </div>
                                </div>

                                {formData.password && (
                                    <div className="space-y-1.5">
                                        <label
                                            className={LABEL}
                                            htmlFor="profile-password-confirm"
                                        >
                                            Confirm new password
                                        </label>
                                        <div className="relative">
                                            <Lock
                                                size={13}
                                                strokeWidth={1.5}
                                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                            />
                                            <input
                                                id="profile-password-confirm"
                                                type="password"
                                                required
                                                value={
                                                    formData.password_confirmation
                                                }
                                                onChange={set(
                                                    'password_confirmation'
                                                )}
                                                className={`${FIELD} pl-9`}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>

                        <section className="px-5 py-5">
                            <h2 className="text-[13px] font-medium uppercase tracking-[0.16em] text-foreground">
                                Confirm
                            </h2>
                            <div className="mt-4 space-y-1.5">
                                <label
                                    className={`${LABEL} flex items-center gap-1.5`}
                                    htmlFor="profile-current"
                                >
                                    <Key size={11} strokeWidth={1.5} /> Current
                                    password
                                </label>
                                <input
                                    id="profile-current"
                                    type="password"
                                    required
                                    value={formData.current_password}
                                    onChange={set('current_password')}
                                    placeholder="Required to save changes"
                                    className={FIELD}
                                />
                            </div>

                            {error && (
                                <p className="mt-4 flex items-center gap-2 border-l-2 border-destructive pl-2.5 text-[12px] text-destructive">
                                    <AlertCircle size={13} strokeWidth={1.5} />{' '}
                                    {error}
                                </p>
                            )}
                            {success && (
                                <p className="mt-4 flex items-center gap-2 border-l-2 border-primary pl-2.5 text-[12px] text-foreground">
                                    <Check size={13} strokeWidth={1.5} />{' '}
                                    {success}
                                </p>
                            )}

                            <div className="mt-5 flex items-center justify-end gap-3">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex h-9 items-center gap-2 bg-primary px-5 text-[12.5px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-60"
                                >
                                    {saving ? (
                                        <LumaSpin size="sm" />
                                    ) : (
                                        <Save size={13} strokeWidth={1.5} />
                                    )}
                                    {saving ? 'Saving' : 'Save'}
                                </button>
                            </div>
                        </section>
                    </form>
                </div>
            </div>
        </ErrorBoundary>
    );
};

export default ProfileEditor;
