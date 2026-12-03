import React, {
    useState,
    useEffect,
    useCallback,
    useMemo,
    useRef,
} from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    Trash2,
    Plus,
    Pencil,
    X,
    Check,
    Copy,
    ChevronDown,
    ChevronUp,
    ChevronLeft,
    ChevronRight,
    Search,
    Eye,
    Download,
    RefreshCw,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import axios from 'axios';
import { useAdmin } from './AdminContext';
import ErrorBoundary from '../../common/ErrorBoundary.jsx';
import ModernModal from '../../common/ModernModal.jsx';
import HouseSelect from '../../common/HouseSelect';
import HouseDatePicker from '../../common/HouseDatePicker';
import { Field, CheckRow, inputBase } from './common/FormPrimitives';
import { downloadCSV, fetchAllPages } from '@/utils/csvExport';
import { useConfirm } from '@/components/ui/confirm-dialog';

/* ------------------------------------------------------------------ */
/*  Config                                                             */
/* ------------------------------------------------------------------ */
const SHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
const JACKET_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', '5XL'];
const PANTS_SIZES = [
    '28',
    '29',
    '30',
    '31',
    '32',
    '33',
    '34',
    '36',
    '38',
    '40',
    '42',
];
const SHOES_SIZES = ['39', '40', '41', '42', '43', '44', '45'];

const NATIONALITY_OPTIONS = [
    { label: 'Cambodia', value: 'Cambodia' },
    { label: 'Traveler', value: 'Traveler' },
    { label: 'Expat', value: 'Expat' },
];

const STAFF_NAMES = [
    'NIROTH',
    'LEAP',
    'SITHORN',
    'LIMA',
    'SANTA',
    'CHHORVY',
    'MOUYCHORN',
];
const STAFF_OPTIONS = [
    ...STAFF_NAMES.map((name) => ({ label: name, value: name })),
    { label: 'CUSTOM…', value: 'custom' },
];

const COLOR_OPTIONS = [
    { label: 'Black / Blue', value: 'Black/blue' },
    { label: 'Cream / White', value: 'cream/white' },
    { label: 'Grey', value: 'grey' },
    { label: 'Brown', value: 'BROWN' },
    { label: 'Beige', value: 'BEIGE' },
    { label: 'Other', value: 'OTHER' },
];

const STATUS_OPTIONS = [
    { label: 'All', value: 'All' },
    { label: 'New', value: 'New' },
    { label: 'Returning', value: 'Returning' },
    { label: 'VIP', value: 'VIP' },
];

const STATUS_FILTERS = STATUS_OPTIONS.map((o) => ({
    id: o.value,
    label: o.label,
}));

const FOUND_VIA_OPTIONS = [
    { label: 'Facebook', value: 'Facebook' },
    { label: 'Instagram', value: 'Instagram' },
    { label: 'Referral', value: 'Referral' },
    { label: 'Telegram', value: 'Telegram' },
    { label: 'Other', value: 'Other' },
];

const CLIENT_STATUS_OPTIONS = [
    { label: 'New', value: 'New' },
    { label: 'Returning', value: 'Returning' },
    { label: 'VIP', value: 'VIP' },
];

const CSV_HEADERS = [
    'Name',
    'Phone',
    'Status',
    'Nationality',
    'Host',
    'Assistant',
    'How Found',
    'Shirt',
    'Jacket',
    'Pants',
    'Shoes',
    'Preferred Color',
    'Color Notes',
    'Birthday',
    'Added',
    'Remarks',
];

const COLUMNS = [
    { key: 'name', label: 'Name', sortable: true, className: '' },
    {
        key: 'nationality',
        label: 'Nationality',
        sortable: true,
        className: 'hidden sm:table-cell',
    },
    {
        key: 'host',
        label: 'Host',
        sortable: true,
        className: 'hidden md:table-cell',
    },
    { key: 'client_status', label: 'Status', sortable: true, className: '' },
    { key: null, label: '', sortable: false, className: '' },
];

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';
const GHOST =
    'inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

/* ------------------------------------------------------------------ */
/*  Small UI primitives                                                */
/* ------------------------------------------------------------------ */
const Checkbox = React.memo(({ checked, onChange, label }) => (
    <button
        type="button"
        onClick={onChange}
        aria-label={label}
        aria-pressed={checked}
        className={`grid h-4 w-4 place-items-center border transition-colors duration-150 ${
            checked
                ? 'border-primary bg-primary'
                : 'border-border hover:border-foreground/40'
        }`}
    >
        {checked && (
            <Check
                size={11}
                strokeWidth={3}
                className="text-primary-foreground"
            />
        )}
    </button>
));

