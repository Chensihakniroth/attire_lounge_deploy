import React, {
    useState,
    useEffect,
    useMemo,
    useRef,
    useCallback,
} from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '@/components/ui/confirm-dialog';
import axios from 'axios';
import {
    X,
    Plus,
    Trash2,
    Hash,
    DollarSign,
    Layers,
    Check,
    ChevronLeft,
    ChevronRight,
    Search,
    Package,
    Download,
    Upload,
    Tag,
    Command,
    AlertCircle,
    Keyboard,
    Save,
    Box,
    Eye,
    FolderPlus,
    Loader2,
    Printer,
    Footprints,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/helpers/format';
import { useAdmin } from './AdminContext';
import {
    Section,
    Field,
    inputBase,
    SidebarSection,
} from './common/FormPrimitives';
import BespokeSelect from './pos/BespokeSelect';
import QuickEditCell from './pos/QuickEditCell';
import BarcodePrintModal from './pos/BarcodePrintModal';
import RowCheckbox from '../../common/RowCheckbox';

/* ─── Category Icons Map ──────────────────────────────────── */
const CATEGORY_ICONS = {
    Loafers: Footprints,
    Slippers: Footprints,
    Formal: Footprints,
    Boots: Footprints,
    Sneakers: Footprints,
    Accessories: Footprints,
    'Shoe Care': Footprints,
};
const getCatIcon = (cat) => CATEGORY_ICONS[cat] || Footprints;

/* ─── Category Color Map ──────────────────────────────────── */
const CATEGORY_COLORS = {
    default: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
};
const getCategoryColor = () => CATEGORY_COLORS.default;
const ProductRow = React.memo(
    ({
        product,
        isSelected,
        isFocused,
        quickEditField,
        onToggleSelect,
        onFocus,
        onEdit,
        onDelete,
        onQuickEdit,
        onUpdateField,
        formatPrice,
        performanceMode,
    }) => {
        const p = product;
        const CatIcon = getCatIcon(p.category);
        const colorScheme = getCategoryColor(p.category);
        return (
            <React.Fragment>
                <tr
                    key={p.id}
                    id={`row-${p.id}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        onFocus(isFocused ? null : p.id);
                    }}
                    onDoubleClick={(e) => {
                        e.stopPropagation();
                        onEdit(p);
                    }}
                    className={`group cursor-pointer border-b border-border ${isSelected ? 'bg-primary/5' : 'hover:bg-secondary '} ${isFocused ? 'bg-secondary' : ''}`}
                >
                    <td className="px-4 py-3 text-center relative">
                        {isFocused && (
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                        )}
                        <RowCheckbox
                            checked={isSelected}
                            onToggle={() => onToggleSelect(p.id)}
                            label={`Select ${p.name || p.sku || 'product'}`}
                        />
                    </td>
                    <td className="px-4 py-3 text-center border-l-2 border-border">
                        <div className="flex items-center justify-center gap-2">
                            <div
                                className={`w-2 h-2 ${!p.is_active ? 'bg-muted-foreground' : p.stock_qty > 0 || p.is_service ? 'bg-secondary ' : 'bg-secondary '}`}
                            />
                        </div>
                    </td>
                    <td className="px-5 py-3 font-mono font-medium tracking-tighter text-primary uppercase text-[12px] border-l-2 border-border text-center">
                        {p.sku || '—'}
                    </td>
                    <td className="px-6 py-3 border-l-2 border-border overflow-hidden">
                        <div className="flex items-center gap-2 leading-tight truncate">
                            <span className="font-medium text-foreground uppercase tracking-wider group-hover:text-primary transition-colors text-[14px] truncate">
                                {p.name}
                            </span>
                            {Array.isArray(p.parsed_attributes) &&
                            p.parsed_attributes.length > 0 ? (
                                p.parsed_attributes.map((attr, idx) => {
                                    const isSize =
                                        attr.key?.toUpperCase() === 'SIZE';
                                    return (
                                        <span
                                            key={idx}
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${isSize ? 'bg-secondary text-destructive border border-destructive/40' : attr.color ? '' : 'bg-secondary text-muted-foreground '}`}
                                            style={
                                                attr.color
                                                    ? {
                                                          backgroundColor:
                                                              attr.color + '20',
                                                          borderColor:
                                                              attr.color,
                                                          color: attr.color,
                                                      }
                                                    : {}
                                            }
                                        >
                                            {attr.color && (
                                                <div
                                                    className="w-2 h-2"
                                                    style={{
                                                        backgroundColor:
                                                            attr.color,
                                                    }}
                                                />
                                            )}
                                            {attr.value}
                                        </span>
                                    );
                                })
                            ) : p.variant ? (
                                <span className="inline-flex items-center px-2 py-0.5 bg-secondary text-muted-foreground text-[9px] font-medium uppercase tracking-[0.14em] border border-border">
                                    {p.variant}
                                </span>
                            ) : null}
                        </div>
                    </td>
                    <td className="px-5 py-3 border-l-2 border-border text-center">
                        <span
                            className={`inline-block max-w-[100px] truncate px-2 py-0.5 ${colorScheme.bg} text-[9px] font-medium ${colorScheme.text} uppercase tracking-[0.2em] border ${colorScheme.border} whitespace-nowrap`}
                            title={p.category}
                        >
                            {p.category}
                        </span>
                    </td>
                    <td
                        className={`px-6 py-3 text-right font-mono font-medium relative text-[20px] border-l-2 border-border ${p.stock_qty <= (p.min_stock || 5) ? 'text-destructive' : 'text-foreground'}`}
                    >
                        {isFocused && quickEditField === 'stock' ? (
                            <QuickEditCell
                                value={p.stock_qty}
                                onSave={(val) =>
                                    onUpdateField(p.id, { stock_qty: val })
                                }
                                onClose={() => onQuickEdit(null)}
                            />
                        ) : (
                            <div className="flex items-center justify-end gap-1">
                                <span className="drop-">
                                    {p.is_service ? '∞' : p.stock_qty}
                                </span>
                                {!p.is_service && (
                                    <Box size={14} className="opacity-60" />
                                )}
                            </div>
                        )}
                    </td>
                    <td className="px-8 py-3 text-center font-mono font-medium text-foreground text-[16px] relative border-l-2 border-border">
                        {isFocused && quickEditField === 'price' ? (
                            <QuickEditCell
                                value={p.price}
                                prefix="$"
                                onSave={(val) =>
                                    onUpdateField(p.id, { price: val })
                                }
                                onClose={() => onQuickEdit(null)}
                            />
                        ) : (
                            formatPrice(p.price)
                        )}
                    </td>
                </tr>
            </React.Fragment>
        );
    }
);
const ProductsPage = () => {
    const queryClient = useQueryClient();
    const { performanceMode, activeOutlet, apiStats } = useAdmin();
    const [view, setView] = useState('list'); // 'list' | 'form'

    // Browser History Integration for Back Button
    useEffect(() => {
        const handlePopState = (event) => {
            if (event.state && event.state.view) {
                setView(event.state.view);
            } else {
                setView('list');
            }
        };

        window.addEventListener('popstate', handlePopState);
        // Push initial state
        if (!window.history.state || !window.history.state.view) {
            window.history.replaceState({ view: 'list' }, '');
        }

        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const navigateToView = useCallback((newView) => {
        setView(newView);
        if (window.history.state?.view !== newView) {
            window.history.pushState({ view: newView }, '');
        }
    }, []);

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        const fd = new FormData();
        fd.append('image', file);
        try {
            const response = await axios.post(
                '/api/v1/admin/images/upload',
                fd,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );
            setFormData((prev) => ({ ...prev, image_path: response.data.url }));
        } catch (err) {
            setToast({ type: 'error', message: 'Failed to upload image' });
        } finally {
            setUploading(false);
        }
    };

    const [selectedProductsMap, setSelectedProductsMap] = useState(new Map());
    const selectedIds = useMemo(
        () => new Set(selectedProductsMap.keys()),
        [selectedProductsMap]
    );
    const [focusedId, setFocusedId] = useState(null);
    const [quickEditField, setQuickEditField] = useState(null); // 'price' | 'stock' | null
    const [isSaving, setIsSaving] = useState(false);
    const [barcodePrintProducts, setBarcodePrintProducts] = useState([]);
    const [currentGroupPage, setCurrentGroupPage] = useState(1);
    const pageSize = 1000; // fetch all products — group pagination happens client-side
    const itemsPerGroupPage = 20;

    // Sidebar Filter States
    const [filters, setFilters] = useState({
        code: '',
        nameBarcode: '',
        attribute: '',
        group: 'ALL GROUPS',
        stockStatus: 'all', // 'all' | 'in' | 'out' | 'low'
    });

    // Local State for text inputs (prevents rapid keystrokes from re-rendering the whole table)
    const [localFilters, setLocalFilters] = useState({
        code: '',
        nameBarcode: '',
        attribute: '',
    });

    // Form State
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        sku: '',
        name: '',
        price: '',
        stock_qty: '',
        category: '',
        is_service: false,
        barcode: '',
        status: 'available',
        min_stock: '0',
        max_stock: '99999',
        watch_threshold: false,
        variant: '',
        attributes: [],
        image_path: '',
        is_active: true,
    });
    const [isCreatingGroup, setIsCreatingGroup] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [uploading, setUploading] = useState(false);
    const [toast, setToast] = useState(null);
    const { confirm } = useConfirm();

    // Auto-dismiss toasts
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(timer);
    }, [toast]);

    // --- Bulk Matrix State ---
    const [matrixConfig, setMatrixConfig] = useState({
        primaryKey: 'COLOR',
        primaryValues: '',
        secondaryKey: 'SIZE',
        secondaryValues: '',
    });
    const [matrixData, setMatrixData] = useState({}); // { "COLOR_VAL-SIZE_VAL": qty }
    const [bulkEditExistingMap, setBulkEditExistingMap] = useState({}); // { "COLOR-SIZE": productId } — tracks existing products during bulk edit

    // --- Debounced Filters for API ---
    const [debouncedFilters, setDebouncedFilters] = useState(filters);

    // Sync local text inputs to main filters after user stops typing
    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters((prev) => ({
                ...prev,
                code: localFilters.code,
                nameBarcode: localFilters.nameBarcode,
                attribute: localFilters.attribute,
            }));
        }, 400); // 400ms debounce for typing
        return () => clearTimeout(timer);
    }, [localFilters]);

    // When main filters change, trigger API fetch
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedFilters(filters);
            setCurrentGroupPage(1);
        }, 150); // Fast debounce for dropdown clicks
        return () => clearTimeout(timer);
    }, [filters]);

    // --- Data Fetching ---
    const {
        data: productsData,
        isLoading,
        isError,
        error,
    } = useQuery({
        queryKey: [
            'admin-shoes',
            activeOutlet,
            debouncedFilters.nameBarcode,
            debouncedFilters.code,
            debouncedFilters.attribute,
            debouncedFilters.group,
        ],
        retry: 1,
        staleTime: 2 * 60 * 1000,
        queryFn: async () => {
            const { data } = await axios.get('/api/v1/admin/pos/products', {
                params: {
                    type: 'all',
                    name: debouncedFilters.nameBarcode,
                    code: debouncedFilters.code,
                    attribute: debouncedFilters.attribute,
                    category:
                        debouncedFilters.group !== 'ALL GROUPS'
                            ? debouncedFilters.group
                            : '',
                    per_page: pageSize,
                },
            });
            return data;
        },
    });

    // --- Metric Calculations ---
    const metrics = useMemo(() => {
        const data = productsData?.data || [];
        const totalValue = data.reduce(
            (acc, p) => acc + parseFloat(p.price || 0) * (p.stock_qty || 0),
            0
        );
        const criticalCount = data.filter(
            (p) => p.stock_qty <= (p.min_stock || 5)
        ).length;
        return {
            totalValue,
            criticalCount,
            totalSkus:
                productsData?.total ?? apiStats?.pos_products ?? data.length,
        };
    }, [productsData, apiStats]);

    const products = useMemo(() => {
        let list = productsData?.data || [];

        // Apply Stock Status Filter
        if (filters.stockStatus === 'in') {
            list = list.filter((p) => (p.stock_qty || 0) > 0);
        } else if (filters.stockStatus === 'out') {
            list = list.filter((p) => (p.stock_qty || 0) <= 0);
        } else if (filters.stockStatus === 'low') {
            list = list.filter(
                (p) =>
                    (p.stock_qty || 0) > 0 &&
                    (p.stock_qty || 0) <= (p.min_stock || 5)
            );
        }

        return list;
    }, [productsData, filters.stockStatus]);

    const groupedProducts = useMemo(() => {
        const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
        const groups = {};

        products.forEach((p) => {
            const baseName = (p.name || '').trim().toUpperCase();
            if (!groups[baseName]) {
                groups[baseName] = { name: baseName, items: [] };
            }
            groups[baseName].items.push(p);
        });

        // Pre-compute sort keys ONCE per item instead of inside the comparator (O(n log n) -> O(n))
        Object.values(groups).forEach((group) => {
            const keyed = group.items.map((p) => {
                const attrs = Array.isArray(p.parsed_attributes)
                    ? p.parsed_attributes
                    : [];
                const color =
                    attrs
                        .find((a) => a.key?.toUpperCase() === 'COLOR')
                        ?.value?.toUpperCase() || '';
                const size =
                    attrs
                        .find((a) => a.key?.toUpperCase() === 'SIZE')
                        ?.value?.toUpperCase() || '';
                const sizeIdx = SIZE_ORDER.indexOf(size);
                const sizeNum = parseInt(size);
                return { p, color, size, sizeIdx, sizeNum };
            });

            keyed.sort((a, b) => {
                if (a.color !== b.color) return a.color.localeCompare(b.color);
                if (a.sizeIdx !== -1 && b.sizeIdx !== -1)
                    return a.sizeIdx - b.sizeIdx;
                if (a.sizeIdx !== -1) return -1;
                if (b.sizeIdx !== -1) return 1;
                if (!isNaN(a.sizeNum) && !isNaN(b.sizeNum))
                    return a.sizeNum - b.sizeNum;
                return a.size.localeCompare(b.size);
            });

            group.items = keyed.map((k) => k.p);
        });

        return Object.values(groups).sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }, [products]);

    const paginatedGroups = useMemo(() => {
        const start = (currentGroupPage - 1) * itemsPerGroupPage;
        return groupedProducts.slice(start, start + itemsPerGroupPage);
    }, [groupedProducts, currentGroupPage]);

    const totalGroupPages = Math.max(
        1,
        Math.ceil(groupedProducts.length / itemsPerGroupPage)
    );

    const groupPageRange = useMemo(() => {
        const range = [];
        const maxVisible = 5;
        let start = Math.max(1, currentGroupPage - Math.floor(maxVisible / 2));
        let end = Math.min(totalGroupPages, start + maxVisible - 1);
        if (end - start + 1 < maxVisible)
            start = Math.max(1, end - maxVisible + 1);
        for (let i = start; i <= end; i++) range.push(i);
        return range;
    }, [currentGroupPage, totalGroupPages]);

    const categories = useMemo(() => {
        // Data-driven: show the outlet's ACTUAL categories so the dropdown
        // reflects real data (e.g. Nile's style-based cats: PENNY, TASSEL, …)
        // instead of a hardcoded shoe list that doesn't match every outlet
        // (and would inject dead/empty options for outlets like nile).
        const unique = Array.from(
            new Set(products.map((p) => p.category).filter(Boolean))
        );
        return ['ALL GROUPS', ...unique.sort()];
    }, [products]);

    const selectedProducts = useMemo(
        () => Array.from(selectedProductsMap.values()),
        [selectedProductsMap]
    );

    // --- Mutations ---
    const mutation = useMutation({
        mutationFn: (data) => {
            if (editingProduct)
                return axios.put(
                    `/api/v1/admin/pos/products/${editingProduct.id}`,
                    data
                );
            return axios.post('/api/v1/admin/pos/products', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-shoes'] });
            setView('list');
            setIsSaving(false);
            setToast({ type: 'success', message: 'Shoe saved successfully!' });
        },
        onError: (err) => {
            setIsSaving(false);
            const errors = err.response?.data?.errors;
            let detail = '';
            if (errors)
                detail =
                    ': ' +
                    Object.values(errors)
                        .map((e) => e.join(', '))
                        .join(' | ');
            setToast({
                type: 'error',
                message:
                    (err.response?.data?.message || 'Failed to save shoe.') +
                    detail,
            });
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) =>
            axios.put(`/api/v1/admin/pos/products/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-shoes'] });
            setQuickEditField(null);
        },
        onError: (err) => {
            setToast({
                type: 'error',
                message:
                    err.response?.data?.message || 'Failed to save change.',
            });
        },
    });

    const handleUpdateField = useCallback(
        (id, data) => updateMutation.mutate({ id, data }),
        [updateMutation]
    );

    const bulkUpdateMutation = useMutation({
        mutationFn: (data) =>
            axios.post('/api/v1/admin/pos/products/bulk-update', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-shoes'] });
            setSelectedProductsMap(new Map());
            setBulkEditExistingMap({});
            setIsSaving(false);
            navigateToView('list');
            setToast({ type: 'success', message: 'Bulk update completed.' });
        },
        onError: (err) => {
            setIsSaving(false);
            setToast({
                type: 'error',
                message:
                    err.response?.data?.message || 'Failed to update products.',
            });
        },
    });

    const bulkArchiveMutation = useMutation({
        mutationFn: (data) =>
            axios.post('/api/v1/admin/pos/products/bulk-deactivate', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-shoes'] });
            setSelectedProductsMap(new Map());
            setToast({ type: 'success', message: 'Products deactivated.' });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => axios.delete(`/api/v1/admin/pos/products/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-shoes'] });
            setToast({
                type: 'success',
                message: 'Shoe deleted successfully!',
            });
            if (view === 'form') navigateToView('list');
        },
        onError: (err) => {
            setToast({
                type: 'error',
                message:
                    err.response?.data?.message || 'Failed to delete shoe.',
            });
        },
    });

    const bulkStoreMutation = useMutation({
        mutationFn: (data) =>
            axios.post('/api/v1/admin/pos/products/bulk', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-shoes'] });
            setView('list');
            setIsSaving(false);
            setToast({
                type: 'success',
                message: 'Products created successfully!',
            });
        },
        onError: (err) => {
            setIsSaving(false);
            setToast({
                type: 'error',
                message:
                    err.response?.data?.message ||
                    'Failed to save bulk products.',
            });
        },
    });

    // --- Keyboard Navigation ---
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Focus Name/Barcode filter with '/'
            if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
                e.preventDefault();
                document.getElementById('filter-name')?.focus();
            }

            // Command Palette / Bulk Action
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                if (selectedIds.size > 0) handleBulkEditClick();
            }

            // Selection & Navigation (List View Only)
            if (view === 'list') {
                if (e.key === 'ArrowDown') {
                    // Only navigate if not typing in an input
                    if (
                        document.activeElement.tagName === 'INPUT' ||
                        document.activeElement.tagName === 'TEXTAREA'
                    )
                        return;
                    e.preventDefault();
                    setFocusedId((prev) => {
                        const idx = products.findIndex((p) => p.id === prev);
                        if (idx === -1) return products[0]?.id;
                        return products[Math.min(idx + 1, products.length - 1)]
                            ?.id;
                    });
                }
                if (e.key === 'ArrowUp') {
                    // Only navigate if not typing in an input
                    if (
                        document.activeElement.tagName === 'INPUT' ||
                        document.activeElement.tagName === 'TEXTAREA'
                    )
                        return;
                    e.preventDefault();
                    setFocusedId((prev) => {
                        const idx = products.findIndex((p) => p.id === prev);
                        if (idx <= 0) return products[0]?.id;
                        return products[idx - 1]?.id;
                    });
                }
                if (e.key === ' ') {
                    if (document.activeElement.tagName !== 'INPUT') {
                        e.preventDefault();
                        if (focusedId) toggleSelect(focusedId);
                    }
                }
                if (e.key.toLowerCase() === 'e') {
                    if (
                        focusedId &&
                        document.activeElement.tagName !== 'INPUT'
                    ) {
                        e.preventDefault();
                        setQuickEditField('price');
                    }
                }
                if (e.key.toLowerCase() === 's') {
                    if (
                        focusedId &&
                        document.activeElement.tagName !== 'INPUT'
                    ) {
                        e.preventDefault();
                        setQuickEditField('stock');
                    }
                }
                if (e.key === 'Enter') {
                    if (
                        focusedId &&
                        document.activeElement.tagName !== 'INPUT'
                    ) {
                        const p = products.find((p) => p.id === focusedId);
                        if (p) handleEditClick(p);
                    }
                }
                if (e.key === 'Escape') {
                    if (document.activeElement.tagName === 'INPUT') {
                        document.activeElement.blur();
                    } else {
                        setSelectedProductsMap(new Map());
                        // Clear both local (visual) and debounced filters
                        setLocalFilters({
                            code: '',
                            nameBarcode: '',
                            attribute: '',
                        });
                        setFilters((prev) => ({
                            ...prev,
                            nameBarcode: '',
                            code: '',
                            attribute: '',
                        }));
                    }
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [view, focusedId, selectedIds, products, filters]);

    // Scroll focused row into view
    useEffect(() => {
        if (focusedId) {
            const el = document.getElementById(`row-${focusedId}`);
            el?.scrollIntoView({
                behavior: performanceMode ? 'auto' : 'smooth',
                block: 'nearest',
            });
        }
    }, [focusedId]);

    // --- Handlers ---
    const toggleSelect = useCallback(
        (id) => {
            setSelectedProductsMap((prev) => {
                const next = new Map(prev);
                if (next.has(id)) {
                    next.delete(id);
                } else {
                    const product = products.find((p) => p.id === id);
                    if (product) next.set(id, product);
                }
                return next;
            });
        },
        [products]
    );

    const handleSelectAll = (e) => {
        const allCurrentSelected =
            products.length > 0 &&
            products.every((p) => selectedProductsMap.has(p.id));
        setSelectedProductsMap((prev) => {
            const next = new Map(prev);
            if (allCurrentSelected) {
                products.forEach((p) => next.delete(p.id));
            } else {
                products.forEach((p) => next.set(p.id, p));
            }
            return next;
        });
    };

    const handleBulkEditClick = () => {
        if (selectedIds.size === 0) return;

        const selectedProds = products.filter((p) => selectedIds.has(p.id));
        if (selectedProds.length === 0) return;

        const firstProductName = (selectedProds[0].name || '')
            .trim()
            .toUpperCase();
        const allSameGroup = selectedProds.every(
            (p) => (p.name || '').trim().toUpperCase() === firstProductName
        );

        if (allSameGroup && selectedProds.length > 1) {
            // Use the existing Add Shoe form with pre-loaded data
            setEditingProduct(null);
            setFormData({
                sku: selectedProds[0].sku?.substring(0, 5) || '',
                name: firstProductName,
                price: '',
                stock_qty: '',
                category: selectedProds[0].category || '',
                is_service: false,
                barcode: '',
                status: 'available',
                min_stock: '0',
                max_stock: '99999',
                watch_threshold: false,
                variant: '',
                attributes: [],
                is_active: true,
            });

            // Extract attribute dimensions from selected products
            const primaryAttrs = new Set();
            const secondaryAttrs = new Set();
            const editData = {};
            const existingProductMap = {};

            let foundPrimaryKey = null;
            let foundSecondaryKey = null;

            selectedProds.forEach((p) => {
                let primary = '';
                let secondary = '';

                if (
                    Array.isArray(p.parsed_attributes) &&
                    p.parsed_attributes.length > 0
                ) {
                    // Extract from explicit attributes if available
                    if (p.parsed_attributes[0]) {
                        primary = (p.parsed_attributes[0].value || '')
                            .trim()
                            .toUpperCase();
                        if (!foundPrimaryKey && p.parsed_attributes[0].key)
                            foundPrimaryKey =
                                p.parsed_attributes[0].key.toUpperCase();
                    }
                    if (p.parsed_attributes[1]) {
                        secondary = (p.parsed_attributes[1].value || '')
                            .trim()
                            .toUpperCase();
                        if (!foundSecondaryKey && p.parsed_attributes[1].key)
                            foundSecondaryKey =
                                p.parsed_attributes[1].key.toUpperCase();
                    }
                } else {
                    // Fallback: split variant string by '-' to keep phrases like 'ONE SIZE' or 'LIGHT BLUE' intact
                    const variant = (p.variant || '').trim();
                    const parts = variant
                        .split('-')
                        .map((v) => v.trim().toUpperCase())
                        .filter(Boolean);

                    if (parts.length >= 2) {
                        primary = parts[0];
                        secondary = parts[1];
                    } else if (parts.length === 1) {
                        primary = parts[0];
                    }
                }

                if (primary) primaryAttrs.add(primary);
                if (secondary) secondaryAttrs.add(secondary);

                // Build key for matrix data and track existing product IDs
                if (primary && secondary) {
                    const key = `${primary}-${secondary}`;
                    editData[key] = parseInt(p.stock_qty || p.stock || 0);
                    existingProductMap[key] = p.id;
                } else if (primary) {
                    // Single attribute — key format: "VALUE-QTY" (no secondary column)
                    const key = `${primary}-QTY`;
                    editData[key] = parseInt(p.stock_qty || p.stock || 0);
                    existingProductMap[key] = p.id;
                }
            });

            // Determine attribute labels
            const primaryVals = Array.from(primaryAttrs);
            const secondaryVals = Array.from(secondaryAttrs);

            let primaryKey = foundPrimaryKey || 'ATTRIBUTE';
            let secondaryKey = foundSecondaryKey || '';

            const sizeOrder = [
                'XXS',
                'XS',
                'S',
                'M',
                'L',
                'XL',
                'XXL',
                'XXXL',
                '3XL',
                '4XL',
                '5XL',
                'ONE SIZE',
                'OS',
            ];
            const looksLikeSize = (vals) =>
                vals.some((v) => sizeOrder.includes(v) || !isNaN(parseInt(v)));

            if (!foundPrimaryKey && secondaryVals.length > 0) {
                // Two dimensions — guess labels if not found in attributes
                primaryKey = looksLikeSize(primaryVals) ? 'SIZE' : 'COLOR';
                secondaryKey = looksLikeSize(secondaryVals) ? 'SIZE' : 'COLOR';
                if (primaryKey === secondaryKey) secondaryKey = 'VARIANT';
            } else if (!foundPrimaryKey && primaryVals.length > 0) {
                // Single dimension guess
                primaryKey = looksLikeSize(primaryVals) ? 'SIZE' : 'ATTRIBUTE';
            }

            const sortAttrValues = (vals) =>
                vals.sort((a, b) => {
                    const aIdx = sizeOrder.indexOf(a);
                    const bIdx = sizeOrder.indexOf(b);
                    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
                    if (aIdx !== -1) return -1;
                    if (bIdx !== -1) return 1;
                    const aNum = parseInt(a);
                    const bNum = parseInt(b);
                    if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum;
                    return a.localeCompare(b);
                });

            setMatrixConfig({
                primaryKey: primaryKey,
                primaryValues: sortAttrValues(primaryVals).join(', '),
                secondaryKey: secondaryKey || 'SIZE',
                secondaryValues:
                    secondaryVals.length > 0
                        ? sortAttrValues(secondaryVals).join(', ')
                        : '',
            });
            setMatrixData(editData);
            setBulkEditExistingMap(existingProductMap);

            navigateToView('form');
        } else {
            setToast({
                type: 'error',
                message:
                    'Cannot bulk edit shoes from different groups in the matrix grid.',
            });
        }
    };

    const handleDeleteClick = useCallback(
        async (product) => {
            const ok = await confirm({
                title: `Deactivate "${product.name}${product.variant ? ' ' + product.variant : ''}"?`,
                message: 'It will be hidden from the store.',
                confirmLabel: 'Deactivate',
                cancelLabel: 'Cancel',
                danger: true,
            });
            if (!ok) return;
            deleteMutation.mutate(product.id);
        },
        [deleteMutation, confirm]
    );

    const handleEditClick = useCallback(
        (product) => {
            setEditingProduct(product);

            // Ensure attributes is always an array
            let attrs = Array.isArray(product.parsed_attributes)
                ? product.parsed_attributes
                : [];

            // If attributes is empty but variant exists, parse variant into attributes
            if (attrs.length === 0 && product.variant) {
                const parts = product.variant
                    .split('-')
                    .map((v) => v.trim())
                    .filter(Boolean);
                attrs = parts.map((val) => ({ key: 'GENERAL', value: val }));
            }

            // If attributes still empty, try to extract color/size from name pattern "NAME (COLOR)"
            let cleanName = product.name || '';
            if (attrs.length === 0) {
                const nameMatch = cleanName.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
                if (nameMatch) {
                    cleanName = nameMatch[1].trim();
                    const extractedValue = nameMatch[2].trim();
                    // Determine if it's a color or size (numeric = size)
                    if (!isNaN(parseInt(extractedValue))) {
                        attrs = [{ key: 'SIZE', value: extractedValue }];
                    } else {
                        attrs = [{ key: 'COLOR', value: extractedValue }];
                    }
                }
            }

            setFormData({
                sku: product.sku || '',
                name: cleanName,
                price: product.price || '',
                stock_qty: product.stock_qty || '',
                category: product.category || '',
                is_service: product.is_service || false,
                barcode: product.barcode || '',
                status: product.status || 'available',
                min_stock: product.min_stock || '0',
                max_stock: product.max_stock || '99999',
                watch_threshold: product.watch_threshold || false,
                variant: product.variant || '',
                attributes: attrs,
                image_path: product.image_path || '',
                is_active: product.is_active !== false,
            });
            navigateToView('form');
        },
        [navigateToView]
    );

    const handleAddClick = () => {
        setEditingProduct(null);
        setBulkEditExistingMap({});
        setFormData({
            sku: '',
            name: '',
            price: '',
            stock_qty: '',
            category: '',
            is_service: false,
            barcode: '',
            status: 'available',
            min_stock: '0',
            max_stock: '99999',
            watch_threshold: false,
            variant: '',
            attributes: [],
            image_path: '',
            is_active: true,
        });
        setMatrixConfig({
            primaryKey: 'COLOR',
            primaryValues: '',
            secondaryKey: 'SIZE',
            secondaryValues: '',
        });
        setMatrixData({});
        navigateToView('form');
    };

    const fileInputRef = useRef(null);

    const handleExport = async () => {
        try {
            const res = await axios.get('/api/v1/admin/pos/products/export', {
                responseType: 'blob',
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute(
                'download',
                `shoe_products_${new Date().toISOString().split('T')[0]}.csv`
            );
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Export failed:', err);
            setToast({ type: 'error', message: 'Export failed.' });
        }
    };

    const handleImport = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await axios.post(
                '/api/v1/admin/pos/products/import',
                formData,
                {
                    headers: { 'Content-Type': 'multipart/form-data' },
                }
            );
            setToast({
                type: 'success',
                message: `Import completed! ${res.data.imported} products processed.`,
            });
            queryClient.invalidateQueries(['admin-shoes']);
        } catch (err) {
            console.error('Import failed:', err);
            setToast({
                type: 'error',
                message: err.response?.data?.message || 'Import failed.',
            });
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };
    const handlePrintLabels = (productList) => {
        if (!productList || productList.length === 0) return;
        setBarcodePrintProducts(productList);
    };

    const handleAddSimilar = (group) => {
        const firstItem = group.items[0];
        setEditingProduct(null);
        setBulkEditExistingMap({});
        setFormData({
            sku: '',
            name: group.name,
            price: firstItem?.price || '',
            stock_qty: '',
            category: firstItem?.category || '',
            is_service: false,
            barcode: '',
            status: 'available',
            min_stock: firstItem?.min_stock || '0',
            max_stock: firstItem?.max_stock || '99999',
            watch_threshold: firstItem?.watch_threshold || false,
            variant: '',
            attributes: [],
            image_path: '',
            is_active: true,
        });
        setMatrixConfig({
            primaryKey: 'COLOR',
            primaryValues: '',
            secondaryKey: 'SIZE',
            secondaryValues: '',
        });
        setMatrixData({});
        navigateToView('form');
    };

    const handleSubmit = (e) => {
        if (e) e.preventDefault();
        setIsSaving(true);

        // --- Frontend validation (friendly toasts instead of cryptic 422s) ---
        const nameValid = (formData.name || '').trim().length > 0;
        const priceNum = parseFloat(formData.price);
        const priceValid = !isNaN(priceNum) && priceNum >= 0;
        const categoryValid = (formData.category || '').trim().length > 0;

        if (!nameValid) {
            setToast({ type: 'error', message: 'Shoe name is required.' });
            setIsSaving(false);
            return;
        }

        // --- Check if Matrix Grid has data (works regardless of activeTab) ---
        const pVals = (matrixConfig.primaryValues || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);
        const sVals = (matrixConfig.secondaryValues || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);
        const hasMatrixEntries = Object.values(matrixData).some(
            (v) => parseInt(v) > 0
        );

        if (hasMatrixEntries && pVals.length > 0 && !editingProduct) {
            // --- Matrix Grid submission (1D or 2D) ---
            if (!categoryValid) {
                setToast({
                    type: 'error',
                    message: 'Select a product group for the matrix.',
                });
                setIsSaving(false);
                return;
            }

            const hasExistingProducts =
                Object.keys(bulkEditExistingMap).length > 0;
            const baseSku =
                formData.sku ||
                formData.name.substring(0, 5).replace(/\s+/g, '').toUpperCase();

            if (hasExistingProducts) {
                // --- Bulk UPDATE existing products + CREATE missing combos (edit mode) ---
                const updates = [];
                const newProducts = [];

                // Fallback price for newly-created combos (bulkStore requires a price)
                const firstExistingId = Object.values(bulkEditExistingMap)[0];
                const fallbackPrice = products.find(
                    (p) => p.id === firstExistingId
                )?.price;
                const comboPrice = priceValid ? formData.price : fallbackPrice;

                if (sVals.length > 0) {
                    // 2D grid
                    pVals.forEach((p) => {
                        sVals.forEach((s) => {
                            const key = `${p}-${s}`;
                            const qty = parseInt(matrixData[key] || 0);
                            const productId = bulkEditExistingMap[key];
                            if (productId) {
                                updates.push({
                                    id: productId,
                                    name: formData.name,
                                    price: formData.price || undefined,
                                    stock_qty: qty,
                                    category: formData.category || undefined,
                                });
                            } else if (qty > 0) {
                                // New combo — create it instead of silently dropping it
                                newProducts.push({
                                    sku: `${baseSku}-${p.toUpperCase()}-${s.toUpperCase()}`,
                                    name: formData.name,
                                    price: comboPrice,
                                    stock_qty: qty,
                                    category: formData.category,
                                    is_service: formData.is_service || false,
                                    variant: `-${p.toUpperCase()} -${s.toUpperCase()}`,
                                });
                            }
                        });
                    });
                } else {
                    // 1D grid
                    pVals.forEach((p) => {
                        const key = `${p}-QTY`;
                        const qty = parseInt(matrixData[key] || 0);
                        const productId = bulkEditExistingMap[key];
                        if (productId) {
                            updates.push({
                                id: productId,
                                name: formData.name,
                                price: formData.price || undefined,
                                stock_qty: qty,
                                category: formData.category || undefined,
                            });
                        } else if (qty > 0) {
                            // New combo — create it instead of silently dropping it
                            newProducts.push({
                                sku: `${baseSku}-${p.toUpperCase()}`,
                                name: formData.name,
                                price: comboPrice,
                                stock_qty: qty,
                                category: formData.category,
                                is_service: formData.is_service || false,
                                variant: `-${p.toUpperCase()}`,
                            });
                        }
                    });
                }

                if (updates.length === 0 && newProducts.length === 0) {
                    setToast({
                        type: 'error',
                        message: 'No products matched for update.',
                    });
                    setIsSaving(false);
                    return;
                }

                if (newProducts.length > 0 && !priceValid && !fallbackPrice) {
                    setToast({
                        type: 'error',
                        message:
                            'New variants need a price — enter one in the form.',
                    });
                    setIsSaving(false);
                    return;
                }

                if (updates.length > 0 && newProducts.length > 0) {
                    // Mixed: update existing + create missing combos in one go
                    Promise.all([
                        axios.post('/api/v1/admin/pos/products/bulk-update', {
                            products: updates,
                        }),
                        axios.post('/api/v1/admin/pos/products/bulk', {
                            products: newProducts,
                        }),
                    ])
                        .then(() => {
                            queryClient.invalidateQueries({
                                queryKey: ['admin-shoes'],
                            });
                            setSelectedProductsMap(new Map());
                            setBulkEditExistingMap({});
                            setIsSaving(false);
                            navigateToView('list');
                            setToast({
                                type: 'success',
                                message: `Updated ${updates.length}, created ${newProducts.length} new variant${newProducts.length > 1 ? 's' : ''}.`,
                            });
                        })
                        .catch((err) => {
                            setIsSaving(false);
                            setToast({
                                type: 'error',
                                message:
                                    err.response?.data?.message ||
                                    'Failed to update products.',
                            });
                        });
                    return;
                }

                if (newProducts.length > 0) {
                    bulkStoreMutation.mutate({ products: newProducts });
                    return;
                }

                bulkUpdateMutation.mutate({ products: updates });
                return;
            }

            // --- Bulk CREATE new products (add mode) ---
            if (!priceValid) {
                setToast({
                    type: 'error',
                    message: 'Enter a valid price (0 or more) for the matrix.',
                });
                setIsSaving(false);
                return;
            }

            const createdProducts = [];

            if (sVals.length > 0) {
                // 2D grid: primary × secondary
                pVals.forEach((p) => {
                    sVals.forEach((s) => {
                        const qty = parseInt(matrixData[`${p}-${s}`] || 0);
                        if (qty > 0) {
                            createdProducts.push({
                                sku: `${baseSku}-${p.toUpperCase()}-${s.toUpperCase()}`,
                                name: formData.name,
                                price: formData.price,
                                stock_qty: qty,
                                category: formData.category,
                                is_service: formData.is_service || false,
                                variant: `-${p.toUpperCase()} -${s.toUpperCase()}`,
                            });
                        }
                    });
                });
            } else {
                // 1D grid: primary only (single attribute products)
                pVals.forEach((p) => {
                    const qty = parseInt(matrixData[`${p}-QTY`] || 0);
                    if (qty > 0) {
                        createdProducts.push({
                            sku: `${baseSku}-${p.toUpperCase()}`,
                            name: formData.name,
                            price: formData.price,
                            stock_qty: qty,
                            category: formData.category,
                            is_service: formData.is_service || false,
                            variant: `-${p.toUpperCase()}`,
                        });
                    }
                });
            }

            if (createdProducts.length === 0) {
                setToast({
                    type: 'error',
                    message: 'Please enter quantities in the matrix.',
                });
                setIsSaving(false);
                return;
            }

            bulkStoreMutation.mutate({ products: createdProducts });
            return;
        }

        // --- Single product submission ---
        if (!priceValid) {
            setToast({
                type: 'error',
                message: 'Enter a valid price (0 or more).',
            });
            setIsSaving(false);
            return;
        }

        // Compiles attributes into a standardized string: "-VAL1 -VAL2 ..."
        const attributeString = (formData.attributes || [])
            .filter((attr) => attr.value?.trim())
            .map((attr) => `-${attr.value.trim().toUpperCase()}`)
            .join(' ');

        const finalData = {
            sku: formData.sku || undefined,
            name: formData.name,
            price: formData.price,
            stock_qty:
                formData.stock_qty === ''
                    ? 0
                    : parseInt(formData.stock_qty, 10),
            category: formData.category,
            is_service: formData.is_service || false,
            is_active: formData.is_active !== false,
            barcode: formData.barcode || undefined,
            variant: attributeString || undefined,
            image_path: formData.image_path || undefined,
        };

        mutation.mutate(finalData);
    };

    // (isLoading removed for full-page, moved inside table)

    // --- Matrix Grid (render function, NOT a component — prevents focus loss) ---
    const matrixPresets = {
        sizes: 'S, M, L, XL, XXL',
        numbers: '28, 30, 32, 34, 36, 38',
        colors: 'BLACK, WHITE, NAVY, GREY, BEIGE',
    };

    const applyMatrixPreset = (key, val) => {
        setMatrixConfig((prev) => ({ ...prev, [key]: val }));
    };

    const updateMatrixQty = (p, s, qty) => {
        setMatrixData((prev) => ({ ...prev, [`${p}-${s}`]: qty }));
    };

    const handleGridKeyDown = (e, rIdx, cIdx) => {
        let nextR = rIdx;
        let nextC = cIdx;

        if (e.key === 'ArrowDown') nextR++;
        else if (e.key === 'ArrowUp') nextR--;
        else if (e.key === 'ArrowRight') nextC++;
        else if (e.key === 'ArrowLeft') nextC--;
        else return;

        const nextEl = document.querySelector(
            `input[data-pos="${nextR}-${nextC}"]`
        );
        if (nextEl) {
            e.preventDefault();
            nextEl.focus();
            nextEl.select();
        }
    };

    const renderMatrixGrid = () => {
        const pVals = (matrixConfig.primaryValues || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);
        const sVals = (matrixConfig.secondaryValues || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);
        const is1D = pVals.length > 0 && sVals.length === 0;
        const is2D = pVals.length > 0 && sVals.length > 0;

        const totalToCreate = Object.values(matrixData).filter(
            (v) => parseInt(v) > 0
        ).length;

        return (
            <div className="space-y-16 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Configuration Area */}
                <div className="grid grid-cols-2 gap-16">
                    {/* Primary Attribute */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between px-1">
                            <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                                Primary (e.g. SIZE)
                            </label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        applyMatrixPreset(
                                            'primaryValues',
                                            matrixPresets.colors
                                        )
                                    }
                                    className="text-[9px] font-medium text-primary hover:underline uppercase tracking-tighter"
                                >
                                    Colors
                                </button>
                                <span className="text-muted-foreground/60">
                                    |
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        applyMatrixPreset(
                                            'primaryValues',
                                            matrixPresets.sizes
                                        )
                                    }
                                    className="text-[9px] font-medium text-primary hover:underline uppercase tracking-tighter"
                                >
                                    Sizes
                                </button>
                            </div>
                        </div>
                        <input
                            value={matrixConfig.primaryKey}
                            onChange={(e) =>
                                setMatrixConfig((prev) => ({
                                    ...prev,
                                    primaryKey: e.target.value.toUpperCase(),
                                }))
                            }
                            className="w-full bg-secondary p-5 text-[13px] font-medium outline-none border border-border focus:border-primary transition-all"
                            placeholder="ATTRIBUTE NAME"
                        />
                        <textarea
                            placeholder="Enter values separated by commas..."
                            value={matrixConfig.primaryValues}
                            onChange={(e) =>
                                setMatrixConfig((prev) => ({
                                    ...prev,
                                    primaryValues: e.target.value,
                                }))
                            }
                            className="w-full bg-secondary p-5 text-[13px] font-bold outline-none border border-border focus:border-primary min-h-24 attire-scrollbar uppercase"
                        />
                    </div>

                    {/* Secondary Attribute (Optional) */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between px-1">
                            <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                                Secondary — Optional (e.g. COLOR)
                            </label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        applyMatrixPreset(
                                            'secondaryValues',
                                            matrixPresets.sizes
                                        )
                                    }
                                    className="text-[9px] font-medium text-primary hover:underline uppercase tracking-tighter"
                                >
                                    Sizes
                                </button>
                                <span className="text-muted-foreground/60">
                                    |
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        applyMatrixPreset(
                                            'secondaryValues',
                                            matrixPresets.numbers
                                        )
                                    }
                                    className="text-[9px] font-medium text-primary hover:underline uppercase tracking-tighter"
                                >
                                    Numbers
                                </button>
                            </div>
                        </div>
                        <input
                            value={matrixConfig.secondaryKey}
                            onChange={(e) =>
                                setMatrixConfig((prev) => ({
                                    ...prev,
                                    secondaryKey: e.target.value.toUpperCase(),
                                }))
                            }
                            className="w-full bg-secondary p-5 text-[13px] font-medium outline-none border border-border focus:border-primary transition-all"
                            placeholder="ATTRIBUTE NAME"
                        />
                        <textarea
                            placeholder="Leave empty for single-attribute grid..."
                            value={matrixConfig.secondaryValues}
                            onChange={(e) =>
                                setMatrixConfig((prev) => ({
                                    ...prev,
                                    secondaryValues: e.target.value,
                                }))
                            }
                            className="w-full bg-secondary p-5 text-[13px] font-bold outline-none border border-border focus:border-primary min-h-24 attire-scrollbar uppercase"
                        />
                    </div>
                </div>

                {/* SKU Template Preview */}
                <div className="p-6 bg-primary/5 border border-primary/10">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-[10px] font-medium text-primary uppercase tracking-[0.2em]">
                            SKU Template Preview
                        </span>
                        {totalToCreate > 0 && (
                            <div className="flex items-center gap-2">
                                <Badge
                                    variant="outline"
                                    className="bg-secondary text-foreground border-border px-3 py-1"
                                >
                                    {totalToCreate} Products to Create
                                </Badge>
                            </div>
                        )}
                    </div>
                    <p className="font-mono text-[12px] text-muted-foreground">
                        {formData.name || 'PRODUCT'}{' '}
                        {is2D
                            ? `- [${matrixConfig.primaryKey}] - [${matrixConfig.secondaryKey}]`
                            : is1D
                              ? `- [${matrixConfig.primaryKey}]`
                              : '- [VALUE1] - [VALUE2]'}{' '}
                        →{' '}
                        <span className="text-primary font-bold">
                            {(
                                formData.sku ||
                                (formData.name || 'PROD').substring(0, 5)
                            ).toUpperCase()}
                            -{pVals[0] || 'VAL1'}
                            {is2D ? `-${sVals[0] || 'VAL2'}` : ''}
                        </span>
                    </p>
                </div>

                {/* The Matrix Grid — 2D (rows × columns) */}
                {is2D ? (
                    <div className="space-y-6 animate-in zoom-in-95 duration-500">
                        <div className="flex items-center gap-4">
                            <div className="h-1 w-10 bg-primary" />
                            <h3 className="text-xs font-medium uppercase tracking-[0.4em] text-primary">
                                Stock Grid
                            </h3>
                        </div>

                        <div className="overflow-x-auto border-2 border-border -[2rem] bg-card">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr>
                                        <th className="p-6 border-b-2 border-r-2 border-border text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground bg-secondary sticky left-0 z-10 min-w-40">
                                            {matrixConfig.primaryKey} \{' '}
                                            {matrixConfig.secondaryKey}
                                        </th>
                                        {sVals.map((s) => (
                                            <th
                                                key={s}
                                                className="p-6 border-b-2 border-border text-[11px] font-medium uppercase tracking-[0.1em] text-primary min-w-28"
                                            >
                                                {s}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {pVals.map((p, rIdx) => (
                                        <tr key={p} className="group">
                                            <td className="p-6 border-r-2 border-border text-[11px] font-medium uppercase tracking-wider text-primary bg-secondary group-hover:bg-secondary transition-colors sticky left-0 z-10">
                                                {p}
                                            </td>
                                            {sVals.map((s, cIdx) => (
                                                <td
                                                    key={s}
                                                    className="p-2 border-b border-border group-hover:bg-secondary transition-colors"
                                                >
                                                    <input
                                                        type="number"
                                                        data-pos={`${rIdx}-${cIdx}`}
                                                        value={
                                                            matrixData[
                                                                `${p}-${s}`
                                                            ] || ''
                                                        }
                                                        onChange={(e) =>
                                                            updateMatrixQty(
                                                                p,
                                                                s,
                                                                e.target.value
                                                            )
                                                        }
                                                        onKeyDown={(e) =>
                                                            handleGridKeyDown(
                                                                e,
                                                                rIdx,
                                                                cIdx
                                                            )
                                                        }
                                                        className="w-full bg-secondary border-2 border-transparent p-4 text-center font-mono font-medium text-lg focus:border-primary focus:bg-secondary outline-none transition-all placeholder:text-muted-foreground [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                        placeholder="0"
                                                    />
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex items-center justify-center gap-6">
                            <div className="flex items-center gap-2">
                                <Keyboard
                                    size={14}
                                    className="text-muted-foreground"
                                />
                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.14em]">
                                    Use arrow keys to navigate grid
                                </span>
                            </div>
                            <div className="w-1.5 h-1.5 bg-secondary" />
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.14em]">
                                Only entries with stock will be created
                            </span>
                        </div>
                    </div>
                ) : is1D ? (
                    /* The Matrix Grid — 1D (single attribute, flat list) */
                    <div className="space-y-6 animate-in zoom-in-95 duration-500">
                        <div className="flex items-center gap-4">
                            <div className="h-1 w-10 bg-primary" />
                            <h3 className="text-xs font-medium uppercase tracking-[0.4em] text-primary">
                                Stock List
                            </h3>
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.14em] ml-2">
                                Single attribute mode
                            </span>
                        </div>

                        <div className="overflow-x-auto border-2 border-border -[2rem] bg-card">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr>
                                        <th className="p-6 border-b-2 border-r-2 border-border text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground bg-secondary sticky left-0 z-10 min-w-40">
                                            {matrixConfig.primaryKey}
                                        </th>
                                        <th className="p-6 border-b-2 border-border text-[11px] font-medium uppercase tracking-[0.1em] text-primary min-w-36">
                                            QTY
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pVals.map((p, rIdx) => (
                                        <tr key={p} className="group">
                                            <td className="p-6 border-r-2 border-border text-[11px] font-medium uppercase tracking-wider text-primary bg-secondary group-hover:bg-secondary transition-colors sticky left-0 z-10">
                                                {p}
                                            </td>
                                            <td className="p-2 border-b border-border group-hover:bg-secondary transition-colors">
                                                <input
                                                    type="number"
                                                    data-pos={`${rIdx}-0`}
                                                    value={
                                                        matrixData[
                                                            `${p}-QTY`
                                                        ] || ''
                                                    }
                                                    onChange={(e) =>
                                                        updateMatrixQty(
                                                            p,
                                                            'QTY',
                                                            e.target.value
                                                        )
                                                    }
                                                    onKeyDown={(e) =>
                                                        handleGridKeyDown(
                                                            e,
                                                            rIdx,
                                                            0
                                                        )
                                                    }
                                                    className="w-full bg-secondary border-2 border-transparent p-4 text-center font-mono font-medium text-lg focus:border-primary focus:bg-secondary outline-none transition-all placeholder:text-muted-foreground [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                    placeholder="0"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex items-center justify-center gap-6">
                            <div className="flex items-center gap-2">
                                <Keyboard
                                    size={14}
                                    className="text-muted-foreground"
                                />
                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.14em]">
                                    Use arrow keys to navigate
                                </span>
                            </div>
                            <div className="w-1.5 h-1.5 bg-secondary" />
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.14em]">
                                Only entries with stock will be created
                            </span>
                        </div>
                    </div>
                ) : (
                    <div className="py-20 text-center border-2 border-dashed border-border bg-secondary">
                        <Layers
                            size={40}
                            className="mx-auto text-muted-foreground/60 mb-4 opacity-20"
                        />
                        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.3em]">
                            Enter primary attribute values to unlock the grid
                        </p>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="flex flex-row w-full h-full bg-background font-sans selection:bg-primary/20 relative text-foreground transition-colors duration-300">
            {/* --- Persistent Sidebar Filter Hub --- */}
            <div className="w-[280px] shrink-0 flex flex-col p-0 border-r-2 border-border bg-background transition-colors sticky top-0 h-screen z-50 overflow-hidden">
                <div className="p-5 border-b-2 border-border bg-background">
                    <div className="space-y-3">
                        <Button
                            onClick={handleAddClick}
                            className="w-full bg-primary text-primary-foreground hover:opacity-90 text-[10px] font-medium uppercase tracking-[0.2em] h-11 shadow-none"
                        >
                            <Plus size={14} className="mr-2" /> Add Shoe
                        </Button>
                        <div className="flex gap-2">
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImport}
                                accept=".csv"
                                className="hidden"
                            />
                            <Button
                                onClick={handleExport}
                                variant="outline"
                                className="flex-1 h-10 border border-border text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground hover:bg-secondary transition-all"
                            >
                                <Download size={12} className="mr-1.5" /> Export
                            </Button>
                            <Button
                                onClick={() => fileInputRef.current?.click()}
                                variant="outline"
                                className="flex-1 h-10 border border-border text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground hover:bg-secondary transition-all"
                            >
                                <Upload size={12} className="mr-1.5" /> Import
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-hidden">
                    <SidebarSection title="Search" icon={Search}>
                        <div className="space-y-3">
                            <div className="group relative">
                                <input
                                    type="text"
                                    value={localFilters.code}
                                    onChange={(e) =>
                                        setLocalFilters({
                                            ...localFilters,
                                            code: e.target.value.toUpperCase(),
                                        })
                                    }
                                    className="w-full bg-card border-2 border-border focus:border-primary pl-10 pr-4 py-3 text-[12px] font-bold tracking-[0.14em] outline-none transition-all uppercase text-foreground placeholder:text-muted-foreground"
                                    placeholder="CODE..."
                                />
                                <Hash
                                    size={12}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                                />
                            </div>
                            <div className="group relative">
                                <input
                                    id="filter-name"
                                    type="text"
                                    value={localFilters.nameBarcode}
                                    onChange={(e) =>
                                        setLocalFilters({
                                            ...localFilters,
                                            nameBarcode: e.target.value,
                                        })
                                    }
                                    className="w-full bg-card border-2 border-border focus:border-primary pl-10 pr-4 py-3 text-[12px] font-bold outline-none transition-all uppercase text-foreground placeholder:text-muted-foreground"
                                    placeholder="NAME..."
                                />
                                <Tag
                                    size={12}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                                />
                            </div>
                            <div className="group relative">
                                <input
                                    type="text"
                                    value={localFilters.attribute}
                                    onChange={(e) =>
                                        setLocalFilters({
                                            ...localFilters,
                                            attribute:
                                                e.target.value.toUpperCase(),
                                        })
                                    }
                                    className="w-full bg-card border-2 border-border focus:border-primary pl-10 pr-4 py-3 text-[12px] font-bold outline-none transition-all uppercase text-foreground placeholder:text-muted-foreground"
                                    placeholder="ATTR..."
                                />
                                <Layers
                                    size={12}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                                />
                            </div>
                        </div>
                    </SidebarSection>

                    <SidebarSection title="Group" icon={Layers}>
                        <BespokeSelect
                            value={filters.group}
                            options={categories}
                            onChange={(val) =>
                                setFilters({ ...filters, group: val })
                            }
                            direction="up"
                        />
                    </SidebarSection>

                    <SidebarSection title="Stock Status" icon={Package}>
                        <BespokeSelect
                            value={
                                filters.stockStatus === 'all'
                                    ? 'ALL STOCK'
                                    : filters.stockStatus === 'in'
                                      ? 'IN STOCK'
                                      : filters.stockStatus === 'out'
                                        ? 'OUT OF STOCK'
                                        : 'LOW STOCK'
                            }
                            options={[
                                { label: 'ALL STOCK', value: 'all' },
                                { label: 'IN STOCK', value: 'in' },
                                { label: 'OUT OF STOCK', value: 'out' },
                                { label: 'LOW STOCK', value: 'low' },
                            ]}
                            onChange={(val) =>
                                setFilters({ ...filters, stockStatus: val })
                            }
                            direction="up"
                        />
                    </SidebarSection>
                </div>
            </div>

            {/* --- Content Area --- */}
            <div className="flex-1 flex flex-col overflow-hidden bg-background transition-colors duration-300">
                {view === 'list' ? (
                    <div
                        key="list"

                        className="flex-1 flex flex-col overflow-hidden"
                    >
                        <header className="border-b border-border px-6 py-5">
                            <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7a5c40] dark:text-[#b18a62]">
                                Footwear
                            </p>
                            <h1 className="mt-2 font-serif text-[clamp(24px,2.4vw,32px)] leading-[1.1] text-foreground">
                                Shoe manager
                            </h1>
                            <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                                {metrics.totalSkus} shoes ·{' '}
                                {metrics.criticalCount} low on stock ·{' '}
                                {categories.length} group
                                {categories.length === 1 ? '' : 's'}
                            </p>
                        </header>

                        {toast && (
                            <p
                                className={`border-l-2 bg-secondary px-6 py-3 text-[12.5px] text-foreground ${
                                    toast.type === 'success'
                                        ? 'border-l-primary'
                                        : 'border-l-destructive'
                                }`}
                            >
                                {toast.message}
                            </p>
                        )}

                        <div className="grid grid-cols-3 gap-px border-b border-border bg-border">
                            <div className="bg-card px-5 py-4">
                                <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Stock value
                                </p>
                                <p className="mt-1.5 font-mono text-[18px] tabular-nums leading-none text-foreground">
                                    {formatPrice(metrics.totalValue)}
                                </p>
                            </div>
                            <div className="bg-card px-5 py-4">
                                <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Shoes
                                </p>
                                <p className="mt-1.5 font-mono text-[18px] tabular-nums leading-none text-foreground">
                                    {metrics.totalSkus}
                                </p>
                            </div>
                            <div className="bg-card px-5 py-4">
                                <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Low on stock
                                </p>
                                <p
                                    className={`mt-1.5 font-mono text-[18px] tabular-nums leading-none ${
                                        metrics.criticalCount > 0
                                            ? 'text-destructive'
                                            : 'text-foreground'
                                    }`}
                                >
                                    {metrics.criticalCount}
                                </p>
                            </div>
                        </div>

                        <div
                            className={`flex-1 overflow-auto attire-scrollbar relative min-h-0 bg-background border-t border-border`}
                        >
                            {isLoading && !productsData && (
                                <div className="absolute inset-0 z-50 flex items-center justify-center bg-card/60">
                                    <LumaSpin size="lg" />
                                </div>
                            )}
                            <table className="w-full text-left border-separate border-spacing-0 min-w-200 bg-transparent">
                                <thead className="sticky top-0 z-40 bg-background">
                                    <tr className="bg-secondary text-muted-foreground uppercase text-[10px] tracking-[0.3em] font-medium transition-colors border-b-2 border-border">
                                        <th className="px-4 py-4 w-14 text-center">
                                            <button
                                                onClick={handleSelectAll}
                                                type="button"
                                                role="checkbox"
                                                aria-checked={
                                                    selectedIds.size ===
                                                        products.length &&
                                                    products.length > 0
                                                }
                                                aria-label="Select every product on this page"
                                                className={`relative mx-auto flex h-[36px] w-[36px] shrink-0 items-center justify-center transition-colors duration-150 before:absolute before:left-1/2 before:top-1/2 before:h-[18px] before:w-[18px] before:-translate-x-1/2 before:-translate-y-1/2 before:border before:content-[''] [&_svg]:relative [&_svg]:z-[1] ${selectedIds.size === products.length && products.length > 0 ? 'before:border-primary before:bg-primary' : 'before:border-border'}`}
                                            >
                                                {selectedIds.size ===
                                                    products.length &&
                                                    products.length > 0 && (
                                                        <Check
                                                            size={12}
                                                            className="relative z-[1] text-primary-foreground"
                                                        />
                                                    )}
                                            </button>
                                        </th>
                                        <th className="px-4 py-4 w-28 border-l-2 border-border text-center">
                                            Status
                                        </th>
                                        <th className="px-5 py-4 w-36 border-l-2 border-border text-center">
                                            SKU
                                        </th>
                                        <th className="px-6 py-4 border-l-2 border-border">
                                            Shoe Name
                                        </th>
                                        <th className="px-5 py-4 w-32 border-l-2 border-border">
                                            Category
                                        </th>
                                        <th className="px-6 py-4 w-28 border-l-2 border-border text-right">
                                            In Stock
                                        </th>
                                        <th className="px-8 py-4 w-36 border-l-2 border-border text-center">
                                            Price
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y-2 divide-border/30">
                                    {isError ? (
                                        <tr>
                                            <td
                                                colSpan="7"
                                                className="py-32 text-center px-8"
                                            >
                                                <div className="text-destructive font-medium uppercase tracking-[0.14em] mb-2">
                                                    Error Loading Shoes
                                                </div>
                                                <div className="text-muted-foreground text-xs font-mono">
                                                    {error?.message ||
                                                        'Please login to access admin features'}
                                                </div>
                                            </td>
                                        </tr>
                                    ) : products.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="7"
                                                className="py-32 text-center opacity-30 italic uppercase tracking-[0.4em] font-medium text-muted-foreground transition-colors"
                                            >
                                                No shoes found
                                            </td>
                                        </tr>
                                    ) : (
                                        <React.Fragment>
                                            {paginatedGroups.map((group) => (
                                                <React.Fragment
                                                    key={group.name}
                                                >
                                                    <tr className="bg-primary/5 border-b-2 border-primary/20">
                                                        <td
                                                            colSpan="7"
                                                            className="px-6 py-4"
                                                        >
                                                            <div className="flex items-center justify-between gap-3">
                                                                <div className="flex items-center gap-3">
                                                                    <button
                                                                        onClick={() => {
                                                                            const isGroupSelected =
                                                                                group.items.every(
                                                                                    (
                                                                                        p
                                                                                    ) =>
                                                                                        selectedProductsMap.has(
                                                                                            p.id
                                                                                        )
                                                                                );
                                                                            setSelectedProductsMap(
                                                                                (
                                                                                    prev
                                                                                ) => {
                                                                                    const next =
                                                                                        new Map(
                                                                                            prev
                                                                                        );
                                                                                    group.items.forEach(
                                                                                        (
                                                                                            p
                                                                                        ) => {
                                                                                            if (
                                                                                                isGroupSelected
                                                                                            )
                                                                                                next.delete(
                                                                                                    p.id
                                                                                                );
                                                                                            else
                                                                                                next.set(
                                                                                                    p.id,
                                                                                                    p
                                                                                                );
                                                                                        }
                                                                                    );
                                                                                    return next;
                                                                                }
                                                                            );
                                                                        }}
                                                                        role="checkbox"
                                                                        aria-checked={group.items.every(
                                                                            (
                                                                                p
                                                                            ) =>
                                                                                selectedIds.has(
                                                                                    p.id
                                                                                )
                                                                        )}
                                                                        aria-label="Select every item in this group"
                                                                        type="button"
                                                                        className={`relative mx-auto flex h-[36px] w-[36px] shrink-0 items-center justify-center transition-colors duration-150 before:absolute before:left-1/2 before:top-1/2 before:h-[18px] before:w-[18px] before:-translate-x-1/2 before:-translate-y-1/2 before:border before:content-[''] [&_svg]:relative [&_svg]:z-[1] ${group.items.every((p) => selectedIds.has(p.id)) ? 'before:border-primary before:bg-primary' : 'before:border-border'}`}
                                                                    >
                                                                        {group.items.every(
                                                                            (
                                                                                p
                                                                            ) =>
                                                                                selectedIds.has(
                                                                                    p.id
                                                                                )
                                                                        ) && (
                                                                            <Check
                                                                                size={
                                                                                    12
                                                                                }
                                                                                className="text-primary-foreground"
                                                                            />
                                                                        )}
                                                                    </button>
                                                                    <div className="h-1 w-8 bg-primary" />
                                                                    <span className="text-[12px] font-medium uppercase tracking-[0.3em] text-primary">
                                                                        {
                                                                            group.name
                                                                        }
                                                                    </span>
                                                                    <span className="px-2 py-0.5 bg-secondary text-[9px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                                                                        {
                                                                            group
                                                                                .items
                                                                                .length
                                                                        }{' '}
                                                                        variants
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <button
                                                                        onClick={() =>
                                                                            handlePrintLabels(
                                                                                group.items
                                                                            )
                                                                        }
                                                                        className="flex items-center gap-2 px-3 py-1.5 bg-secondary text-muted-foreground hover:text-primary text-[9px] font-medium uppercase tracking-[0.14em] hover:bg-primary/10 transition-all border border-border"
                                                                        title="Print barcode labels for this group"
                                                                    >
                                                                        <Printer
                                                                            size={
                                                                                12
                                                                            }
                                                                        />{' '}
                                                                        Print
                                                                        Labels
                                                                    </button>
                                                                    <button
                                                                        onClick={() =>
                                                                            handleAddSimilar(
                                                                                group
                                                                            )
                                                                        }
                                                                        className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground text-[9px] font-medium uppercase tracking-[0.14em] hover:opacity-90 transition-all"
                                                                    >
                                                                        <Plus
                                                                            size={
                                                                                12
                                                                            }
                                                                        />{' '}
                                                                        Add
                                                                        Similar
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                    {group.items.map((p) => (
                                                        <ProductRow
                                                            key={p.id}
                                                            product={p}
                                                            isSelected={selectedIds.has(
                                                                p.id
                                                            )}
                                                            isFocused={
                                                                focusedId ===
                                                                p.id
                                                            }
                                                            quickEditField={
                                                                quickEditField
                                                            }
                                                            onToggleSelect={
                                                                toggleSelect
                                                            }
                                                            onFocus={
                                                                setFocusedId
                                                            }
                                                            onEdit={
                                                                handleEditClick
                                                            }
                                                            onDelete={
                                                                handleDeleteClick
                                                            }
                                                            onQuickEdit={
                                                                setQuickEditField
                                                            }
                                                            onUpdateField={
                                                                handleUpdateField
                                                            }
                                                            formatPrice={
                                                                formatPrice
                                                            }
                                                            performanceMode={
                                                                performanceMode
                                                            }
                                                        />
                                                    ))}
                                                </React.Fragment>
                                            ))}
                                            {totalGroupPages > 1 && (
                                                <tr>
                                                    <td
                                                        colSpan="7"
                                                        className="py-6 px-6 relative border-t-2 border-border"
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
                                                                {(currentGroupPage -
                                                                    1) *
                                                                    itemsPerGroupPage +
                                                                    1}
                                                                –
                                                                {Math.min(
                                                                    currentGroupPage *
                                                                        itemsPerGroupPage,
                                                                    groupedProducts.length
                                                                )}{' '}
                                                                of{' '}
                                                                {
                                                                    groupedProducts.length
                                                                }
                                                            </p>
                                                            <div className="flex items-center gap-1">
                                                                <button
                                                                    onClick={() =>
                                                                        setCurrentGroupPage(
                                                                            (
                                                                                p
                                                                            ) =>
                                                                                Math.max(
                                                                                    1,
                                                                                    p -
                                                                                        1
                                                                                )
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        currentGroupPage ===
                                                                        1
                                                                    }
                                                                    className="p-2 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-all"
                                                                >
                                                                    <ChevronLeft
                                                                        size={
                                                                            16
                                                                        }
                                                                    />
                                                                </button>
                                                                {groupPageRange[0] >
                                                                    1 && (
                                                                    <>
                                                                        <button
                                                                            onClick={() =>
                                                                                setCurrentGroupPage(
                                                                                    1
                                                                                )
                                                                            }
                                                                            className="w-8 h-8 text-[10px] font-bold text-muted-foreground hover:bg-secondary transition-all"
                                                                        >
                                                                            1
                                                                        </button>
                                                                        {groupPageRange[0] >
                                                                            2 && (
                                                                            <span className="text-[10px] text-muted-foreground/60 px-0.5">
                                                                                …
                                                                            </span>
                                                                        )}
                                                                    </>
                                                                )}
                                                                {groupPageRange.map(
                                                                    (p) => (
                                                                        <button
                                                                            key={
                                                                                p
                                                                            }
                                                                            onClick={() =>
                                                                                setCurrentGroupPage(
                                                                                    p
                                                                                )
                                                                            }
                                                                            className={`w-8 h-8 text-[10px] font-bold transition-all ${
                                                                                p ===
                                                                                currentGroupPage
                                                                                    ? 'bg-primary text-primary-foreground '
                                                                                    : 'text-muted-foreground hover:bg-secondary'
                                                                            }`}
                                                                        >
                                                                            {p}
                                                                        </button>
                                                                    )
                                                                )}
                                                                {groupPageRange[
                                                                    groupPageRange.length -
                                                                        1
                                                                ] <
                                                                    totalGroupPages && (
                                                                    <>
                                                                        {groupPageRange[
                                                                            groupPageRange.length -
                                                                                1
                                                                        ] <
                                                                            totalGroupPages -
                                                                                1 && (
                                                                            <span className="text-[10px] text-muted-foreground/60 px-0.5">
                                                                                …
                                                                            </span>
                                                                        )}
                                                                        <button
                                                                            onClick={() =>
                                                                                setCurrentGroupPage(
                                                                                    totalGroupPages
                                                                                )
                                                                            }
                                                                            className="w-8 h-8 text-[10px] font-bold text-muted-foreground hover:bg-secondary transition-all"
                                                                        >
                                                                            {
                                                                                totalGroupPages
                                                                            }
                                                                        </button>
                                                                    </>
                                                                )}
                                                                <button
                                                                    onClick={() =>
                                                                        setCurrentGroupPage(
                                                                            (
                                                                                p
                                                                            ) =>
                                                                                Math.min(
                                                                                    totalGroupPages,
                                                                                    p +
                                                                                        1
                                                                                )
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        currentGroupPage ===
                                                                        totalGroupPages
                                                                    }
                                                                    className="p-2 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-all"
                                                                >
                                                                    <ChevronRight
                                                                        size={
                                                                            16
                                                                        }
                                                                    />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div
                        key="form"
                        className="flex-1 flex flex-col overflow-hidden bg-background"
                    >
                        {/* --- Form Header --- */}
                        <div className="h-24 shrink-0 border-b border-border flex items-center justify-between px-12 bg-card">
                            <div className="flex items-center gap-6">
                                <button
                                    onClick={() => window.history.back()}
                                    className="h-12 w-12 bg-secondary flex items-center justify-center text-muted-foreground hover:text-primary transition-all hover:bg-primary/10"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <div>
                                    <h2 className="text-xl font-medium text-primary tracking-[0.4em] uppercase">
                                        {editingProduct
                                            ? 'Edit Shoe'
                                            : 'Add New Shoe'}
                                    </h2>
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.14em] mt-1">
                                        Shoe Settings
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <Button
                                    variant="outline"
                                    onClick={() => setView('list')}
                                    className="h-12 px-8 text-[11px] font-medium uppercase tracking-[0.2em] border-border text-muted-foreground hover:bg-secondary"
                                >
                                    CANCEL
                                </Button>
                                {editingProduct && (
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            handleDeleteClick(editingProduct)
                                        }
                                        disabled={deleteMutation.isPending}
                                        className="h-12 px-6 text-[11px] font-medium uppercase tracking-[0.2em] border-destructive/40 text-destructive hover:bg-secondary hover:border-destructive/40 transition-all"
                                    >
                                        <Trash2 size={14} className="mr-2" />
                                        DELETE
                                    </Button>
                                )}
                                <Button
                                    onClick={handleSubmit}
                                    disabled={isSaving}
                                    className="h-12 px-10 bg-primary text-primary-foreground text-[11px] font-medium uppercase tracking-[0.2em] ring-inset hover:opacity-90 transition-all"
                                >
                                    {isSaving ? (
                                        <Loader2
                                            className="animate-spin mr-2"
                                            size={16}
                                        />
                                    ) : (
                                        <Save size={14} className="mr-2" />
                                    )}
                                    SAVE SHOE
                                </Button>
                            </div>
                        </div>

                        {/* --- 2-Panel Form Layout --- */}
                        <div className="flex-1 flex overflow-hidden bg-background">
                            {/* Main Content Area (Left) */}
                            <div className="flex-[2.5] overflow-y-auto p-8 attire-scrollbar space-y-6">
                                <div className="grid xl:grid-cols-2 gap-6">
                                    <Section
                                        title="General Information"
                                        icon={Package}
                                    >
                                        <div className="space-y-4">
                                            <Field
                                                label="SKU Code"
                                                hint="AUTO-GENERATE IF LEFT EMPTY"
                                            >
                                                <input
                                                    value={formData.sku}
                                                    onChange={(e) =>
                                                        setFormData({
                                                            ...formData,
                                                            sku: e.target.value.toUpperCase(),
                                                        })
                                                    }
                                                    className={`${inputBase} uppercase font-mono tracking-[0.14em]`}
                                                    placeholder="AUTO-GENERATE"
                                                />
                                            </Field>
                                            <Field
                                                label="Shoe Name"
                                                hint="* Required"
                                            >
                                                <input
                                                    required
                                                    value={formData.name}
                                                    onChange={(e) =>
                                                        setFormData({
                                                            ...formData,
                                                            name: e.target
                                                                .value,
                                                        })
                                                    }
                                                    className={`${inputBase} uppercase font-medium`}
                                                    placeholder="ENTER SHOE NAME..."
                                                />
                                            </Field>
                                            <Field
                                                label="Shoe Price"
                                                hint="Base shoe price"
                                            >
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        value={formData.price}
                                                        onChange={(e) =>
                                                            setFormData({
                                                                ...formData,
                                                                price: e.target
                                                                    .value,
                                                            })
                                                        }
                                                        className={`${inputBase} pl-10 text-lg font-mono tracking-tight`}
                                                    />
                                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-primary font-medium text-lg">
                                                        $
                                                    </span>
                                                </div>
                                            </Field>
                                            <Field
                                                label="Stock Quantity"
                                                hint={
                                                    formData.is_service
                                                        ? 'Service items do not track stock'
                                                        : 'Units in stock'
                                                }
                                            >
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={formData.stock_qty}
                                                    disabled={
                                                        formData.is_service
                                                    }
                                                    onChange={(e) =>
                                                        setFormData({
                                                            ...formData,
                                                            stock_qty:
                                                                e.target.value,
                                                        })
                                                    }
                                                    className={`${inputBase} font-mono tracking-tight`}
                                                    placeholder="0"
                                                />
                                            </Field>
                                            <Field
                                                label="Barcode"
                                                hint="Optional — scan or type"
                                            >
                                                <input
                                                    value={formData.barcode}
                                                    onChange={(e) =>
                                                        setFormData({
                                                            ...formData,
                                                            barcode:
                                                                e.target.value,
                                                        })
                                                    }
                                                    className={`${inputBase} uppercase font-mono tracking-[0.14em]`}
                                                    placeholder="SCAN OR TYPE..."
                                                />
                                            </Field>
                                        </div>
                                    </Section>

                                    <Section title="Name Preview" icon={Eye}>
                                        <div className="p-6 bg-secondary border border-dashed border-border h-full min-h-32 flex flex-col justify-center text-center space-y-2">
                                            <div className="text-[10px] font-medium text-primary/50 uppercase tracking-[0.14em] mb-2">
                                                Generated Display Name
                                            </div>
                                            <div className="text-xl font-mono font-medium text-foreground uppercase leading-snug">
                                                {formData.name ||
                                                    'PRODUCT NAME'}
                                                <br />
                                                <span className="text-primary text-base mt-1">
                                                    {(formData.attributes || [])
                                                        .filter((a) => a.value)
                                                        .map(
                                                            (a) =>
                                                                `-${a.value.toUpperCase()}`
                                                        )
                                                        .join(' ')}
                                                </span>
                                            </div>
                                        </div>
                                    </Section>
                                </div>

                                <Section
                                    title="Variants & Details"
                                    icon={Layers}
                                >
                                    <div className="space-y-4">
                                        {(formData.attributes || []).map(
                                            (attr, idx) => (
                                                <div
                                                    key={idx}
                                                    className="flex gap-4 items-end animate-in fade-in slide-in-from-left-2 transition-all"
                                                >
                                                    <div className="flex-1">
                                                        <Field label="Variant Type">
                                                            <input
                                                                value={attr.key}
                                                                onChange={(
                                                                    e
                                                                ) => {
                                                                    const newAttrs =
                                                                        [
                                                                            ...formData.attributes,
                                                                        ];
                                                                    newAttrs[
                                                                        idx
                                                                    ].key =
                                                                        e.target.value.toUpperCase();
                                                                    setFormData(
                                                                        {
                                                                            ...formData,
                                                                            attributes:
                                                                                newAttrs,
                                                                        }
                                                                    );
                                                                }}
                                                                className={`${inputBase} font-bold uppercase text-xs`}
                                                                placeholder="E.G. FABRIC"
                                                            />
                                                        </Field>
                                                    </div>
                                                    <div className="flex-2">
                                                        <Field label="Variant Option">
                                                            <input
                                                                value={
                                                                    attr.value
                                                                }
                                                                onChange={(
                                                                    e
                                                                ) => {
                                                                    const newAttrs =
                                                                        [
                                                                            ...formData.attributes,
                                                                        ];
                                                                    newAttrs[
                                                                        idx
                                                                    ].value =
                                                                        e.target.value.toUpperCase();
                                                                    setFormData(
                                                                        {
                                                                            ...formData,
                                                                            attributes:
                                                                                newAttrs,
                                                                        }
                                                                    );
                                                                }}
                                                                className={`${inputBase} font-bold uppercase text-xs`}
                                                                placeholder="E.G. SCABAL DIAMOND CHIP"
                                                            />
                                                        </Field>
                                                    </div>
                                                    <button
                                                        onClick={() =>
                                                            setFormData({
                                                                ...formData,
                                                                attributes:
                                                                    formData.attributes.filter(
                                                                        (
                                                                            _,
                                                                            i
                                                                        ) =>
                                                                            i !==
                                                                            idx
                                                                    ),
                                                            })
                                                        }
                                                        className="h-[48px] w-[48px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-all bg-secondary border border-border hover:text-destructive hover:border-destructive/40 shrink-0"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            )
                                        )}
                                        <button
                                            onClick={() =>
                                                setFormData({
                                                    ...formData,
                                                    attributes: [
                                                        ...(formData.attributes ||
                                                            []),
                                                        { key: '', value: '' },
                                                    ],
                                                })
                                            }
                                            className="w-full flex items-center justify-center gap-2 bg-secondary hover:bg-secondary text-muted-foreground hover:text-foreground py-4 text-xs font-medium uppercase tracking-[0.14em] transition-all border border-dashed border-border"
                                        >
                                            <Plus size={14} /> Add Detail
                                        </button>
                                    </div>
                                </Section>

                                {!editingProduct && (
                                    <div className="pt-2">
                                        {renderMatrixGrid()}
                                    </div>
                                )}
                            </div>

                            {/* Sidebar Config Area (Right) */}
                            <div className="w-[340px] shrink-0 border-l border-border/50 bg-card/50 overflow-y-auto attire-scrollbar p-6 space-y-6">
                                <Section title="Status & Visibility" icon={Eye}>
                                    <div className="space-y-3">
                                        <div className="p-4 bg-card border border-border">
                                            <label className="flex cursor-pointer items-start gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData((f) => ({
                                                            ...f,
                                                            is_active:
                                                                !f.is_active,
                                                        }))
                                                    }
                                                    aria-pressed={
                                                        formData.is_active
                                                    }
                                                    className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center border transition-colors duration-150 ${
                                                        formData.is_active
                                                            ? 'border-primary bg-primary'
                                                            : 'border-border hover:border-foreground/40'
                                                    }`}
                                                >
                                                    {formData.is_active && (
                                                        <Check
                                                            size={11}
                                                            strokeWidth={3}
                                                            className="text-primary-foreground"
                                                        />
                                                    )}
                                                </button>
                                                <div>
                                                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-foreground">
                                                        Active Product
                                                    </span>
                                                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-[0.14em] mt-0.5">
                                                        Uncheck to archive
                                                    </p>
                                                </div>
                                            </label>
                                        </div>
                                        <div className="p-4 bg-card border border-border">
                                            <label className="flex cursor-pointer items-start gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData((f) => ({
                                                            ...f,
                                                            is_service:
                                                                !f.is_service,
                                                            stock_qty:
                                                                !f.is_service
                                                                    ? ''
                                                                    : f.stock_qty,
                                                        }))
                                                    }
                                                    aria-pressed={
                                                        formData.is_service
                                                    }
                                                    className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center border transition-colors duration-150 ${
                                                        formData.is_service
                                                            ? 'border-primary bg-primary'
                                                            : 'border-border hover:border-foreground/40'
                                                    }`}
                                                >
                                                    {formData.is_service && (
                                                        <Check
                                                            size={11}
                                                            strokeWidth={3}
                                                            className="text-primary-foreground"
                                                        />
                                                    )}
                                                </button>
                                                <div>
                                                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-foreground">
                                                        Service Item
                                                    </span>
                                                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-[0.14em] mt-0.5">
                                                        Does not track stock
                                                    </p>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                </Section>

                                <Section title="Product Image" icon={Eye}>
                                    <div className="space-y-3">
                                        {formData.image_path && (
                                            <div className="relative overflow-hidden border border-border">
                                                <img
                                                    src={formData.image_path}
                                                    alt="Product preview"
                                                    className="w-full h-40 object-cover"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData((f) => ({
                                                            ...f,
                                                            image_path: '',
                                                        }))
                                                    }
                                                    className="absolute top-2 right-2 p-1.5 bg-foreground/80 text-background hover:text-destructive transition-all"
                                                    title="Remove image"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            id="product-image-input"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleImageUpload}
                                        />
                                        <Button
                                            type="button"
                                            onClick={() =>
                                                document
                                                    .getElementById(
                                                        'product-image-input'
                                                    )
                                                    ?.click()
                                            }
                                            disabled={uploading}
                                            variant="outline"
                                            className="w-full h-10 border border-border text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground hover:bg-secondary transition-all"
                                        >
                                            {uploading ? (
                                                <Loader2
                                                    className="animate-spin mr-2"
                                                    size={14}
                                                />
                                            ) : (
                                                <Upload
                                                    size={14}
                                                    className="mr-2"
                                                />
                                            )}
                                            {formData.image_path
                                                ? 'CHANGE IMAGE'
                                                : 'UPLOAD IMAGE'}
                                        </Button>
                                    </div>
                                </Section>

                                <Section title="Organization" icon={FolderPlus}>
                                    <div className="space-y-4">
                                        <Field label="Product Group">
                                            {isCreatingGroup ? (
                                                <div className="flex gap-2">
                                                    <input
                                                        type="text"
                                                        value={newGroupName}
                                                        onChange={(e) =>
                                                            setNewGroupName(
                                                                e.target.value.toUpperCase()
                                                            )
                                                        }
                                                        onKeyDown={(e) => {
                                                            if (
                                                                e.key ===
                                                                    'Enter' &&
                                                                newGroupName.trim()
                                                            ) {
                                                                setFormData({
                                                                    ...formData,
                                                                    category:
                                                                        newGroupName.trim(),
                                                                });
                                                                setIsCreatingGroup(
                                                                    false
                                                                );
                                                                setNewGroupName(
                                                                    ''
                                                                );
                                                            }
                                                            if (
                                                                e.key ===
                                                                'Escape'
                                                            ) {
                                                                setIsCreatingGroup(
                                                                    false
                                                                );
                                                                setNewGroupName(
                                                                    ''
                                                                );
                                                            }
                                                        }}
                                                        autoFocus
                                                        className="flex-1 min-w-0 bg-card border border-border focus:border-primary px-4 py-3 text-[13px] font-medium uppercase outline-none transition-all text-foreground"
                                                        placeholder="ENTER GROUP NAME..."
                                                    />
                                                    <button
                                                        onClick={() => {
                                                            if (
                                                                newGroupName.trim()
                                                            ) {
                                                                setFormData({
                                                                    ...formData,
                                                                    category:
                                                                        newGroupName.trim(),
                                                                });
                                                                setIsCreatingGroup(
                                                                    false
                                                                );
                                                                setNewGroupName(
                                                                    ''
                                                                );
                                                            }
                                                        }}
                                                        className="px-3 py-3 bg-primary text-primary-foreground hover:opacity-90 transition-all"
                                                    >
                                                        <Check size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setIsCreatingGroup(
                                                                false
                                                            );
                                                            setNewGroupName('');
                                                        }}
                                                        className="px-3 py-3 bg-secondary text-muted-foreground hover:bg-secondary hover:text-destructive transition-all"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <BespokeSelect
                                                    value={formData.category}
                                                    options={[
                                                        ...categories.filter(
                                                            (c) =>
                                                                c !==
                                                                'ALL GROUPS'
                                                        ),
                                                        {
                                                            label: '+ Create New Group',
                                                            value: 'NEW_GROUP',
                                                            isAction: true,
                                                        },
                                                    ]}
                                                    onChange={(val) =>
                                                        setFormData({
                                                            ...formData,
                                                            category: val,
                                                        })
                                                    }
                                                    onAction={() =>
                                                        setIsCreatingGroup(true)
                                                    }
                                                    placeholder="SELECT GROUP"
                                                />
                                            )}
                                        </Field>
                                    </div>
                                </Section>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* --- Floating Command Bar --- */}
            {selectedIds.size > 0 && view === 'list' && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-80">
                    <div className="bg-secondary px-6 h-14 flex items-center gap-6 border border-primary/20 ring-inset transition-all duration-300">
                        <div className="flex items-center gap-3 pr-6 border-r border-border">
                            <div className="bg-primary text-primary-foreground text-[10px] font-medium h-6 w-6 flex items-center justify-center">
                                {selectedIds.size}
                            </div>
                            <span className="text-primary text-[10px] font-medium uppercase tracking-[0.2em] whitespace-nowrap">
                                Selected
                            </span>
                        </div>
                        <div className="flex items-center gap-6">
                            <button
                                onClick={handleBulkEditClick}
                                className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors group"
                            >
                                <Command
                                    size={12}
                                    className="group-hover:scale-110 transition-transform"
                                />
                                <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
                                    Bulk Edit
                                </span>
                            </button>
                            <div className="w-px h-4 bg-secondary" />
                            <button
                                onClick={() =>
                                    handlePrintLabels(selectedProducts)
                                }
                                className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors group"
                            >
                                <Printer
                                    size={12}
                                    className="group-hover:scale-110 transition-transform"
                                />
                                <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
                                    Print Labels
                                </span>
                            </button>
                            <div className="w-px h-4 bg-secondary" />
                            <button
                                onClick={async () => {
                                    const count = selectedIds.size;
                                    const ok = await confirm({
                                        title: `Deactivate ${count} selected shoe${count > 1 ? 's' : ''}?`,
                                        message:
                                            'They will be hidden from the store.',
                                        confirmLabel: 'Deactivate',
                                        cancelLabel: 'Cancel',
                                        danger: true,
                                    });
                                    if (!ok) return;
                                    bulkArchiveMutation.mutate({
                                        product_ids: Array.from(selectedIds),
                                    });
                                }}
                                className="flex items-center gap-2 text-destructive hover:text-destructive transition-colors group"
                            >
                                <Trash2
                                    size={12}
                                    className="group-hover:scale-110 transition-transform"
                                />
                                <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
                                    Delete
                                </span>
                            </button>
                            <div className="w-px h-4 bg-secondary" />
                            <button
                                onClick={() =>
                                    setSelectedProductsMap(new Map())
                                }
                                className="text-muted-foreground hover:text-primary text-[9px] font-medium uppercase tracking-[0.2em]"
                            >
                                Clear
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {barcodePrintProducts.length > 0 && (
                <BarcodePrintModal
                    products={barcodePrintProducts}
                    onClose={() => setBarcodePrintProducts([])}
                    formatPrice={formatPrice}
                />
            )}
        </div>
    );
};

export default ProductsPage;
