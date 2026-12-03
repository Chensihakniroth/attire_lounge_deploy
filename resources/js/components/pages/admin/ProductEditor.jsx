import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    X,
    Check,
    RefreshCw,
    Trash2,
    Plus,
    ImageIcon,
    ChevronLeft,
} from 'lucide-react';
import axios from 'axios';
import { LumaSpin } from '../../ui/luma-spin';
import HouseSelect from '../../common/HouseSelect';
import { useAdmin } from './AdminContext';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Section, Field, CheckRow, inputBase } from './common/FormPrimitives';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';

const AVAILABILITY = [
    { name: 'In stock', value: 'In Stock' },
    { name: 'Low stock', value: 'Low Stock' },
    { name: 'Out of stock', value: 'Out of Stock' },
];

const ALPHA_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'];
const SUIT_SIZES = [
    '44',
    '46',
    '48',
    '50',
    '52',
    '54',
    '56',
    '58',
    '40R',
    '42R',
    '44R',
];
const WAIST_SIZES = ['28', '30', '32', '34', '36', '38'];

/* ═══════════════════════════════════════════════════════════════════════ */
/*  PRODUCT EDITOR                                                        */
/* ═══════════════════════════════════════════════════════════════════════ */
const ProductEditor = ({ isNew = false }) => {
    const { productId } = useParams();
    const navigate = useNavigate();
    const { setIsEditing } = useAdmin();
    const { confirm } = useConfirm();
    const [loading, setLoading] = useState(!isNew);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [product, setProduct] = useState(null);
    const formRef = useRef(null);

    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        price: '',
        description: '',
        availability: 'In Stock',
        is_featured: false,
        is_new: true,
        is_visible: true,
        fabric: '',
        silhouette: '',
        details: '',
        detailed_description: '',
        sizing: [],
        category_id: '',
        collection_id: '',
        images: [],
        meta_title: '',
        meta_description: '',
    });

    const [categories, setCategories] = useState([]);
    const [collections, setCollections] = useState([]);
    const [uploading, setUploading] = useState(false);

    const updateField = (key, value) =>
        setFormData((prev) => ({ ...prev, [key]: value }));

    useEffect(() => {
        setIsEditing(true);
        return () => setIsEditing(false);
    }, [setIsEditing]);

    /* ─── Image Upload ────────────────────────────────────────────── */
    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!formData.collection_id) {
            const proceed = await confirm({
                title: 'No collection picked',
                message:
                    'The photo goes to the general assets folder instead. You can still attach it to a product.',
                confirmLabel: 'Upload',
                cancelLabel: 'Cancel',
            });
            if (!proceed) return;
        }

        setUploading(true);
        const upload = new FormData();
        upload.append('image', file);
        if (formData.collection_id)
            upload.append('collection_id', formData.collection_id);

        try {
            const response = await axios.post(
                '/api/v1/admin/images/upload',
                upload,
                {
                    headers: { 'Content-Type': 'multipart/form-data' },
                }
            );

            if (response.data.url) {
                setFormData((prev) => {
                    const next = { ...prev };
                    next.images = [...prev.images, response.data.url];
                    if (!next.slug && isNew) next.slug = response.data.filename;
                    return next;
                });
            }
        } catch (err) {
            console.error('Upload failed:', err);
            setError('That photo did not upload. Try again.');
        } finally {
            setUploading(false);
        }
    };

    const handleRemoveImage = (indexToRemove) => {
        setFormData((prev) => ({
            ...prev,
            images: prev.images.filter((_, index) => index !== indexToRemove),
        }));
    };

    /* ─── Fetch Metadata ──────────────────────────────────────────── */
    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const [catsRes, collsRes] = await Promise.all([
                    axios.get('/api/v1/products/categories'),
                    axios.get('/api/v1/products/collections'),
                ]);

                if (catsRes.data && catsRes.data.success) {
                    const data = catsRes.data.data || [];
                    setCategories(
                        data.map((c) =>
                            typeof c === 'object'
                                ? { name: c.name, id: c.id }
                                : { name: c, id: c }
                        )
                    );
                }

                if (collsRes.data && collsRes.data.success) {
                    const data = collsRes.data.data || [];
                    setCollections(
                        data.map((c) => ({ name: c.name, id: c.id }))
                    );
                }
            } catch (err) {
                console.error('Failed to fetch metadata:', err);
            }
        };

        fetchMetadata();

        if (!isNew && productId) {
            const fetchProduct = async () => {
                try {
                    const response = await axios.get(
                        `/api/v1/products/${productId}`
                    );
                    if (response.data.success) {
                        const p = response.data.data;
                        setProduct(p);
                        setFormData({
                            name: p.name,
                            slug: p.slug || '',
                            price: p.price,
                            description: p.description || '',
                            availability:
                                p.availability ||
                                (p.in_stock ? 'In Stock' : 'Out of Stock'),
                            is_featured: p.featured,
                            is_new: p.is_new,
                            is_visible: p.is_visible,
                            fabric: p.fabric || '',
                            silhouette: p.silhouette || '',
                            details: p.details || '',
                            detailed_description: p.detailed_description || '',
                            sizing: Array.isArray(p.sizes) ? p.sizes : [],
                            category_id: p.category_id || '',
                            collection_id: p.collection_id || '',
                            images: Array.isArray(p.images) ? p.images : [],
                            meta_title: p.meta_title || '',
                            meta_description: p.meta_description || '',
                        });
                    }
                } catch (err) {
                    console.error('Failed to fetch product:', err);
                    setError('Could not load this product.');
                } finally {
                    setLoading(false);
                }
            };
            fetchProduct();
        }
    }, [productId, isNew]);

    /* ─── Submit ──────────────────────────────────────────────────── */
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.category_id) {
            setError('Pick a category before saving.');
            return;
        }

        setSaving(true);
        setError(null);
        setSuccess(false);
        try {
            const url = isNew
                ? '/api/v1/admin/products'
                : `/api/v1/admin/products/${product.id}`;
            const method = isNew ? 'post' : 'put';
            const response = await axios[method](url, formData);
            if (response.data.success) {
                setSuccess(true);
                setTimeout(() => navigate('/admin/products'), 600);
            }
        } catch (err) {
            console.error('Failed to save product:', err);
            setError(
                err.response?.data?.message || 'Could not save it. Try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    /* ─── Size Toggle ─────────────────────────────────────────────── */
    const toggleSize = (size) => {
        setFormData((prev) => ({
            ...prev,
            sizing: prev.sizing.includes(size)
                ? prev.sizing.filter((s) => s !== size)
                : [...prev.sizing, size],
        }));
    };

    const SizeButton = ({ size }) => {
        const selected = formData.sizing.includes(size);
        return (
            <button
                type="button"
                onClick={() => toggleSize(size)}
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
    };

    if (loading) {
        return (
            <div className="flex justify-center py-32">
                <LumaSpin size="lg" />
            </div>
        );
    }

    const categoryOptions = (Array.isArray(categories) ? categories : []).map(
        (c) => ({
            value: String(c.id),
            label: c.name,
        })
    );
    const collectionOptions = collections.map((c) => ({
        value: String(c.id),
        label: c.name,
    }));
    const availabilityOptions = AVAILABILITY.map((a) => ({
        value: a.value,
        label: a.name,
    }));

    return (
        <div className="mx-auto max-w-[1180px] px-4 pb-24 font-sans text-foreground sm:px-6">
            <form ref={formRef} onSubmit={handleSubmit}>
                <header className="sticky top-0 z-20 -mx-4 border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                            <button
                                type="button"
                                onClick={() => navigate('/admin/products')}
                                title="Back to the library"
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                <ChevronLeft size={14} strokeWidth={1.6} />
                            </button>

                            <div className="min-w-0">
                                <p
                                    className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                                >
                                    {isNew
                                        ? 'Catalogue · New'
                                        : 'Catalogue · Editing'}
                                </p>
                                <h1 className="mt-1 truncate font-serif text-[22px] leading-none text-foreground">
                                    {isNew
                                        ? 'New product'
                                        : formData.name || 'Untitled product'}
                                </h1>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className="hidden items-center gap-1.5 sm:flex">
                                <span
                                    className={`h-1.5 w-1.5 ${
                                        formData.is_visible
                                            ? 'bg-primary'
                                            : 'bg-muted-foreground'
                                    }`}
                                />
                                <span className={MICRO}>
                                    {formData.is_visible ? 'Live' : 'Hidden'}
                                </span>
                            </span>

                            <button
                                type="button"
                                onClick={() => navigate('/admin/products')}
                                className="h-10 border border-border px-4 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="flex h-10 items-center gap-2 bg-primary px-6 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                            >
                                {saving ? (
                                    <RefreshCw
                                        size={13}
                                        className="animate-spin"
                                        strokeWidth={1.6}
                                    />
                                ) : (
                                    <Check size={13} strokeWidth={1.8} />
                                )}
                                {isNew ? 'Create' : 'Save'}
                            </button>
                        </div>
                    </div>

                    {(error || success) && (
                        <div className="pb-3">
                            {error && (
                                <div className="flex items-start gap-3 border-l-2 border-l-destructive bg-secondary px-4 py-2.5">
                                    <p className="flex-1 text-[12.5px] text-foreground">
                                        {error}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setError(null)}
                                        aria-label="Dismiss"
                                        className="text-muted-foreground hover:text-foreground"
                                    >
                                        <X size={13} strokeWidth={1.6} />
                                    </button>
                                </div>
                            )}
                            {success && (
                                <p className="border-l-2 border-l-primary bg-secondary px-4 py-2.5 text-[12.5px] text-foreground">
                                    Saved. Back to the library…
                                </p>
                            )}
                        </div>
                    )}
                </header>

                <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                    {/* ── Left ─────────────────────────────────────────── */}
                    <div className="space-y-5">
                        <Section title="Identity" subtitle="Name, slug, price">
                            <div className="grid grid-cols-1 gap-x-[20px] gap-y-[22px] sm:grid-cols-2">
                                <Field label="Name">
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={(e) =>
                                            updateField('name', e.target.value)
                                        }
                                        className={inputBase}
                                        placeholder="Textured knit cardigan"
                                        required
                                    />
                                </Field>
                                <Field label="Slug">
                                    <input
                                        type="text"
                                        name="slug"
                                        value={formData.slug}
                                        onChange={(e) =>
                                            updateField('slug', e.target.value)
                                        }
                                        className={`${inputBase} font-mono`}
                                        placeholder="textured-knit-cardigan"
                                        required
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
                                            name="price"
                                            value={formData.price}
                                            onChange={(e) =>
                                                updateField(
                                                    'price',
                                                    e.target.value
                                                )
                                            }
                                            className={`${inputBase} pl-8 tabular-nums`}
                                            placeholder="0.00"
                                            required
                                        />
                                    </div>
                                </Field>
                                <Field label="Availability">
                                    <HouseSelect
                                        id="product-availability"
                                        ariaLabel="Availability"
                                        variant="control"
                                        value={formData.availability}
                                        onChange={(val) =>
                                            updateField('availability', val)
                                        }
                                        options={availabilityOptions}
                                        placeholder="Pick availability"
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section
                            title="Description"
                            subtitle="The short line and the long one"
                        >
                            <div className="space-y-[22px]">
                                <Field label="Summary">
                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={(e) =>
                                            updateField(
                                                'description',
                                                e.target.value
                                            )
                                        }
                                        rows={4}
                                        className={`${inputBase} resize-none leading-[1.6]`}
                                        placeholder="Soft merino, dropped shoulder, horn buttons."
                                    />
                                </Field>
                                <Field label="Full description">
                                    <textarea
                                        name="detailed_description"
                                        value={formData.detailed_description}
                                        onChange={(e) =>
                                            updateField(
                                                'detailed_description',
                                                e.target.value
                                            )
                                        }
                                        rows={6}
                                        className={`${inputBase} resize-none leading-[1.6]`}
                                        placeholder="The longer copy that sits under the photos on the product page."
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section
                            title="Photography"
                            subtitle={`${formData.images.length} ${
                                formData.images.length === 1
                                    ? 'image'
                                    : 'images'
                            }`}
                        >
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                                <label
                                    className={`flex aspect-square cursor-pointer flex-col items-center justify-center border border-dashed border-border transition-colors duration-150 hover:border-foreground/30 ${
                                        uploading
                                            ? 'pointer-events-none opacity-50'
                                            : ''
                                    }`}
                                >
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleImageUpload}
                                    />
                                    <Plus
                                        size={15}
                                        strokeWidth={1.6}
                                        className="mb-1 text-muted-foreground"
                                    />
                                    <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                                        Add
                                    </span>
                                </label>

                                {uploading && (
                                    <div className="flex aspect-square flex-col items-center justify-center gap-1.5 border border-border bg-secondary">
                                        <LumaSpin size="sm" />
                                        <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                                            Uploading
                                        </span>
                                    </div>
                                )}

                                {formData.images.map((url, idx) => (
                                    <div
                                        key={`${url}-${idx}`}
                                        className="group relative aspect-square overflow-hidden border border-border"
                                    >
                                        <img
                                            src={url}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemoveImage(idx)
                                            }
                                            title="Remove this photo"
                                            aria-label="Remove this photo"
                                            className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center border border-border bg-card text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                                        >
                                            <Trash2
                                                size={11}
                                                strokeWidth={1.6}
                                            />
                                        </button>
                                        {idx === 0 && (
                                            <span className="absolute bottom-1 left-1 bg-primary px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.14em] text-primary-foreground">
                                                Cover
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {formData.images.length === 0 && !uploading && (
                                <p className="mt-3 text-[11.5px] text-muted-foreground">
                                    The first photo becomes the cover in the
                                    library and the grid.
                                </p>
                            )}
                        </Section>

                        <Section
                            title="Material & craft"
                            subtitle="Fabric, cut, finish"
                        >
                            <div className="grid grid-cols-1 gap-x-[20px] gap-y-[22px] sm:grid-cols-3">
                                <Field label="Fabric">
                                    <input
                                        type="text"
                                        name="fabric"
                                        value={formData.fabric}
                                        onChange={(e) =>
                                            updateField(
                                                'fabric',
                                                e.target.value
                                            )
                                        }
                                        className={inputBase}
                                        placeholder="Merino wool"
                                    />
                                </Field>
                                <Field label="Silhouette">
                                    <input
                                        type="text"
                                        name="silhouette"
                                        value={formData.silhouette}
                                        onChange={(e) =>
                                            updateField(
                                                'silhouette',
                                                e.target.value
                                            )
                                        }
                                        className={inputBase}
                                        placeholder="Relaxed"
                                    />
                                </Field>
                                <Field label="Details">
                                    <input
                                        type="text"
                                        name="details"
                                        value={formData.details}
                                        onChange={(e) =>
                                            updateField(
                                                'details',
                                                e.target.value
                                            )
                                        }
                                        className={inputBase}
                                        placeholder="Horn buttons"
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section
                            title="Sizing"
                            subtitle={`${formData.sizing.length} selected`}
                        >
                            <div className="space-y-4">
                                {[
                                    { label: 'Alpha', sizes: ALPHA_SIZES },
                                    {
                                        label: 'Suits and jackets',
                                        sizes: SUIT_SIZES,
                                    },
                                    {
                                        label: 'Trousers and waist',
                                        sizes: WAIST_SIZES,
                                    },
                                ].map((group) => (
                                    <div
                                        key={group.label}
                                        className="flex flex-col gap-2"
                                    >
                                        <p className="text-[11px] text-muted-foreground">
                                            {group.label}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {group.sizes.map((s) => (
                                                <SizeButton key={s} size={s} />
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Section>

                        <Section
                            title="Search"
                            subtitle="How it reads in a result"
                        >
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
                                            updateField(
                                                'meta_title',
                                                e.target.value
                                            )
                                        }
                                        placeholder={
                                            formData.name ||
                                            'Defaults to the product name'
                                        }
                                        className={inputBase}
                                    />
                                </Field>
                                <Field
                                    label="Meta description"
                                    charCount={formData.meta_description.length}
                                    maxChars={160}
                                >
                                    <textarea
                                        name="meta_description"
                                        value={formData.meta_description}
                                        onChange={(e) =>
                                            updateField(
                                                'meta_description',
                                                e.target.value
                                            )
                                        }
                                        rows={2}
                                        className={`${inputBase} resize-none leading-[1.6]`}
                                        placeholder="One line describing the piece."
                                    />
                                </Field>

                                <div className="border border-border bg-secondary/40 p-4">
                                    <p className={`${MICRO} mb-2`}>
                                        Search preview
                                    </p>
                                    <p className="truncate text-[14px] text-primary">
                                        {formData.meta_title ||
                                            formData.name ||
                                            'Product name'}{' '}
                                        | Attire Lounge
                                    </p>
                                    <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted-foreground">
                                        attirelounge.com/product/
                                        {formData.slug || 'product'}
                                    </p>
                                    <p className="mt-1 line-clamp-2 text-[12px] leading-[1.5] text-muted-foreground">
                                        {formData.meta_description ||
                                            formData.description ||
                                            'The line that shows under the title.'}
                                    </p>
                                </div>
                            </div>
                        </Section>
                    </div>

                    {/* ── Right ────────────────────────────────────────── */}
                    <div className="space-y-5 lg:sticky lg:top-[92px]">
                        <Section title="Classification">
                            <div className="space-y-[22px]">
                                <Field label="Category">
                                    <HouseSelect
                                        id="product-category"
                                        ariaLabel="Category"
                                        variant="control"
                                        value={String(
                                            formData.category_id || ''
                                        )}
                                        onChange={(val) =>
                                            updateField('category_id', val)
                                        }
                                        options={categoryOptions}
                                        placeholder="Pick a category"
                                    />
                                </Field>
                                <Field label="Collection">
                                    <HouseSelect
                                        id="product-collection"
                                        ariaLabel="Collection"
                                        variant="control"
                                        value={String(
                                            formData.collection_id || ''
                                        )}
                                        onChange={(val) =>
                                            updateField('collection_id', val)
                                        }
                                        options={collectionOptions}
                                        placeholder="Pick a collection"
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section title="Flags">
                            <div className="divide-y divide-border">
                                <CheckRow
                                    label="Featured"
                                    checked={formData.is_featured}
                                    onChange={() =>
                                        updateField(
                                            'is_featured',
                                            !formData.is_featured
                                        )
                                    }
                                    hint="Sits at the top of the storefront grid."
                                />
                                <div className="pt-2">
                                    <CheckRow
                                        label="New arrival"
                                        checked={formData.is_new}
                                        onChange={() =>
                                            updateField(
                                                'is_new',
                                                !formData.is_new
                                            )
                                        }
                                        hint="Marks it in the new-in rail."
                                    />
                                </div>
                            </div>
                        </Section>

                        <Section title="Visibility">
                            <CheckRow
                                label="Live on the storefront"
                                checked={formData.is_visible}
                                onChange={() =>
                                    updateField(
                                        'is_visible',
                                        !formData.is_visible
                                    )
                                }
                                hint={
                                    formData.is_visible
                                        ? 'Customers can find and buy it.'
                                        : 'Hidden. Only staff see it in the library.'
                                }
                            />
                        </Section>

                        {!isNew && product && (
                            <div className="border border-border bg-card px-4 py-3">
                                <p className={MICRO}>Product</p>
                                <p className="mt-1.5 font-mono text-[11.5px] text-muted-foreground">
                                    #{product.id} · {formData.slug}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </form>
        </div>
    );
};

export default ProductEditor;
