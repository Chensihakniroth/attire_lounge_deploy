import React, { useState, useMemo, useRef } from 'react';
import {
    Plus,
    Download,
    Pencil,
    Trash2,
    Upload,
    Eye,
    EyeOff,
    X,
    Package,
} from 'lucide-react';
import axios from 'axios';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import OptimizedImage from '../../common/OptimizedImage.jsx';
import ModernModal from '../../common/ModernModal.jsx';
import HouseSelect from '../../common/HouseSelect';
import { Field, inputBase } from './common/FormPrimitives';
import { LumaSpin } from '../../ui/luma-spin';
import giftOptionsFallback from '../../../data/giftOptions';
import { useAdmin } from './AdminContext';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { downloadCSV } from '@/utils/csvExport';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const ICON_BTN =
    'relative inline-flex h-7 w-7 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[""] hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40';

const CATEGORIES = [
    { key: 'ties', label: 'Ties' },
    { key: 'pocket_squares', label: 'Pocket squares' },
    { key: 'boxes', label: 'Gift boxes' },
];

const EMPTY_FORM = {
    id: null,
    name: '',
    category: 'ties',
    color: '',
    price: '',
    image: '',
};

const InventoryManager = () => {
    const { activeOutlet } = useAdmin();
    const { confirm } = useConfirm();
    const queryClient = useQueryClient();
    const fileRef = useRef(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [uploading, setUploading] = useState(false);
    const [notice, setNotice] = useState(null);
    const [error, setError] = useState(null);

    const flash = (message, isError = false) => {
        setNotice(message);
        setError(isError ? message : null);
        setTimeout(() => {
            setNotice((current) => (current === message ? null : current));
            setError(null);
        }, 4000);
    };

    const { data: outOfStockItems = [], isLoading: loading } = useQuery({
        queryKey: ['outOfStockItems', activeOutlet],
        queryFn: async () => {
            const { data } = await axios.get(
                '/api/v1/gift-items/out-of-stock',
                {
                    headers: { 'X-Active-Outlet': activeOutlet },
                }
            );
            return Array.isArray(data) ? data : [];
        },
        staleTime: 2 * 60 * 1000,
    });

    // The catalogue is DB-backed; the legacy static list is the fallback so the
    // page never renders empty when the API is unreachable.
    const { data: catalog, isLoading: catalogLoading } = useQuery({
        queryKey: ['giftItems'],
        queryFn: async () => {
            const { data } = await axios.get('/api/v1/admin/gift-items');
            return data;
        },
        retry: 1,
        staleTime: 5 * 60 * 1000,
    });

    const sections = useMemo(() => {
        const src = catalog || giftOptionsFallback;
        return CATEGORIES.map((c) => ({ ...c, items: src[c.key] || [] }));
    }, [catalog]);

    const invalidateCatalog = () => {
        queryClient.invalidateQueries({ queryKey: ['giftItems'] });
        queryClient.invalidateQueries({ queryKey: ['giftItemsPublic'] });
    };

    const saveMutation = useMutation({
        mutationFn: async (payload) => {
            if (payload.id)
                return axios.put(
                    `/api/v1/admin/gift-items/${payload.id}`,
                    payload
                );
            return axios.post('/api/v1/admin/gift-items', payload);
        },
        onSuccess: (_, payload) => {
            invalidateCatalog();
            setModalOpen(false);
            setForm(EMPTY_FORM);
            flash(
                payload.id ? `${payload.name} saved.` : `${payload.name} added.`
            );
        },
        onError: (err) =>
            setError(
                err.response?.data?.message ||
                    err.response?.data?.errors?.name?.[0] ||
                    'Could not save the item.'
            ),
    });

    const deleteMutation = useMutation({
        mutationFn: async (itemId) =>
            axios.delete(`/api/v1/admin/gift-items/${itemId}`),
        onSuccess: () => {
            invalidateCatalog();
            flash('Item removed.');
        },
        onError: () => flash('Could not remove the item.', true),
    });

    const visibilityMutation = useMutation({
        mutationFn: async ({ id, is_active }) =>
            axios.patch(`/api/v1/admin/gift-items/${id}/visibility`, {
                is_active,
            }),
        onSuccess: (_, { is_active }) => {
            invalidateCatalog();
            flash(
                is_active
                    ? 'Showing on the storefront.'
                    : 'Hidden from the storefront.'
            );
        },
        onError: (err) =>
            flash(
                err.response?.data?.message ||
                    'Could not change the visibility.',
                true
            ),
    });

    const toggleStockMutation = useMutation({
        mutationFn: async ({ id, is_out_of_stock }) => {
            await axios.post('/api/v1/admin/gift-items/toggle-stock', {
                item_id: id,
                is_out_of_stock,
            });
        },
        onMutate: async ({ id, is_out_of_stock }) => {
            await queryClient.cancelQueries({
                queryKey: ['outOfStockItems', activeOutlet],
            });
            const previousItems = queryClient.getQueryData([
                'outOfStockItems',
                activeOutlet,
            ]);

            queryClient.setQueryData(
                ['outOfStockItems', activeOutlet],
                (old) => {
                    const safeOld = Array.isArray(old) ? old : [];
                    return is_out_of_stock
                        ? [...safeOld, id]
                        : safeOld.filter((itemId) => itemId !== id);
                }
            );

            return { previousItems };
        },
        onError: (err, variables, context) => {
            console.error('Failed to toggle stock:', err);
            queryClient.setQueryData(
                ['outOfStockItems', activeOutlet],
                context?.previousItems
            );
            flash('Could not change the stock state.', true);
        },
    });

    const openAdd = () => {
        setForm(EMPTY_FORM);
        setError(null);
        setModalOpen(true);
    };

    const openEdit = (item, category) => {
        setForm({
            id: item.id,
            name: item.name || '',
            category,
            color: item.color || '',
            price: item.price != null ? String(item.price) : '',
            image: item.image || '',
        });
        setError(null);
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setForm(EMPTY_FORM);
        setError(null);
    };

    const handleSubmit = (e) => {
        e?.preventDefault();
        const payload = {
            name: form.name.trim(),
            category: form.category,
            color: form.color.trim() || null,
            price: parseFloat(form.price) || 0,
            image: form.image.trim() || null,
        };
        if (form.id) payload.id = form.id;
        if (!payload.name) {
            setError('Give the item a name.');
            return;
        }
        saveMutation.mutate(payload);
    };

    const handleFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const body = new FormData();
        body.append('image', file);
        setUploading(true);
        try {
            const { data } = await axios.post(
                '/api/v1/admin/images/upload',
                body,
                {
                    headers: { 'Content-Type': 'multipart/form-data' },
                }
            );
            setForm((f) => ({ ...f, image: data.url }));
        } catch (err) {
            setError(
                err.response?.data?.message || 'That image did not upload.'
            );
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const handleDelete = async (item) => {
        const ok = await confirm({
            title: `Remove ${item.name}?`,
            message:
                'It leaves the gift page and can no longer be picked by a customer.',
            confirmLabel: 'Remove',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        deleteMutation.mutate(item.id);
    };

    const toggleVisibility = (item) =>
        visibilityMutation.mutate({ id: item.id, is_active: !item.is_active });

    const toggleStock = (id) => {
        const isCurrentlyOutOfStock = outOfStockItems.includes(id);
        toggleStockMutation.mutate({
            id,
            is_out_of_stock: !isCurrentlyOutOfStock,
        });
    };

    const handleExport = () => {
        const rows = [];
        rows.push(['ATTIRE LOUNGE — GIFT INVENTORY']);
        rows.push(['Exported', new Date().toLocaleString()]);
        rows.push([]);
        rows.push(['Section', 'Item', 'Color', 'Price', 'Status']);
        sections.forEach(({ label, items }) => {
            (items || []).forEach((item) => {
                const out = outOfStockItems.includes(item.id);
                rows.push([
                    label,
                    item.name || '',
                    item.color || '',
                    item.price ?? '',
                    out ? 'OUT OF STOCK' : 'IN STOCK',
                ]);
            });
        });
        downloadCSV(
            rows,
            `gift-inventory-${new Date().toISOString().split('T')[0]}.csv`
        );
    };

    const totals = useMemo(() => {
        const all = sections.flatMap((s) => s.items || []);
        return {
            items: all.length,
            out: all.filter((i) => outOfStockItems.includes(i.id)).length,
            hidden: all.filter((i) => i.is_active === false).length,
        };
    }, [sections, outOfStockItems]);

    const categoryOptions = CATEGORIES.map((c) => ({
        value: c.key,
        label: c.label,
    }));

    if (loading || catalogLoading) {
        return (
            <div className="flex justify-center py-32">
                <LumaSpin size="lg" />
            </div>
        );
    }

    const figures = [
        { label: 'Items', value: totals.items },
        { label: 'Out of stock', value: totals.out },
        { label: 'Hidden', value: totals.hidden },
    ];

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Catalogue
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Gift inventory
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {totals.items} items · {totals.out} out of stock
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleExport}
                        className="inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                    >
                        <Download size={13} strokeWidth={1.6} />
                        Export
                    </button>
                    <button
                        type="button"
                        onClick={openAdd}
                        className="inline-flex h-10 items-center gap-2 bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                    >
                        <Plus size={13} strokeWidth={1.8} />
                        Add item
                    </button>
                </div>
            </header>

            <div className="mt-4 space-y-4">
                {notice && (
                    <p
                        className={`border-l-2 bg-secondary px-4 py-3 text-[12.5px] text-foreground ${
                            error ? 'border-l-destructive' : 'border-l-primary'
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

                {sections.map(({ key, label, items }) => (
                    <section key={key} className="border border-border bg-card">
                        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                            <h2 className="text-[12.5px] uppercase tracking-[0.16em] text-foreground">
                                {label}
                            </h2>
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                                {items.length}{' '}
                                {items.length === 1 ? 'item' : 'items'}
                            </span>
                        </div>

                        {items.length === 0 ? (
                            <p className="px-4 py-10 text-center text-[12.5px] text-muted-foreground">
                                Nothing in this section yet. Use Add item.
                            </p>
                        ) : (
                            <div>
                                {items.map((item) => {
                                    const isOutOfStock =
                                        outOfStockItems.includes(item.id);
                                    const isHidden = item.is_active === false;
                                    return (
                                        <div
                                            key={item.id}
                                            className={`flex flex-wrap items-center gap-4 border-b border-border px-4 py-2.5 last:border-0 ${
                                                isHidden ? 'opacity-55' : ''
                                            }`}
                                        >
                                            <div className="h-11 w-11 shrink-0 overflow-hidden border border-border bg-secondary">
                                                {item.image ? (
                                                    <OptimizedImage
                                                        src={item.image}
                                                        alt={item.name}
                                                        containerClassName="h-full w-full"
                                                        className={`h-full w-full object-cover ${
                                                            isOutOfStock
                                                                ? 'grayscale opacity-60'
                                                                : ''
                                                        }`}
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                                        <Package
                                                            size={14}
                                                            strokeWidth={1.5}
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-[13px] text-foreground">
                                                    {item.name}
                                                </p>
                                                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                                                    {item.color || 'No colour'}
                                                    {item.price != null && (
                                                        <span className="tabular-nums">
                                                            {' · $'}
                                                            {Number(item.price)
                                                                .toFixed(2)
                                                                .replace(
                                                                    /\.00$/,
                                                                    ''
                                                                )}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>

                                            <div className="flex w-[104px] shrink-0 items-center gap-1.5">
                                                <span
                                                    className={`h-1.5 w-1.5 shrink-0 ${
                                                        isOutOfStock
                                                            ? 'bg-destructive'
                                                            : 'bg-primary'
                                                    }`}
                                                />
                                                <span className={MICRO}>
                                                    {isOutOfStock
                                                        ? 'Out'
                                                        : 'In stock'}
                                                </span>
                                            </div>

                                            <div className="flex w-[88px] shrink-0 items-center gap-1.5">
                                                <span
                                                    className={`h-1.5 w-1.5 shrink-0 ${
                                                        isHidden
                                                            ? 'bg-muted-foreground'
                                                            : 'bg-primary'
                                                    }`}
                                                />
                                                <span className={MICRO}>
                                                    {isHidden
                                                        ? 'Hidden'
                                                        : 'Live'}
                                                </span>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleStock(item.id)
                                                    }
                                                    className="inline-flex h-8 items-center border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                                >
                                                    {isOutOfStock
                                                        ? 'Back in'
                                                        : 'Mark out'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleVisibility(item)
                                                    }
                                                    disabled={
                                                        visibilityMutation.isPending
                                                    }
                                                    title={
                                                        isHidden
                                                            ? 'Show on storefront'
                                                            : 'Hide from storefront'
                                                    }
                                                    className={ICON_BTN}
                                                >
                                                    {isHidden ? (
                                                        <Eye
                                                            size={12}
                                                            strokeWidth={1.6}
                                                        />
                                                    ) : (
                                                        <EyeOff
                                                            size={12}
                                                            strokeWidth={1.6}
                                                        />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEdit(item, key)
                                                    }
                                                    title="Edit item"
                                                    className={ICON_BTN}
                                                >
                                                    <Pencil
                                                        size={12}
                                                        strokeWidth={1.6}
                                                    />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(item)
                                                    }
                                                    title="Remove item"
                                                    className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                                                >
                                                    <Trash2
                                                        size={12}
                                                        strokeWidth={1.6}
                                                    />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                ))}
            </div>

            <ModernModal
                isOpen={modalOpen}
                onClose={closeModal}
                title={form.id ? 'Edit item' : 'New item'}
                maxWidth="max-w-[560px]"
            >
                <form
                    onSubmit={handleSubmit}
                    className="space-y-[30px] bg-card p-7 sm:p-9"
                >
                    <div className="space-y-[22px]">
                        <Field label="Category">
                            <HouseSelect
                                id="gift-category"
                                ariaLabel="Category"
                                variant="control"
                                value={form.category}
                                onChange={(val) =>
                                    setForm((f) => ({ ...f, category: val }))
                                }
                                options={categoryOptions}
                                placeholder="Pick a category"
                            />
                        </Field>

                        <Field label="Name">
                            <input
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={(e) =>
                                    setForm((f) => ({
                                        ...f,
                                        name: e.target.value,
                                    }))
                                }
                                className={inputBase}
                                placeholder="Hand-rolled silk tie"
                                required
                            />
                        </Field>

                        <div className="grid grid-cols-2 gap-x-[20px]">
                            <Field label="Colour">
                                <input
                                    type="text"
                                    name="color"
                                    value={form.color}
                                    onChange={(e) =>
                                        setForm((f) => ({
                                            ...f,
                                            color: e.target.value,
                                        }))
                                    }
                                    className={inputBase}
                                    placeholder="Brown"
                                />
                            </Field>
                            <Field label="Price">
                                <div className="relative">
                                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[13.5px] text-muted-foreground">
                                        $
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        name="price"
                                        value={form.price}
                                        onChange={(e) =>
                                            setForm((f) => ({
                                                ...f,
                                                price: e.target.value,
                                            }))
                                        }
                                        className={`${inputBase} pl-8 tabular-nums`}
                                        placeholder="69"
                                        required
                                    />
                                </div>
                            </Field>
                        </div>

                        <Field label="Image">
                            <div className="flex items-start gap-3">
                                <div className="h-[72px] w-[72px] shrink-0 overflow-hidden border border-border bg-secondary">
                                    {form.image ? (
                                        <img
                                            src={form.image}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <span className="flex h-full w-full items-center justify-center text-muted-foreground/60">
                                            <Package
                                                size={16}
                                                strokeWidth={1.5}
                                            />
                                        </span>
                                    )}
                                </div>

                                <div className="min-w-0 flex-1 space-y-2">
                                    <input
                                        type="text"
                                        name="image"
                                        value={form.image}
                                        onChange={(e) =>
                                            setForm((f) => ({
                                                ...f,
                                                image: e.target.value,
                                            }))
                                        }
                                        className={`${inputBase} text-[12px]`}
                                        placeholder="Paste an image URL"
                                    />
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                fileRef.current?.click()
                                            }
                                            disabled={uploading}
                                            className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                                        >
                                            <Upload
                                                size={11}
                                                strokeWidth={1.6}
                                            />
                                            {uploading ? 'Uploading' : 'Upload'}
                                        </button>
                                        {form.image && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setForm((f) => ({
                                                        ...f,
                                                        image: '',
                                                    }))
                                                }
                                                className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                            >
                                                <X
                                                    size={11}
                                                    strokeWidth={1.6}
                                                />
                                                Clear
                                            </button>
                                        )}
                                    </div>
                                    <input
                                        ref={fileRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFile}
                                        className="hidden"
                                    />
                                </div>
                            </div>
                        </Field>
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
                            disabled={saveMutation.isPending}
                            className="flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {saveMutation.isPending && <LumaSpin size="sm" />}
                            {form.id ? 'Save' : 'Add item'}
                        </button>
                    </div>
                </form>
            </ModernModal>
        </div>
    );
};

export default InventoryManager;
