import React, { useState, useCallback, useEffect } from 'react';
import { Check, Shield, ShieldCheck, Trash2, X } from 'lucide-react';
import axios from 'axios';
import ErrorBoundary from '../../common/ErrorBoundary.jsx';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-dialog';
import Notice from '../../common/Notice';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';
const FIELD =
    'h-10 w-full border border-border bg-card px-3 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive disabled:pointer-events-none disabled:opacity-40';
const SOFT = 'shadow-[0_32px_64px_-40px_rgba(13,53,66,0.55)]';

const ROLES = [
    {
        name: 'admin',
        label: 'Admin',
        line: 'Catalogue, sales, clients, appointments',
        Icon: Shield,
    },
    {
        name: 'super-admin',
        label: 'Super admin',
        line: 'Everything, including the team and the audit log',
        Icon: ShieldCheck,
    },
];

const authHeader = () => {
    const token =
        localStorage.getItem('admin_token') ||
        sessionStorage.getItem('admin_token');
    return { Authorization: `Bearer ${token}` };
};

const UserManager = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [loadError, setLoadError] = useState('');

    const { toast } = useToast();
    const { confirm } = useConfirm();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'admin',
    });

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get('/api/v1/admin/users', {
                headers: authHeader(),
            });
            if (res.data.success) {
                setUsers(res.data.data);
                setLoadError('');
            } else {
                setLoadError(
                    'The team list came back empty without a reason. Reload it.'
                );
            }
        } catch (e) {
            console.error('Error fetching users:', e);
            setLoadError(
                e.response?.data?.message ||
                    'The team list did not load. Nobody can be edited until it does.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    useEffect(() => {
        if (!showModal) return;
        const onKey = (e) => e.key === 'Escape' && setShowModal(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [showModal]);

    const openModal = (user = null) => {
        setError('');
        if (user) {
            setEditingUser(user);
            const topRole = user.roles?.find((r) => r.name === 'super-admin')
                ? 'super-admin'
                : 'admin';
            setFormData({
                name: user.name,
                email: user.email,
                password: '',
                role: topRole,
            });
        } else {
            setEditingUser(null);
            setFormData({ name: '', email: '', password: '', role: 'admin' });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');

        const payload = {
            name: formData.name,
            email: formData.email,
            roles: [formData.role],
        };
        if (formData.password) payload.password = formData.password;

        try {
            if (editingUser) {
                await axios.put(
                    `/api/v1/admin/users/${editingUser.id}`,
                    payload,
                    { headers: authHeader() }
                );
            } else {
                await axios.post('/api/v1/admin/users', payload, {
                    headers: authHeader(),
                });
            }
            setShowModal(false);
            fetchUsers();
            toast.success(editingUser ? 'Changes saved' : 'Team member added');
        } catch (e) {
            setError(
                e.response?.data?.message || 'Could not save that member.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (user) => {
        const ok = await confirm({
            title: `Remove ${user.name}?`,
            message: 'They lose access to the admin panel immediately.',
            confirmLabel: 'Remove',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        try {
            await axios.delete(`/api/v1/admin/users/${user.id}`, {
                headers: authHeader(),
            });
            setUsers((prev) => prev.filter((u) => u.id !== user.id));
            toast.success('Member removed');
        } catch (e) {
            toast.error(
                e.response?.data?.message || 'Could not remove that member.'
            );
        }
    };

    const roleOf = (user) =>
        user.roles?.some((r) => r.name === 'super-admin')
            ? 'super-admin'
            : 'admin';

    return (
        <ErrorBoundary>
            <div className="mx-auto max-w-[1040px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
                <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p
                            className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                        >
                            System
                        </p>
                        <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                            Team
                        </h1>
                        <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                            {users.length}{' '}
                            {users.length === 1 ? 'member' : 'members'} ·{' '}
                            {ROLES.length} roles
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => openModal()}
                        className="inline-flex h-9 items-center bg-primary px-4 text-[12.5px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
                    >
                        Add member
                    </button>
                </header>

                {loadError && (
                    <Notice
                        tone="error"
                        className="mt-5"
                        onRetry={fetchUsers}
                        retryLabel="Reload"
                    >
                        {loadError}
                    </Notice>
                )}

                <section className="mt-5 border border-border bg-card">
                    {loading ? (
                        <div className="flex justify-center py-24">
                            <LumaSpin size="lg" />
                        </div>
                    ) : users.length === 0 ? (
                        <p className="px-4 py-16 text-center text-[12px] text-muted-foreground">
                            Nobody on the team yet
                        </p>
                    ) : (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-border">
                                    {['Name', 'Email', 'Role'].map((h) => (
                                        <th
                                            key={h}
                                            className={`${MICRO} px-4 py-2.5 text-left font-medium`}
                                        >
                                            {h}
                                        </th>
                                    ))}
                                    <th
                                        className={`${MICRO} px-4 py-2.5 text-right font-medium`}
                                    />
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user) => {
                                    const role =
                                        ROLES.find(
                                            (r) => r.name === roleOf(user)
                                        ) || ROLES[0];
                                    return (
                                        <tr
                                            key={user.id}
                                            className="border-b border-border last:border-0"
                                        >
                                            <td className="px-4 py-3 text-[12.5px] text-foreground">
                                                {user.name}
                                            </td>
                                            <td className="px-4 py-3 text-[12px] text-muted-foreground">
                                                {user.email}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-foreground">
                                                    <role.Icon
                                                        size={12}
                                                        strokeWidth={1.5}
                                                        className="text-muted-foreground"
                                                    />
                                                    {role.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openModal(user)
                                                        }
                                                        className="inline-flex h-8 items-center border border-border px-3 text-[11.5px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title={`Remove ${user.name}`}
                                                        onClick={() =>
                                                            handleDelete(user)
                                                        }
                                                        className={ICON_BTN}
                                                    >
                                                        <Trash2
                                                            size={13}
                                                            strokeWidth={1.5}
                                                        />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </section>
            </div>

            {showModal && (
                <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6">
                    <div
                        className="fixed inset-0 bg-[#0d3542]/40"
                        onClick={() => setShowModal(false)}
                        aria-hidden="true"
                    />

                    <form
                        role="dialog"
                        aria-modal="true"
                        aria-label={editingUser ? 'Edit member' : 'Add member'}
                        onSubmit={handleSubmit}
                        className={`relative z-10 w-full max-w-[560px] border border-border bg-card ${SOFT}`}
                    >
                        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                            <div>
                                <p className={MICRO}>
                                    {editingUser ? 'Member' : 'New member'}
                                </p>
                                <p className="mt-1.5 text-[15px] text-foreground">
                                    {editingUser
                                        ? editingUser.email
                                        : 'Access to the admin panel'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                title="Close"
                                className="inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                <X size={14} strokeWidth={1.5} />
                            </button>
                        </header>

                        <div className="space-y-4 px-5 py-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label
                                        className={`${MICRO} block`}
                                        htmlFor="member-name"
                                    >
                                        Name
                                    </label>
                                    <input
                                        id="member-name"
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                name: e.target.value,
                                            })
                                        }
                                        placeholder="Jane Doe"
                                        className={FIELD}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        className={`${MICRO} block`}
                                        htmlFor="member-email"
                                    >
                                        Email
                                    </label>
                                    <input
                                        id="member-email"
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                email: e.target.value,
                                            })
                                        }
                                        placeholder="jane@attirelounge.com"
                                        className={FIELD}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    className={`${MICRO} block`}
                                    htmlFor="member-password"
                                >
                                    Password
                                </label>
                                <input
                                    id="member-password"
                                    type="password"
                                    required={!editingUser}
                                    value={formData.password}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            password: e.target.value,
                                        })
                                    }
                                    placeholder={
                                        editingUser
                                            ? 'Leave empty to keep the current one'
                                            : 'At least 8 characters'
                                    }
                                    className={FIELD}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <span className={`${MICRO} block`}>Role</span>
                                <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2">
                                    {ROLES.map((role) => {
                                        const active =
                                            formData.role === role.name;
                                        return (
                                            <button
                                                key={role.name}
                                                type="button"
                                                onClick={() =>
                                                    setFormData({
                                                        ...formData,
                                                        role: role.name,
                                                    })
                                                }
                                                className={`flex flex-col items-start gap-1 px-3 py-2.5 text-left transition-colors duration-150 ${
                                                    active
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'bg-card text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                <span className="flex items-center gap-1.5 text-[12px]">
                                                    <role.Icon
                                                        size={12}
                                                        strokeWidth={1.5}
                                                    />
                                                    {role.label}
                                                </span>
                                                <span
                                                    className={`text-[11px] ${active ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}
                                                >
                                                    {role.line}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {error && (
                                <p className="flex items-center gap-2 border-l-2 border-destructive pl-2.5 text-[12px] text-destructive">
                                    {error}
                                </p>
                            )}
                        </div>

                        <footer className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                className="inline-flex h-9 items-center border border-border px-4 text-[12.5px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex h-9 items-center gap-2 bg-primary px-5 text-[12.5px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-60"
                            >
                                {saving ? (
                                    <LumaSpin size="sm" />
                                ) : (
                                    <Check size={13} strokeWidth={1.5} />
                                )}
                                {saving
                                    ? 'Saving'
                                    : editingUser
                                      ? 'Save'
                                      : 'Add member'}
                            </button>
                        </footer>
                    </form>
                </div>
            )}
        </ErrorBoundary>
    );
};

export default UserManager;
