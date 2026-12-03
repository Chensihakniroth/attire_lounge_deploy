import React, { useState, useEffect } from 'react';
import {
    Plus,
    Edit2,
    Trash2,
    Image as ImageIcon,
    Upload,
    RefreshCw,
} from 'lucide-react';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { useAdmin } from './AdminContext';
import { Field, CheckRow, inputBase } from './common/FormPrimitives';
import OptimizedImage from '../../common/OptimizedImage.jsx';
import ModernModal from '../../common/ModernModal.jsx';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useConfirm } from '@/components/ui/confirm-dialog';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

const DEFAULT_FORM = {
    name: '',
    slug: '',
    description: '',
    year: new Date().getFullYear(),
    image: '',
    is_active: true,
    is_new: true,
    sort_order: 0,
    meta_title: '',
    meta_description: '',
};

const CollectionManager = () => {
    const queryClient = useQueryClient();
    const { collections, fetchCollections, collectionsLoading } = useAdmin();
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState(null);
    const [filter, setFilter] = useState('all');
    const [formData, setFormData] = useState(DEFAULT_FORM);
    const { confirm } = useConfirm();

    useEffect(() => {
        fetchCollections();
    }, [fetchCollections]);

    const flash = (message) => {
        setNotice(message);
        setTimeout(
            () =>
                setNotice((current) => (current === message ? null : current)),
            4000
        );
    };

    const openModal = (collection = null) => {
        setError(null);
        if (collection) {
            setEditingId(collection.id);
            setFormData({
                name: collection.name,
                slug: collection.slug,
                description: collection.description || '',
                year: collection.year,
                image: collection.image_url || '',
                is_active: collection.is_active,
                is_new: collection.is_new,
                sort_order: collection.sort_order || 0,
                meta_title: collection.meta_title || '',
                meta_description: collection.meta_description || '',
            });
        } else {
            setEditingId(null);
            setFormData({
                ...DEFAULT_FORM,
                sort_order: collections.length,
                is_new: true,
            });
        }
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
        setError(null);
    };

    const handleNameChange = (val) => {
        setFormData((prev) => ({
            ...prev,
            name: val,
            slug: !editingId
                ? val
                      .toLowerCase()
                      .replace(/ /g, '-')
                      .replace(/[^\w-]/g, '')
                : prev.slug,
        }));
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        const data = new FormData();
        data.append('image', file);
        if (editingId) data.append('collection_id', editingId);
        try {
            const res = await axios.post('/api/v1/admin/images/upload', data);
            if (res.data.url)
                setFormData((prev) => ({ ...prev, image: res.data.url }));
        } catch {
            setError('That cover did not upload. Try again.');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            const url = editingId
                ? `/api/v1/admin/collections/${editingId}`
                : '/api/v1/admin/collections';
            const method = editingId ? 'patch' : 'post';
            const res = await axios[method](url, formData);
            if (res.data.success) {
                queryClient.invalidateQueries();
                closeModal();
                flash(
                    editingId
                        ? `${formData.name} saved.`
                        : `${formData.name} added.`
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message || 'Could not save the collection.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id, name) => {
        const ok = await confirm({
            title: `Delete ${name}?`,
            message: 'A collection still holding products will refuse to go.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        try {
            const res = await axios.delete(`/api/v1/admin/collections/${id}`);
            if (res.data.success) {
                queryClient.invalidateQueries();
                flash(`${name} deleted.`);
            }
        } catch (err) {
            flash(
                err.response?.data?.message ||
                    'Could not delete the collection.'
            );
        }
    };

    const counts = {
        all: collections.length,
        live: collections.filter((c) => c.is_active).length,
        hidden: collections.filter((c) => !c.is_active).length,
    };

    const visible = collections.filter((c) => {
        if (filter === 'live') return c.is_active;
        if (filter === 'hidden') return !c.is_active;
        return true;
    });

    const FILTERS = [
        { id: 'all', label: 'All' },
        { id: 'live', label: 'Live' },
        { id: 'hidden', label: 'Hidden' },
    ];

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Catalogue
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Collections
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {counts.live} live · {counts.all} in all
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => openModal()}
                    className="inline-flex h-10 items-center gap-2 self-start bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90 sm:self-auto"
                >
                    <Plus size={13} strokeWidth={1.8} />
                    New collection
                </button>
            </header>

            <div className="mt-4 space-y-4">
                {notice && (
                    <p className="border-l-2 border-l-primary bg-secondary px-4 py-3 text-[12.5px] text-foreground">
                        {notice}
                    </p>
                )}

                {collections.length > 0 && (
                    <div className="flex flex-wrap items-center gap-px border border-border bg-border">
                        {FILTERS.map((f) => {
                            const active = filter === f.id;
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setFilter(f.id)}
                                    className={`h-8 px-3 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-card text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {f.label}
                                    <span
                                        className={`ml-1.5 tabular-nums ${
                                            active
                                                ? 'text-primary-foreground/70'
                                                : 'text-muted-foreground/70'
                                        }`}
                                    >
                                        {counts[f.id]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {collectionsLoading && collections.length === 0 ? (
                    <div className="flex justify-center border border-border bg-card py-24">
                        <LumaSpin size="lg" />
                    </div>
                ) : collections.length === 0 ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <p className="text-[13px] text-foreground">
                            No collections yet
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            A collection groups products under one season or
                            story.
                        </p>
                    </div>
                ) : visible.length === 0 ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <p className="text-[13px] text-foreground">
                            Nothing {filter} right now
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            Try another view.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {visible.map((col) => (
                            <article
                                key={col.id}
                                className="border border-border bg-card"
                            >
                                <div className="relative aspect-[4/3] border-b border-border bg-secondary">
                                    {col.image_url ? (
                                        <OptimizedImage
                                            src={col.image_url}
                                            alt={col.name}
                                            containerClassName="h-full w-full"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center">
                                            <ImageIcon
                                                size={22}
                                                strokeWidth={1.4}
                                                className="text-muted-foreground/50"
                                            />
                                        </div>
                                    )}
                                    <span className="absolute left-2 top-2 border border-border bg-card px-1.5 py-0.5 text-[10px] tabular-nums text-foreground">
                                        {col.year}
                                    </span>
                                </div>

                                <div className="px-4 py-3.5">
                                    <div className="flex items-start justify-between gap-3">
                                        <h2 className="min-w-0 truncate text-[14px] text-foreground">
                                            {col.name}
                                        </h2>
                                        <span className="inline-flex shrink-0 items-center gap-1.5">
                                            <span
                                                className={`h-1.5 w-1.5 ${
                                                    col.is_active
                                                        ? 'bg-primary'
                                                        : 'bg-muted-foreground'
                                                }`}
                                            />
                                            <span className={MICRO}>
                                                {col.is_active
                                                    ? 'Live'
                                                    : 'Hidden'}
                                            </span>
                                        </span>
                                    </div>

                                    <p className="mt-1 truncate font-mono text-[10.5px] text-muted-foreground">
                                        {col.slug}
                                    </p>

                                    <p className="mt-2 line-clamp-2 min-h-[32px] text-[12px] leading-[1.5] text-muted-foreground">
                                        {col.description ||
                                            'No description yet.'}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
                                    <span className="text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                                        {col.is_new ? 'New badge' : 'No badge'}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => openModal(col)}
                                            title="Edit collection"
                                            className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                        >
                                            <Edit2
                                                size={11}
                                                strokeWidth={1.6}
                                            />
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDelete(col.id, col.name)
                                            }
                                            title="Delete collection"
                                            aria-label={`Delete ${col.name}`}
                                            className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                                        >
                                            <Trash2
                                                size={11}
                                                strokeWidth={1.6}
                                            />
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            <ModernModal
                isOpen={showModal}
                onClose={closeModal}
                title={editingId ? 'Edit collection' : 'New collection'}
                maxWidth="max-w-[620px]"
            >
                <form
                    onSubmit={handleSubmit}
                    className="space-y-[30px] bg-card p-7 sm:p-9"
                >
                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                The collection
                            </span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        <div className="flex gap-5">
                            <div className="shrink-0">
                                <p className={`${MICRO} mb-2.5`}>Cover</p>
                                <label className="relative block h-[120px] w-[96px] cursor-pointer overflow-hidden border border-border bg-secondary">
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleImageUpload}
                                    />
                                    {formData.image ? (
                                        <img
                                            src={formData.image}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <span className="flex h-full w-full items-center justify-center text-muted-foreground/60">
                                            <ImageIcon
                                                size={20}
                                                strokeWidth={1.4}
                                            />
                                        </span>
                                    )}
                                    <span className="absolute inset-x-0 bottom-0 flex items-center justify-center border-t border-border bg-card py-1.5 text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                                        {uploading ? (
                                            <RefreshCw
                                                size={11}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <>
                                                <Upload
                                                    size={10}
                                                    strokeWidth={1.6}
                                                    className="mr-1"
                                                />
                                                {formData.image
                                                    ? 'Replace'
                                                    : 'Add cover'}
                                            </>
                                        )}
                                    </span>
                                </label>
                            </div>

                            <div className="min-w-0 flex-1 space-y-[22px]">
                                <Field label="Name">
                                    <input
                                        type="text"
                                        name="name"
                                        required
                                        value={formData.name}
                                        onChange={(e) =>
                                            handleNameChange(e.target.value)
                                        }
                                        className={inputBase}
                                        placeholder="Summer essentials"
                                    />
                                </Field>
                                <div className="grid grid-cols-2 gap-x-[20px]">
                                    <Field label="Slug">
                                        <input
                                            type="text"
                                            name="slug"
                                            required
                                            value={formData.slug}
                                            onChange={(e) =>
                                                setFormData((p) => ({
                                                    ...p,
                                                    slug: e.target.value,
                                                }))
                                            }
                                            className={`${inputBase} font-mono text-[12.5px]`}
                                            placeholder="summer-essentials"
                                        />
                                    </Field>
                                    <Field label="Year">
                                        <input
                                            type="number"
                                            name="year"
                                            required
                                            value={formData.year}
                                            onChange={(e) =>
                                                setFormData((p) => ({
                                                    ...p,
                                                    year: e.target.value,
                                                }))
                                            }
                                            className={`${inputBase} tabular-nums`}
                                        />
                                    </Field>
                                </div>
                            </div>
                        </div>
                    </div>

                    <Field label="Description">
                        <textarea
                            name="description"
                            rows={3}
                            value={formData.description}
                            onChange={(e) =>
                                setFormData((p) => ({
                                    ...p,
                                    description: e.target.value,
                                }))
                            }
                            className={`${inputBase} resize-none leading-[1.6]`}
                            placeholder="One or two lines for the collection page."
                        />
                    </Field>

                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                On the storefront
                            </span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        <div className="grid grid-cols-1 gap-x-[20px] gap-y-1 sm:grid-cols-2">
                            <CheckRow
                                label="Live"
                                checked={formData.is_active}
                                onChange={() =>
                                    setFormData((p) => ({
                                        ...p,
                                        is_active: !p.is_active,
                                    }))
                                }
                                hint="Customers can browse it."
                            />
                            <CheckRow
                                label="New badge"
                                checked={formData.is_new}
                                onChange={() =>
                                    setFormData((p) => ({
                                        ...p,
                                        is_new: !p.is_new,
                                    }))
                                }
                                hint="Marks it as a new arrival."
                            />
                        </div>
                    </div>

                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                Search
                            </span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        <div className="space-y-[22px]">
                            <Field
                                label="Meta title"
                                charCount={formData.meta_title.length}
                                maxChars={60}
                            >
                                <input
                                    type="text"
                                    name="meta_title"
                                    value={formData.meta_title}
                                    onChange={(e) =>
                                        setFormData((p) => ({
                                            ...p,
                                            meta_title: e.target.value,
                                        }))
                                    }
                                    className={inputBase}
                                    placeholder={
                                        formData.name ||
                                        'Defaults to the collection name'
                                    }
                                />
                            </Field>
                            <Field
                                label="Meta description"
                                charCount={formData.meta_description.length}
                                maxChars={160}
                            >
                                <textarea
                                    name="meta_description"
                                    rows={2}
                                    value={formData.meta_description}
                                    onChange={(e) =>
                                        setFormData((p) => ({
                                            ...p,
                                            meta_description: e.target.value,
                                        }))
                                    }
                                    className={`${inputBase} resize-none leading-[1.6]`}
                                    placeholder="The snippet that shows in a result."
                                />
                            </Field>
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
                            onClick={closeModal}
                            className="h-[46px] border border-border px-6 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || uploading}
                            className="flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {saving && (
                                <RefreshCw size={12} className="animate-spin" />
                            )}
                            {editingId ? 'Save' : 'Create'}
                        </button>
                    </div>
                </form>
            </ModernModal>
        </div>
    );
};

export default CollectionManager;