const StatusWord = React.memo(({ status }) => {
    const dot =
        status === 'VIP'
            ? 'bg-primary'
            : status === 'Returning'
              ? 'bg-foreground/50'
              : 'bg-muted-foreground';
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 ${dot}`} />
            <span className={MICRO}>{status || 'New'}</span>
        </span>
    );
});

const SizeToggleGroup = React.memo(
    ({ label, field, sizes, formData, onToggle }) => (
        <div className="flex flex-col gap-2">
            <p className="text-[11px] text-muted-foreground">{label}</p>
            <div className="flex flex-wrap gap-1.5">
                {sizes.map((size) => {
                    const selected = formData[field] === size;
                    return (
                        <button
                            key={size}
                            type="button"
                            onClick={() => onToggle(field, size)}
                            aria-pressed={selected}
                            className={`h-8 min-w-8 border px-2.5 text-[11.5px] tabular-nums transition-colors duration-150 ${
                                selected
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                            }`}
                        >
                            {size}
                        </button>
                    );
                })}
            </div>
        </div>
    )
);

/* ------------------------------------------------------------------ */
/*  Rows                                                               */
/* ------------------------------------------------------------------ */
const CustomerRow = React.memo(
    ({ profile, selected, onToggleSelect, onEdit, onDelete, onDuplicate }) => (
        <tr className={selected ? 'bg-secondary' : 'hover:bg-secondary/50'}>
            <td className="w-9 px-3 py-3" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                    checked={selected}
                    onChange={() => onToggleSelect(profile)}
                    label="Select row"
                />
            </td>
            <td className="px-4 py-3">
                <p className="truncate text-[13px] text-foreground">
                    {profile.name}
                </p>
                <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                    {profile.phone || 'No number'}
                </p>
            </td>
            <td className="hidden px-4 py-3 sm:table-cell">
                <span className="text-[11px] text-muted-foreground">
                    {profile.nationality || '—'}
                </span>
            </td>
            <td className="hidden px-4 py-3 md:table-cell">
                <span className="text-[11px] text-muted-foreground">
                    {profile.host || '—'}
                </span>
            </td>
            <td className="px-4 py-3">
                <StatusWord status={profile.client_status} />
            </td>
            <td
                className="w-[150px] px-4 py-3"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-end gap-1">
                    <button
                        type="button"
                        onClick={() => onDuplicate(profile)}
                        title="Duplicate"
                        className={ICON_BTN}
                    >
                        <Copy size={12} strokeWidth={1.6} />
                    </button>
                    <Link
                        to={`/admin/customer-profiles/${profile.id}`}
                        title="View"
                        className={ICON_BTN}
                    >
                        <Eye size={12} strokeWidth={1.6} />
                    </Link>
                    <button
                        type="button"
                        onClick={() => onEdit(profile)}
                        title="Edit"
                        className={ICON_BTN}
                    >
                        <Pencil size={12} strokeWidth={1.6} />
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(profile.id)}
                        title="Delete"
                        className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                    >
                        <Trash2 size={12} strokeWidth={1.6} />
                    </button>
                </div>
            </td>
        </tr>
    )
);

const CustomerCard = React.memo(
    ({ profile, selected, onToggleSelect, onEdit, onDelete, onDuplicate }) => (
        <div
            className={`border bg-card ${selected ? 'border-foreground/30' : 'border-border'}`}
        >
            <div className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-start gap-2.5">
                    <div
                        className="pt-0.5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Checkbox
                            checked={selected}
                            onChange={() => onToggleSelect(profile)}
                            label="Select card"
                        />
                    </div>
                    <div className="min-w-0">
                        <Link
                            to={`/admin/customer-profiles/${profile.id}`}
                            className="block truncate text-[13.5px] text-foreground"
                        >
                            {profile.name}
                        </Link>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                            {profile.phone || 'No number'} ·{' '}
                            {profile.nationality || '—'}
                        </p>
                    </div>
                </div>
                <StatusWord status={profile.client_status} />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
                <span className="text-[11px] text-muted-foreground">
                    Host: {profile.host || '—'}
                </span>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => onDuplicate(profile)}
                        title="Duplicate"
                        className={ICON_BTN}
                    >
                        <Copy size={12} strokeWidth={1.6} />
                    </button>
                    <Link
                        to={`/admin/customer-profiles/${profile.id}`}
                        title="View"
                        className={ICON_BTN}
                    >
                        <Eye size={12} strokeWidth={1.6} />
                    </Link>
                    <button
                        type="button"
                        onClick={() => onEdit(profile)}
                        title="Edit"
                        className={ICON_BTN}
                    >
                        <Pencil size={12} strokeWidth={1.6} />
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(profile.id)}
                        title="Delete"
                        className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                    >
                        <Trash2 size={12} strokeWidth={1.6} />
                    </button>
                </div>
            </div>
        </div>
    )
);

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */
const CustomerProfileManager = () => {
    const { stats } = useAdmin();
    const { confirm } = useConfirm();
    const location = useLocation();
    const openedFromDetail = useRef(null);
    const [profiles, setProfiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingProfile, setEditingProfile] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState(null);
    const [noticeIsError, setNoticeIsError] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('All');
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        total: 0,
        per_page: 15,
    });

    const [showCustomHost, setShowCustomHost] = useState(false);
    const [showCustomAssistant, setShowCustomAssistant] = useState(false);
    const [selected, setSelected] = useState(() => new Map());
    const [sortConfig, setSortConfig] = useState({ key: null, dir: 'asc' });

    const [showSyncModal, setShowSyncModal] = useState(false);
    const [syncUrl, setSyncUrl] = useState(
        'https://docs.google.com/spreadsheets/d/1jUuSk2Cx23W_ERDuLbOMl3VGTd9pjg5ra4hOYgZwF0k/edit?gid=925131477#gid=925131477'
    );
    const [isSyncing, setIsSyncing] = useState(false);

    const [formData, setFormData] = useState({
        date: new Date().toISOString().slice(0, 10),
        client_status: 'New',
        name: '',
        nationality: 'Cambodia',
        phone: '',
        host: '',
        assistant: '',
        how_did_they_find_us: 'Facebook',
        shirt_size: '',
        jacket_size: '',
        pants_size: '',
        shoes_size: '',
        preferred_color: '',
        color_notes: '',
        remarks: '',
        birthday: '',
        is_vip: false,
    });

    const flash = (message, isError = false) => {
        setNotice(message);
        setNoticeIsError(isError);
        setTimeout(() => {
            setNotice((current) => (current === message ? null : current));
            setNoticeIsError(false);
        }, 3400);
    };

    const headers = () => ({
        Authorization: `Bearer ${
            localStorage.getItem('admin_token') ||
            sessionStorage.getItem('admin_token')
        }`,
        'X-Active-Outlet':
            localStorage.getItem('active_outlet') || 'attire_lounge',
    });

    /* ---- Data Fetch ---- */
    const fetchData = useCallback(
        async (page = 1) => {
            setLoading(true);
            try {
                const res = await axios.get('/api/v1/admin/customer-profiles', {
                    params: {
                        page,
                        search: searchQuery,
                        status: filterStatus,
                        per_page: pagination.per_page,
                    },
                    headers: headers(),
                });
                setProfiles(res.data.data);
                setPagination({
                    current_page: res.data.current_page,
                    last_page: res.data.last_page,
                    total: res.data.total,
                    per_page: res.data.per_page,
                });
            } catch (err) {
                console.error('Error fetching profiles:', err);
                flash('Could not load the profiles.', true);
            } finally {
                setLoading(false);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [searchQuery, filterStatus, pagination.per_page]
    );

    useEffect(() => {
        const timer = setTimeout(() => fetchData(1), 300);
        return () => clearTimeout(timer);
    }, [searchQuery, filterStatus, fetchData]);

    /* ---- Selection ---- */
    const toggleSelect = useCallback((profile) => {
        setSelected((prev) => {
            const next = new Map(prev);
            if (next.has(profile.id)) next.delete(profile.id);
            else next.set(profile.id, profile);
            return next;
        });
    }, []);

    const filteredProfiles = useMemo(() => {
        if (filterStatus === 'All') return profiles;
        return profiles.filter((p) => p.client_status === filterStatus);
    }, [profiles, filterStatus]);

    const sortedProfiles = useMemo(() => {
        if (!sortConfig.key) return filteredProfiles;
        const dir = sortConfig.dir === 'asc' ? 1 : -1;
        return [...filteredProfiles].sort((a, b) => {
            const av = String(a[sortConfig.key] ?? '').toLowerCase();
            const bv = String(b[sortConfig.key] ?? '').toLowerCase();
            if (av < bv) return -1 * dir;
            if (av > bv) return 1 * dir;
            return 0;
        });
    }, [filteredProfiles, sortConfig]);

    const isAllPageSelected = useMemo(
        () =>
            sortedProfiles.length > 0 &&
            sortedProfiles.every((p) => selected.has(p.id)),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [sortedProfiles, selected]
    );

    const toggleSelectAllPage = useCallback(() => {
        setSelected((prev) => {
            const next = new Map(prev);
            if (isAllPageSelected)
                sortedProfiles.forEach((p) => next.delete(p.id));
            else sortedProfiles.forEach((p) => next.set(p.id, p));
            return next;
        });
    }, [isAllPageSelected, sortedProfiles]);

    const clearSelection = useCallback(() => setSelected(new Map()), []);

    const handleSort = useCallback((key) => {
        setSortConfig((prev) => ({
            key,
            dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc',
        }));
    }, []);

    /* ---- Modal ---- */
    const openModal = useCallback((profile = null, isDuplicate = false) => {
        setError(null);
        if (profile && !isDuplicate) {
            setEditingProfile(profile);
            setFormData({
                date: profile.date || new Date().toISOString().slice(0, 10),
                client_status: profile.client_status || 'New',
                name: profile.name || '',
                nationality: profile.nationality || 'Cambodia',
                phone: profile.phone || '',
                host: profile.host || '',
                assistant: profile.assistant || '',
                how_did_they_find_us:
                    profile.how_did_they_find_us || 'Facebook',
                shirt_size: profile.shirt_size || '',
                jacket_size: profile.jacket_size || '',
                pants_size: profile.pants_size || '',
                shoes_size: profile.shoes_size || '',
                preferred_color: profile.preferred_color || '',
                color_notes: profile.color_notes || '',
                remarks: profile.remarks || '',
                birthday: profile.birthday || '',
                is_vip: profile.is_vip || false,
            });
            setShowCustomHost(
                !!profile.host && !STAFF_NAMES.includes(profile.host)
            );
            setShowCustomAssistant(
                !!profile.assistant && !STAFF_NAMES.includes(profile.assistant)
            );
        } else if (profile && isDuplicate) {
            setEditingProfile(null);
            setFormData({
                date: new Date().toISOString().slice(0, 10),
                client_status: profile.client_status || 'New',
                name: profile.name || '',
                nationality: profile.nationality || 'Cambodia',
                phone: profile.phone || '',
                host: profile.host || '',
                assistant: profile.assistant || '',
                how_did_they_find_us:
                    profile.how_did_they_find_us || 'Facebook',
                shirt_size: profile.shirt_size || '',
                jacket_size: profile.jacket_size || '',
                pants_size: profile.pants_size || '',
                shoes_size: profile.shoes_size || '',
                preferred_color: profile.preferred_color || '',
                color_notes: profile.color_notes || '',
                remarks: profile.remarks || '',
                birthday: profile.birthday || '',
                is_vip: profile.is_vip || false,
            });
            setShowCustomHost(
                !!profile.host && !STAFF_NAMES.includes(profile.host)
            );
            setShowCustomAssistant(
                !!profile.assistant && !STAFF_NAMES.includes(profile.assistant)
            );
        } else {
            setEditingProfile(null);
            setFormData({
                date: new Date().toISOString().slice(0, 10),
                client_status: 'New',
                name: '',
                nationality: 'Cambodia',
                phone: '',
                host: '',
                assistant: '',
                how_did_they_find_us: 'Facebook',
                shirt_size: '',
                jacket_size: '',
                pants_size: '',
                shoes_size: '',
                preferred_color: '',
                color_notes: '',
                remarks: '',
                birthday: '',
                is_vip: false,
            });
            setShowCustomHost(false);
            setShowCustomAssistant(false);
        }
        setShowModal(true);
    }, []);

    // Arriving from the profile page with state.editId opens that profile's editor.
    useEffect(() => {
        const editId = location.state?.editId;
        if (!editId || openedFromDetail.current === editId) return;
        const target = profiles.find((p) => String(p.id) === String(editId));
        if (target) {
            openedFromDetail.current = editId;
            openModal(target);
        }
    }, [location.state, profiles, openModal]);

    const duplicateProfile = useCallback(
        (profile) => openModal(profile, true),
        [openModal]
    );

    const handleSubmit = useCallback(
        async (e) => {
            e.preventDefault();
            setSaving(true);
            setError(null);
            try {
                if (editingProfile) {
                    await axios.put(
                        `/api/v1/admin/customer-profiles/${editingProfile.id}`,
                        formData,
                        { headers: headers() }
                    );
                } else {
                    await axios.post(
                        '/api/v1/admin/customer-profiles',
                        formData,
                        {
                            headers: headers(),
                        }
                    );
                }
                setShowModal(false);
                flash(
                    editingProfile
                        ? `${formData.name} saved.`
                        : `${formData.name} added.`
                );
                fetchData(pagination.current_page);
            } catch (err) {
                setError(
                    err.response?.data?.message || 'Could not save the profile.'
                );
            } finally {
                setSaving(false);
            }
        },
        [editingProfile, formData, fetchData, pagination.current_page]
    );

    /* ---- Delete ---- */
    const requestDelete = useCallback(
        async (id) => {
            const profile =
                selected.get(id) || profiles.find((p) => p.id === id);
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
                    headers: headers(),
                });
                flash('Profile deleted.');
                clearSelection();
            } catch (err) {
                flash(err.response?.data?.message || 'Delete failed.', true);
            } finally {
                fetchData(pagination.current_page);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [
            selected,
            profiles,
            clearSelection,
            fetchData,
            pagination.current_page,
            confirm,
        ]
    );

    const requestBulkDelete = useCallback(async () => {
        if (selected.size === 0) return;
        const ok = await confirm({
            title: `Delete ${selected.size} profile${selected.size === 1 ? '' : 's'}?`,
            message: 'This cannot be undone.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        const ids = [...selected.keys()];
        try {
            await Promise.all(
                ids.map((id) =>
                    axios.delete(`/api/v1/admin/customer-profiles/${id}`, {
                        headers: headers(),
                    })
                )
            );
            flash(`${ids.length} profiles deleted.`);
            clearSelection();
        } catch (err) {
            flash(err.response?.data?.message || 'Delete failed.', true);
        } finally {
            fetchData(pagination.current_page);
        }
    }, [selected, clearSelection, fetchData, pagination.current_page, confirm]);

    const toggleSize = useCallback((field, size) => {
        setFormData((prev) => ({
            ...prev,
            [field]: prev[field] === size ? '' : size,
        }));
    }, []);

    const handlePageChange = useCallback(
        (page) => {
            if (page >= 1 && page <= pagination.last_page) fetchData(page);
        },
        [fetchData, pagination.last_page]
    );

    /* ---- Export ---- */
    const buildRows = useCallback((list, title) => {
        const rows = [];
        rows.push(['ATTIRE LOUNGE — ' + title]);
        rows.push(['Exported', new Date().toLocaleString()]);
        rows.push(['Total', list.length]);
        rows.push([]);
        rows.push(CSV_HEADERS);
        list.forEach((p) =>
            rows.push([
                p.name || '',
                p.phone || '',
                p.client_status || '',
                p.nationality || '',
                p.host || '',
                p.assistant || '',
                p.how_did_they_find_us || '',
                p.shirt_size || '',
                p.jacket_size || '',
                p.pants_size || '',
                p.shoes_size || '',
                p.preferred_color || '',
                p.color_notes || '',
                p.birthday || '',
                p.date || '',
                p.remarks || '',
            ])
        );
        return rows;
    }, []);

    const handleExport = async () => {
        try {
            const all = await fetchAllPages('/api/v1/admin/customer-profiles', {
                search: searchQuery || undefined,
                status: filterStatus !== 'All' ? filterStatus : undefined,
            });
            downloadCSV(
                buildRows(all, 'CUSTOMER PROFILES'),
                `customer-profiles-${new Date().toISOString().split('T')[0]}.csv`
            );
            flash(`Exported ${all.length} profiles.`);
        } catch (err) {
            console.error('Export failed', err);
            flash('The export failed. Try again.', true);
        }
    };

    const handleExportSelected = useCallback(() => {
        const list = [...selected.values()];
        if (list.length === 0) return;
        downloadCSV(
            buildRows(list, 'SELECTED CUSTOMER PROFILES'),
            `selected-customer-profiles-${new Date().toISOString().split('T')[0]}.csv`
        );
        flash(`Exported ${list.length} selected.`);
    }, [selected, buildRows]);

    /* ---- Sheet sync ---- */
    const handleSync = useCallback(async () => {
        if (!syncUrl) return;
        setIsSyncing(true);
        try {
            if (window.hika?.import) {
                await window.hika.import('customer-profile', syncUrl);
            }
            fetchData(pagination.current_page);
            setShowSyncModal(false);
            flash('Spreadsheet sync complete.');
        } catch {
            flash('The sync failed. Check the URL and try again.', true);
        } finally {
            setIsSyncing(false);
        }
    }, [syncUrl, fetchData, pagination.current_page]);

    /* ---- Sort indicator ---- */
    const SortIcon = ({ columnKey }) => {
        if (sortConfig.key !== columnKey)
            return <ChevronDown size={11} className="opacity-25" />;
        return sortConfig.dir === 'asc' ? (
            <ChevronUp size={11} className="text-foreground" />
        ) : (
            <ChevronDown size={11} className="text-foreground" />
        );
    };

    const figures = [
        { label: 'Profiles', value: pagination.total },
        {
            label: 'VIP',
            value: profiles.filter((p) => p.client_status === 'VIP').length,
        },
        { label: 'Appointments', value: stats?.pending_appointments || 0 },
    ];

    const showsPager = pagination.last_page > 1;

    return (
        <ErrorBoundary>
            <div className="mx-auto mt-4 max-w-[1240px] px-4 pb-16 font-sans text-foreground sm:px-6">
                <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p
                            className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                        >
                            Clients
                        </p>
                        <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                            Customers
                        </h1>
                        <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                            {pagination.total} profiles
                            {pagination.total !== filteredProfiles.length
                                ? ` · ${filteredProfiles.length} shown`
                                : ''}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowSyncModal(true)}
                            className={GHOST}
                        >
                            <RefreshCw
                                size={13}
                                strokeWidth={1.6}
                                className={isSyncing ? 'animate-spin' : ''}
                            />
                            Sync sheet
                        </button>
                        <button
                            type="button"
                            onClick={handleExport}
                            className={GHOST}
                        >
                            <Download size={13} strokeWidth={1.6} />
                            Export
                        </button>
                        <button
                            type="button"
                            onClick={() => openModal()}
                            className="inline-flex h-10 items-center gap-2 bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                        >
                            <Plus size={13} strokeWidth={1.8} />
                            Add customer
                        </button>
                    </div>
                </header>

                <div className="mt-4 space-y-4">
                    {notice && (
                        <p
                            className={`border-l-2 bg-secondary px-4 py-3 text-[12.5px] text-foreground ${
                                noticeIsError
                                    ? 'border-l-destructive'
                                    : 'border-l-primary'
                            }`}
                        >
                            {notice}
                        </p>
                    )}

                    <section className="grid grid-cols-3 gap-px border border-border bg-border">
                        {figures.map((f) => (
                            <div key={f.label} className="bg-card px-4 py-3.5">
                                <p className={MICRO}>{f.label}</p>
                                <p className="mt-1.5 text-[18px] leading-none tabular-nums text-foreground">
                                    {f.value}
                                </p>
                            </div>
                        ))}
                    </section>

                    {selected.size > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-secondary px-4 py-2.5">
                            <span className="text-[11px] uppercase tracking-[0.14em] text-foreground">
                                {selected.size} selected
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleExportSelected}
                                    className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                >
                                    <Download size={12} strokeWidth={1.6} />
                                    Export
                                </button>
                                <button
                                    type="button"
                                    onClick={requestBulkDelete}
                                    className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                                >
                                    <Trash2 size={12} strokeWidth={1.6} />
                                    Delete
                                </button>
                                <button
                                    type="button"
                                    onClick={clearSelection}
                                    title="Clear selection"
                                    aria-label="Clear selection"
                                    className={ICON_BTN}
                                >
                                    <X size={12} strokeWidth={1.6} />
                                </button>
                            </div>
                        </div>
                    )}

                    <section className="flex flex-col gap-2 border border-border bg-card p-2 lg:flex-row lg:items-center lg:justify-between">
                        <div className="relative flex-1">
                            <Search
                                size={13}
                                strokeWidth={1.6}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                            />
                            <input
                                type="text"
                                placeholder="Name or phone"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-[46px] w-full border border-border bg-secondary pl-9 pr-8 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Clear search"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X size={13} strokeWidth={1.6} />
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-px border border-border bg-border">
                            {STATUS_FILTERS.map((f) => {
                                const active = filterStatus === f.id;
                                return (
                                    <button
                                        key={f.id}
                                        type="button"
                                        onClick={() => setFilterStatus(f.id)}
                                        className={`h-8 px-3 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                            active
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-card text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {loading ? (
                        <div className="flex justify-center border border-border bg-card py-24">
                            <LumaSpin size="lg" />
                        </div>
                    ) : filteredProfiles.length === 0 ? (
                        <div className="border border-border bg-card px-6 py-16 text-center">
                            <p className="text-[13px] text-foreground">
                                {searchQuery
                                    ? 'No profile matches that'
                                    : 'No customer profiles yet'}
                            </p>
                            <p className="mt-1 text-[12px] text-muted-foreground">
                                {searchQuery
                                    ? 'Try a shorter search.'
                                    : 'Add one by hand, or sync the shop spreadsheet.'}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="hidden border border-border bg-card md:block">
                                <table className="w-full border-collapse text-left">
                                    <thead>
                                        <tr className="border-b border-border">
                                            <th className="w-9 px-3 py-2">
                                                <Checkbox
                                                    checked={isAllPageSelected}
                                                    onChange={
                                                        toggleSelectAllPage
                                                    }
                                                    label="Select all on page"
                                                />
                                            </th>
                                            {COLUMNS.map((col) => (
                                                <th
                                                    key={col.label || 'actions'}
                                                    onClick={
                                                        col.sortable
                                                            ? () =>
                                                                  handleSort(
                                                                      col.key
                                                                  )
                                                            : undefined
                                                    }
                                                    className={`whitespace-nowrap px-4 py-2 ${MICRO} ${
                                                        col.className
                                                    } ${
                                                        col.sortable
                                                            ? 'cursor-pointer select-none hover:text-foreground'
                                                            : ''
                                                    }`}
                                                >
                                                    <span className="inline-flex items-center gap-1">
                                                        {col.label}
                                                        {col.sortable && (
                                                            <SortIcon
                                                                columnKey={
                                                                    col.key
                                                                }
                                                            />
                                                        )}
                                                    </span>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sortedProfiles.map((profile) => (
                                            <CustomerRow
                                                key={profile.id}
                                                profile={profile}
                                                selected={selected.has(
                                                    profile.id
                                                )}
                                                onToggleSelect={toggleSelect}
                                                onEdit={openModal}
                                                onDelete={requestDelete}
                                                onDuplicate={duplicateProfile}
                                            />
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="grid grid-cols-1 gap-3 md:hidden">
                                {sortedProfiles.map((profile) => (
                                    <CustomerCard
                                        key={profile.id}
                                        profile={profile}
                                        selected={selected.has(profile.id)}
                                        onToggleSelect={toggleSelect}
                                        onEdit={openModal}
                                        onDelete={requestDelete}
                                        onDuplicate={duplicateProfile}
                                    />
                                ))}
                            </div>

                            {showsPager && (
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-[11px] tabular-nums text-muted-foreground">
                                        Page {pagination.current_page} of{' '}
                                        {pagination.last_page} ·{' '}
                                        {pagination.total} in all
                                    </p>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            title="Previous page"
                                            onClick={() =>
                                                handlePageChange(
                                                    pagination.current_page - 1
                                                )
                                            }
                                            disabled={
                                                pagination.current_page === 1
                                            }
                                            className={ICON_BTN}
                                        >
                                            <ChevronLeft
                                                size={13}
                                                strokeWidth={1.6}
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            title="Next page"
                                            onClick={() =>
                                                handlePageChange(
                                                    pagination.current_page + 1
                                                )
                                            }
                                            disabled={
                                                pagination.current_page ===
                                                pagination.last_page
                                            }
                                            className={ICON_BTN}
                                        >
                                            <ChevronRight
                                                size={13}
                                                strokeWidth={1.6}
                                            />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* ---- New / edit ---- */}
                <ModernModal
                    isOpen={showModal}
                    onClose={() => setShowModal(false)}
                    title={editingProfile ? 'Edit customer' : 'New customer'}
                    maxWidth="max-w-[660px]"
                >
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-[30px] bg-card p-7 sm:p-9"
                    >
                        <div>
                            <div className="mb-4 flex items-center gap-3">
                                <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    The customer
                                </span>
                                <div className="h-px flex-1 bg-border" />
                            </div>

                            <div className="grid grid-cols-1 gap-x-[20px] gap-y-[22px] sm:grid-cols-2">
                                <Field label="Name">
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                name: e.target.value,
                                            })
                                        }
                                        className={inputBase}
                                        placeholder="Customer name"
                                        required
                                    />
                                </Field>
                                <Field label="Phone">
                                    <input
                                        type="text"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                phone: e.target.value,
                                            })
                                        }
                                        className={`${inputBase} tabular-nums`}
                                        placeholder="012 345 678"
                                    />
                                </Field>
                                <Field label="Archive date">
                                    <HouseDatePicker
                                        id="profile-date"
                                        ariaLabel="Archive date"
                                        variant="control"
                                        value={formData.date}
                                        onChange={(v) =>
                                            setFormData({
                                                ...formData,
                                                date: v,
                                            })
                                        }
                                        placeholder="Select date"
                                    />
                                </Field>
                                <Field label="Birthday">
                                    <HouseDatePicker
                                        id="profile-birthday"
                                        ariaLabel="Birthday"
                                        variant="control"
                                        value={formData.birthday}
                                        onChange={(v) =>
                                            setFormData({
                                                ...formData,
                                                birthday: v,
                                            })
                                        }
                                        placeholder="Select date"
                                    />
                                </Field>
                                <Field label="Status">
                                    <HouseSelect
                                        id="profile-status"
                                        ariaLabel="Status"
                                        variant="control"
                                        value={formData.client_status}
                                        onChange={(v) =>
                                            setFormData({
                                                ...formData,
                                                client_status: v,
                                            })
                                        }
                                        options={CLIENT_STATUS_OPTIONS}
                                        placeholder="Pick a status"
                                    />
                                </Field>
                                <Field label="Nationality">
                                    <HouseSelect
                                        id="profile-nationality"
                                        ariaLabel="Nationality"
                                        variant="control"
                                        value={formData.nationality}
                                        onChange={(v) =>
                                            setFormData({
                                                ...formData,
                                                nationality: v,
                                            })
                                        }
                                        options={NATIONALITY_OPTIONS}
                                        placeholder="Pick a nationality"
                                    />
                                </Field>
                                <Field label="Found via">
                                    <HouseSelect
                                        id="profile-found"
                                        ariaLabel="Found via"
                                        variant="control"
                                        value={formData.how_did_they_find_us}
                                        onChange={(v) =>
                                            setFormData({
                                                ...formData,
                                                how_did_they_find_us: v,
                                            })
                                        }
                                        options={FOUND_VIA_OPTIONS}
                                        placeholder="Pick a channel"
                                    />
                                </Field>
                                <div className="flex items-end pb-1">
                                    <CheckRow
                                        label="VIP member"
                                        checked={formData.is_vip}
                                        onChange={() =>
                                            setFormData((p) => ({
                                                ...p,
                                                is_vip: !p.is_vip,
                                            }))
                                        }
                                        hint="Marks the profile for priority."
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="mb-4 flex items-center gap-3">
                                <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Measurements
                                </span>
                                <div className="h-px flex-1 bg-border" />
                            </div>
                            <div className="grid grid-cols-1 gap-x-[20px] gap-y-[22px] sm:grid-cols-2">
                                <SizeToggleGroup
                                    label="Shirt"
                                    field="shirt_size"
                                    sizes={SHIRT_SIZES}
                                    formData={formData}
                                    onToggle={toggleSize}
                                />
                                <SizeToggleGroup
                                    label="Jacket"
                                    field="jacket_size"
                                    sizes={JACKET_SIZES}
                                    formData={formData}
                                    onToggle={toggleSize}
                                />
                                <SizeToggleGroup
                                    label="Pants"
                                    field="pants_size"
                                    sizes={PANTS_SIZES}
                                    formData={formData}
                                    onToggle={toggleSize}
                                />
                                <SizeToggleGroup
                                    label="Shoes"
                                    field="shoes_size"
                                    sizes={SHOES_SIZES}
                                    formData={formData}
                                    onToggle={toggleSize}
                                />
                            </div>
                        </div>

                        <div>
                            <div className="mb-4 flex items-center gap-3">
                                <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Staff & preferences
                                </span>
                                <div className="h-px flex-1 bg-border" />
                            </div>

                            <div className="grid grid-cols-1 gap-x-[20px] gap-y-[22px] sm:grid-cols-2">
                                <Field label="Host">
                                    <HouseSelect
                                        id="profile-host"
                                        ariaLabel="Host"
                                        variant="control"
                                        value={
                                            STAFF_NAMES.includes(formData.host)
                                                ? formData.host
                                                : formData.host
                                                  ? 'custom'
                                                  : ''
                                        }
                                        onChange={(val) => {
                                            if (val === 'custom') {
                                                setShowCustomHost(true);
                                                setFormData({
                                                    ...formData,
                                                    host: '',
                                                });
                                            } else {
                                                setShowCustomHost(false);
                                                setFormData({
                                                    ...formData,
                                                    host: val,
                                                });
                                            }
                                        }}
                                        options={STAFF_OPTIONS}
                                        placeholder="Pick staff"
                                    />
                                    {showCustomHost && (
                                        <input
                                            type="text"
                                            value={formData.host}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    host: e.target.value,
                                                })
                                            }
                                            className={`${inputBase} mt-2`}
                                            placeholder="Host name"
                                        />
                                    )}
                                </Field>

                                <Field label="Assistant">
                                    <HouseSelect
                                        id="profile-assistant"
                                        ariaLabel="Assistant"
                                        variant="control"
                                        value={
                                            STAFF_NAMES.includes(
                                                formData.assistant
                                            )
                                                ? formData.assistant
                                                : formData.assistant
                                                  ? 'custom'
                                                  : ''
                                        }
                                        onChange={(val) => {
                                            if (val === 'custom') {
                                                setShowCustomAssistant(true);
                                                setFormData({
                                                    ...formData,
                                                    assistant: '',
                                                });
                                            } else {
                                                setShowCustomAssistant(false);
                                                setFormData({
                                                    ...formData,
                                                    assistant: val,
                                                });
                                            }
                                        }}
                                        options={STAFF_OPTIONS}
                                        placeholder="Pick staff"
                                    />
                                    {showCustomAssistant && (
                                        <input
                                            type="text"
                                            value={formData.assistant}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    assistant: e.target.value,
                                                })
                                            }
                                            className={`${inputBase} mt-2`}
                                            placeholder="Assistant name"
                                        />
                                    )}
                                </Field>

                                <Field label="Colour preference">
                                    <HouseSelect
                                        id="profile-color"
                                        ariaLabel="Colour preference"
                                        variant="control"
                                        value={formData.preferred_color}
                                        onChange={(v) =>
                                            setFormData({
                                                ...formData,
                                                preferred_color: v,
                                            })
                                        }
                                        options={COLOR_OPTIONS}
                                        placeholder="Pick a colour"
                                    />
                                </Field>

                                <Field label="Colour notes">
                                    <input
                                        type="text"
                                        name="color_notes"
                                        value={formData.color_notes}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                color_notes: e.target.value,
                                            })
                                        }
                                        className={inputBase}
                                        placeholder="Avoids green"
                                    />
                                </Field>

                                <div className="sm:col-span-2">
                                    <Field label="Notes">
                                        <textarea
                                            name="remarks"
                                            value={formData.remarks}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    remarks: e.target.value,
                                                })
                                            }
                                            rows={3}
                                            className={`${inputBase} resize-none leading-[1.6]`}
                                            placeholder="Anything the next fitting should know."
                                        />
                                    </Field>
                                </div>
                            </div>
                        </div>

                        {error && (
                            <p className="border-l-2 border-l-destructive bg-secondary px-4 py-3 text-[12px] text-foreground">
                                {error}
                            </p>
                        )}

                        <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                className="h-[46px] border border-border px-6 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                            >
                                {saving ? (
                                    <RefreshCw
                                        size={12}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Check size={13} strokeWidth={1.8} />
                                )}
                                {editingProfile ? 'Save' : 'Create'}
                            </button>
                        </div>
                    </form>
                </ModernModal>

                {/* ---- Sheet sync ---- */}
                <ModernModal
                    isOpen={showSyncModal}
                    onClose={() => setShowSyncModal(false)}
                    title="Sync from a Google Sheet"
                    maxWidth="max-w-[520px]"
                >
                    <div className="space-y-[26px] bg-card p-7">
                        <p className="text-[12.5px] leading-[1.7] text-muted-foreground">
                            Paste the published sheet URL. Profiles are matched
                            by phone or name, so a second sync updates rather
                            than duplicates.
                        </p>

                        <Field label="Sheet URL">
                            <input
                                type="url"
                                value={syncUrl}
                                onChange={(e) => setSyncUrl(e.target.value)}
                                className={`${inputBase} text-[12px]`}
                                placeholder="https://docs.google.com/spreadsheets/d/..."
                            />
                        </Field>

                        <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
                            <button
                                type="button"
                                onClick={() => setShowSyncModal(false)}
                                className="h-[46px] border border-border px-6 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSync}
                                disabled={isSyncing || !syncUrl}
                                className="flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
                            >
                                {isSyncing ? (
                                    <RefreshCw
                                        size={12}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Check size={13} strokeWidth={1.8} />
                                )}
                                {isSyncing ? 'Syncing' : 'Start sync'}
                            </button>
                        </div>
                    </div>
                </ModernModal>
            </div>
        </ErrorBoundary>
    );
};

export default CustomerProfileManager;
