import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, RefreshCw, ChevronLeft, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';
import { LumaSpin } from '../../ui/luma-spin';
import HouseSelect from '../../common/HouseSelect';
import { useAdmin } from './AdminContext';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Section, Field, inputBase } from './common/FormPrimitives';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const MAX_PRODUCTS = 10;

const AVAILABILITY = [
    { name: 'In stock', value: 'In Stock' },
    { name: 'Low stock', value: 'Low Stock' },
    { name: 'Out of stock', value: 'Out of Stock' },
];

const SIZES = [
    'XS',
    'S',
    'M',
    'L',
    'XL',
    'XXL',
    '28',
    '30',
    '32',
    '34',
    '36',
    '38',
    '44',
    '46',
    '48',
    '50',
    '52',
    '54',
    '56',
];

const BulkProductEditor = () => {
    const navigate = useNavigate();
    const { setIsEditing } = useAdmin();
    const { confirm } = useConfirm();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [formData, setFormData] = useState({
        base_name: '',
        price: '',
        description: '',
        availability: 'In Stock',
        is_featured: false,
        is_new: true,
        is_visible: true,
        fabric: '',
        silhouette: '',
        details: '',
        sizing: [],
        category_id: '',
        collection_id: '',
        images: [],
    });

    const [categories, setCategories] = useState([]);
    const [collections, setCollections] = useState([]);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        setIsEditing(true);
        return () => setIsEditing(false);
    }, [setIsEditing]);

    const updateField = (key, value) =>
        setFormData((prev) => ({ ...prev, [key]: value }));

    /* ─── Compression ─────────────────────────────────────────────── */
    const compressImage = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');

                    // 2000px keeps enough resolution for the storefront zoom.
                    const MAX_WIDTH = 2000;
                    const MAX_HEIGHT = 2000;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_WIDTH) {
                            height *= MAX_WIDTH / width;
                            width = MAX_WIDTH;
                        }
                    } else {
                        if (height > MAX_HEIGHT) {
                            width *= MAX_HEIGHT / height;
                            height = MAX_HEIGHT;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;

                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(img, 0, 0, width, height);

                    let quality = 0.95;
                    const targetSize = 800 * 1024;

                    const tryCompress = () => {
                        canvas.toBlob(
                            (blob) => {
                                // Never below 0.65, or the JPEG artifacts take over.
                                if (blob.size > targetSize && quality > 0.65) {
                                    quality -= 0.05;
                                    tryCompress();
                                } else {
                                    const compressedFile = new File(
                                        [blob],
                                        file.name.replace(/\.[^/.]+$/, '') +
                                            '.jpg',
                                        {
                                            type: 'image/jpeg',
                                            lastModified: Date.now(),
                                        }
                                    );
                                    resolve(compressedFile);
                                }
                            },
                            'image/jpeg',
                            quality
                        );
                    };

                    tryCompress();
                };
                img.onerror = reject;
            };
            reader.onerror = reject;
        });
    };

    /* ─── Upload ──────────────────────────────────────────────────── */
    const handleMultipleImageUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        if (formData.images.length + files.length > MAX_PRODUCTS) {
            setError(
                `A batch is ten products at most. You have ${MAX_PRODUCTS - formData.images.length} left.`
            );
            return;
        }

        if (!formData.collection_id) {
            const ok = await confirm({
                title: 'No collection picked',
                message:
                    'The photos go to the general assets folder instead. You can still attach them to products.',
                confirmLabel: 'Upload',
                cancelLabel: 'Cancel',
            });
            if (!ok) return;
        }

        setUploading(true);
        const uploadedUrls = [];

        try {
            for (let i = 0; i < files.length; i++) {
                const originalFile = files[i];
                let fileToUpload = originalFile;

                if (
                    originalFile.type.startsWith('image/') &&
                    originalFile.size > 500 * 1024
                ) {
                    try {
                        fileToUpload = await compressImage(originalFile);
                    } catch (err) {
                        console.warn(
                            'Compression failed, using the original',
                            err
                        );
                    }
                }

                const upload = new FormData();
                upload.append('image', fileToUpload);
                if (formData.collection_id)
                    upload.append('collection_id', formData.collection_id);

                const response = await axios.post(
                    '/api/v1/admin/images/upload',
                    upload,
                    {
                        headers: { 'Content-Type': 'multipart/form-data' },
                    }
                );

                if (response.data.url) uploadedUrls.push(response.data.url);
            }

            setFormData((prev) => ({
                ...prev,
                images: [...prev.images, ...uploadedUrls],
            }));
            setError(null);
        } catch (err) {
            console.error(
                'Bulk upload failed at step',
                uploadedUrls.length + 1,
                err.response?.data || err.message
            );
            setError(
                `That batch stopped at photo ${uploadedUrls.length + 1}. ${
                    err.response?.data?.message ||
                    'Check the file and try again.'
                }`
            );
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

    /* ─── Metadata ────────────────────────────────────────────────── */
    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const [catsRes, collsRes] = await Promise.all([
                    axios.get('/api/v1/products/categories'),
                    axios.get('/api/v1/products/collections'),
                ]);

                if (catsRes.data?.success) {
                    setCategories(
                        catsRes.data.data.map((c) =>
                            typeof c === 'object'
                                ? { name: c.name, id: c.id }
                                : { name: c, id: c }
                        )
                    );
                }
                if (collsRes.data?.success) {
                    setCollections(
                        collsRes.data.data.map((c) => ({
                            name: c.name,
                            id: c.id,
                        }))
                    );
                }
            } catch (err) {
                console.error('Failed to fetch metadata:', err);
            }
        };
        fetchMetadata();
    }, []);

    /* ─── Submit ──────────────────────────────────────────────────── */
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.category_id) {
            setError('Pick a category before saving.');
            return;
        }

        if (formData.images.length === 0) {
            setError('Add at least one photo. Each photo becomes one product.');
            return;
        }

        setSaving(true);
        setError(null);
        try {
            const response = await axios.post(
                '/api/v1/admin/products/bulk',
                formData
            );
            if (response.data.success) navigate('/admin/products');
        } catch (err) {
            console.error('Failed to save bulk products:', err);
            setError(
                err.response?.data?.message ||
                    'Could not create the batch. Try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    const toggleSize = (size) => {
        setFormData((prev) => ({
            ...prev,
            sizing: prev.sizing.includes(size)
                ? prev.sizing.filter((s) => s !== size)
                : [...prev.sizing, size],
        }));
    };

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
    const remaining = MAX_PRODUCTS - formData.images.length;

    return (
        <div className="mx-auto max-w-[1180px] px-4 pb-24 font-sans text-foreground sm:px-6">
            <form onSubmit={handleSubmit}>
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
                                    Catalogue · Bulk
                                </p>
                                <h1 className="mt-1 truncate font-serif text-[22px] leading-none text-foreground">
                                    Bulk add
                                </h1>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className="hidden text-[11px] tabular-nums text-muted-foreground sm:block">
                                {formData.images.length} of {MAX_PRODUCTS}{' '}
                                photos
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
                                disabled={
                                    saving || formData.images.length === 0
                                }
                                className="flex h-10 items-center gap-2 bg-primary px-6 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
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
                                {formData.images.length === 0
                                    ? 'Add photos'
                                    : `Save ${formData.images.length} ${
                                          formData.images.length === 1
                                              ? 'product'
                                              : 'products'
                                      }`}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="pb-3">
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
                        </div>
                    )}
                </header>

                <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                    {/* ── Left ─────────────────────────────────────────── */}
                    <div className="space-y-5">
                        <Section
                            title="Batch"
                            subtitle="Shared by every product in it"
                        >
                            <div className="space-y-[22px]">
                                <div className="grid grid-cols-1 gap-x-[20px] gap-y-[22px] sm:grid-cols-2">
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
                                            id="bulk-availability"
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
                                <Field label="Base name">
                                    <input
                                        type="text"
                                        name="base_name"
                                        value={formData.base_name}
                                        onChange={(e) =>
                                            updateField(
                                                'base_name',
                                                e.target.value
                                            )
                                        }
                                        className={inputBase}
                                        placeholder="Ametora"
                                        required
                                    />
                                </Field>
                                <Field label="Description">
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
                                        placeholder="The line that shows under every product in this batch."
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section
                            title="Photography"
                            subtitle={`${formData.images.length} of ${MAX_PRODUCTS} · one photo, one product`}
                        >
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                                {remaining > 0 && (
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
                                            multiple
                                            onChange={handleMultipleImageUpload}
                                        />
                                        <Plus
                                            size={15}
                                            strokeWidth={1.6}
                                            className="mb-1 text-muted-foreground"
                                        />
                                        <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                                            Add photos
                                        </span>
                                    </label>
                                )}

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
                                        <span className="absolute bottom-1 left-1 border border-border bg-card px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.14em] text-foreground">
                                            {idx + 1}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <p className="mt-3 text-[11.5px] text-muted-foreground">
                                {formData.base_name
                                    ? `Named ${formData.base_name}, ${formData.base_name} I, ${formData.base_name} II, and so on.`
                                    : 'Set the base name and the photos are numbered from it.'}{' '}
                                Large photos are resized to 2000px before they
                                upload.
                            </p>
                        </Section>

                        <Section
                            title="Material & craft"
                            subtitle="Shared by every product in it"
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
                            <div className="flex flex-wrap gap-1.5">
                                {SIZES.map((size) => {
                                    const selected =
                                        formData.sizing.includes(size);
                                    return (
                                        <button
                                            key={size}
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
                                })}
                            </div>
                            <p className="mt-3 text-[11.5px] text-muted-foreground">
                                The same sizes are written to every product in
                                the batch.
                            </p>
                        </Section>
                    </div>

                    {/* ── Right ────────────────────────────────────────── */}
                    <div className="space-y-5 lg:sticky lg:top-[92px]">
                        <Section title="Classification">
                            <div className="space-y-[22px]">
                                <Field label="Category">
                                    <HouseSelect
                                        id="bulk-category"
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
                                        id="bulk-collection"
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

                        <div className="border border-border bg-card px-4 py-3.5">
                            <p className={MICRO}>How this works</p>
                            <p className="mt-2 text-[12px] leading-[1.6] text-muted-foreground">
                                Every photo becomes its own product with the
                                details above. The first photo of the batch is
                                the first product. Ten at a time.
                            </p>
                        </div>

                        <div className="border border-border bg-card px-4 py-3.5">
                            <p className={MICRO}>Defaults</p>
                            <p className="mt-2 text-[12px] leading-[1.6] text-muted-foreground">
                                New arrivals, live on the storefront, not
                                featured. Adjust each one afterwards from the
                                library.
                            </p>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default BulkProductEditor;
