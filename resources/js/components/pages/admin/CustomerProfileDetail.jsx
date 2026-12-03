import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, Trash2, Pencil } from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import axios from 'axios';
import ErrorBoundary from '../../common/ErrorBoundary.jsx';
import { useConfirm } from '@/components/ui/confirm-dialog';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';

const STATUS_DOT = {
    VIP: 'bg-primary',
    Returning: 'bg-foreground/50',
    New: 'bg-muted-foreground',
};

const authHeaders = () => ({
    Authorization: `Bearer ${
        localStorage.getItem('admin_token') ||
        sessionStorage.getItem('admin_token')
    }`,
    'X-Active-Outlet': localStorage.getItem('active_outlet') || 'attire_lounge',
});

const Fact = ({ label, value }) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 last:border-0">
        <span className={MICRO}>{label}</span>
        <span className="min-w-0 truncate text-[12.5px] text-foreground">
            {value || '—'}
        </span>
    </div>
);

const Measurement = ({ label, value }) => (
    <div className="bg-card px-4 py-3.5">
        <p className={MICRO}>{label}</p>
        <p className="mt-1.5 font-serif text-[22px] leading-none text-foreground">
            {value || '—'}
        </p>
    </div>
);

const CustomerProfileDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState(null);
    const { confirm } = useConfirm();

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await axios.get(
                    `/api/v1/admin/customer-profiles/${id}`,
                    {
                        headers: authHeaders(),
                    }
                );
                setProfile(res.data);
            } catch (err) {
                console.error('Error fetching profile:', err);
                setError('Could not load this customer profile.');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [id]);

    const handleDelete = async () => {
        const ok = await confirm({
            title: `Delete ${profile?.name || 'this profile'}?`,
            message:
                'The measurements, notes and history go with it. This cannot be undone.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        try {
            await axios.delete(`/api/v1/admin/customer-profiles/${id}`, {
                headers: authHeaders(),
            });
            navigate('/admin/customer-profiles');
        } catch (err) {
            console.error('Error deleting profile:', err);
            setNotice('Could not delete the profile.');
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-32">
                <LumaSpin size="lg" />
            </div>
        );
    }

    if (error || !profile) {
        return (
            <div className="mx-auto max-w-[560px] px-4 py-24 text-center font-sans text-foreground">
                <div className="border border-border bg-card px-6 py-12">
                    <p className="text-[13px] text-foreground">
                        {error || 'That profile is not here.'}
                    </p>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                        It may have been deleted, or belong to another outlet.
                    </p>
                    <Link
                        to="/admin/customer-profiles"
                        className="mt-6 inline-flex h-10 items-center gap-2 border border-border px-4 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                    >
                        <ChevronLeft size={13} strokeWidth={1.6} />
                        All customers
                    </Link>
                </div>
            </div>
        );
    }

    const status = profile.client_status || 'New';

    return (
        <ErrorBoundary>
            <div className="mx-auto mt-4 max-w-[1180px] px-4 pb-24 font-sans text-foreground sm:px-6">
                <header className="border-b border-border pb-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate('/admin/customer-profiles')
                                    }
                                    title="Back to all customers"
                                    className="inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                >
                                    <ChevronLeft size={14} strokeWidth={1.6} />
                                </button>
                                <p
                                    className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                                >
                                    Clients · Profile
                                </p>
                            </div>
                            <h1 className="mt-3 font-serif text-[clamp(28px,3vw,40px)] leading-[1.05] text-foreground">
                                {profile.name}
                            </h1>
                            <div className="mt-2 flex flex-wrap items-center gap-4">
                                <span className="inline-flex items-center gap-1.5">
                                    <span
                                        className={`h-1.5 w-1.5 ${STATUS_DOT[status] || STATUS_DOT.New}`}
                                    />
                                    <span className={MICRO}>{status}</span>
                                </span>
                                <span className="font-mono text-[11.5px] text-muted-foreground">
                                    {profile.phone || 'No number'}
                                </span>
                                <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                                    #{profile.id}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    navigate('/admin/customer-profiles', {
                                        state: { editId: profile.id },
                                    })
                                }
                                className="inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                <Pencil size={13} strokeWidth={1.6} />
                                Edit
                            </button>
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                            >
                                <Trash2 size={13} strokeWidth={1.6} />
                                Delete
                            </button>
                        </div>
                    </div>

                    {notice && (
                        <p className="mt-4 border-l-2 border-l-destructive bg-secondary px-4 py-2.5 text-[12.5px] text-foreground">
                            {notice}
                        </p>
                    )}
                </header>

                <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
                    {/* Left: contact + activity */}
                    <div className="space-y-5">
                        <section className="border border-border bg-card">
                            <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
                                <h2 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">
                                    Contact
                                </h2>
                                <span className="text-[11px] text-muted-foreground">
                                    Added{' '}
                                    {profile.date
                                        ? new Date(
                                              profile.date
                                          ).toLocaleDateString()
                                        : 'unknown'}
                                </span>
                            </div>
                            <div className="px-4 pb-2 pt-1">
                                <Fact label="Phone" value={profile.phone} />
                                <Fact
                                    label="Nationality"
                                    value={profile.nationality}
                                />
                                <Fact label="Host" value={profile.host} />
                                <Fact
                                    label="Assistant"
                                    value={profile.assistant}
                                />
                                <Fact
                                    label="Found via"
                                    value={profile.how_did_they_find_us}
                                />
                                <Fact
                                    label="Birthday"
                                    value={
                                        profile.birthday
                                            ? new Date(
                                                  profile.birthday
                                              ).toLocaleDateString()
                                            : ''
                                    }
                                />
                            </div>
                        </section>

                        <section className="border border-border bg-card">
                            <div className="border-b border-border px-4 py-3">
                                <h2 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">
                                    Activity
                                </h2>
                            </div>
                            <div className="space-y-3 px-4 py-4">
                                {profile.updated_at && (
                                    <div className="flex gap-3">
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-primary" />
                                        <div>
                                            <p className={MICRO}>Edited</p>
                                            <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                                                {new Date(
                                                    profile.updated_at
                                                ).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                )}
                                {profile.created_at && (
                                    <div className="flex gap-3">
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-muted-foreground" />
                                        <div>
                                            <p className={MICRO}>Created</p>
                                            <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                                                {new Date(
                                                    profile.created_at
                                                ).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>

                    {/* Right: measurements + notes */}
                    <div className="space-y-5">
                        <section className="border border-border bg-card">
                            <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
                                <h2 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">
                                    Measurements
                                </h2>
                                <span className="text-[11px] text-muted-foreground">
                                    At the last fitting
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
                                <Measurement
                                    label="Shirt"
                                    value={profile.shirt_size}
                                />
                                <Measurement
                                    label="Jacket"
                                    value={profile.jacket_size}
                                />
                                <Measurement
                                    label="Pants"
                                    value={profile.pants_size}
                                />
                                <Measurement
                                    label="Shoes"
                                    value={profile.shoes_size}
                                />
                            </div>
                        </section>

                        <section className="border border-border bg-card">
                            <div className="border-b border-border px-4 py-3">
                                <h2 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">
                                    Style & notes
                                </h2>
                            </div>
                            <div className="divide-y divide-border">
                                <div className="px-4 py-3.5">
                                    <p className={MICRO}>Colour preference</p>
                                    <p className="mt-1 text-[13px] text-foreground">
                                        {profile.preferred_color ||
                                            'None recorded'}
                                    </p>
                                </div>
                                <div className="px-4 py-3.5">
                                    <p className={MICRO}>Colour notes</p>
                                    <p className="mt-1 text-[12.5px] leading-[1.6] text-muted-foreground">
                                        {profile.color_notes || 'None recorded'}
                                    </p>
                                </div>
                                <div className="px-4 py-3.5">
                                    <p className={MICRO}>Notes</p>
                                    <p className="mt-1 whitespace-pre-line text-[12.5px] leading-[1.7] text-foreground">
                                        {profile.remarks || 'No remarks yet.'}
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    );
};

export default CustomerProfileDetail;
