import React, {
    useState,
    useMemo,
    useCallback,
    useEffect,
    useRef,
} from 'react';
import {
    useQuery,
    useMutation,
    useQueryClient,
    keepPreviousData,
} from '@tanstack/react-query';
import axios from 'axios';
import {
    X,
    Plus,
    Edit,
    Trash2,
    Hash,
    DollarSign,
    Layers,
    Check,
    CheckCircle,
    ChevronDown,
    Archive,
    ChevronLeft,
    ChevronRight,
    Search,
    Package,
    Download,
    Upload,
    Tag,
    Command,
    AlertCircle,
    ArrowUp,
    ArrowDown,
    Keyboard,
    Save,
    Box,
    Eye,
    FolderPlus,
    Coffee,
    GlassWater,
    Droplets,
    Flame,
    IceCream2,
    Wine,
    Beer,
    RefreshCw,
    AlertTriangle,
    Cookie,
    Milk,
    Star,
    Award,
    Zap,
    Filter,
    BarChart3,
    TrendingUp,
    Info,
    MoreVertical,
    Loader2,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/helpers/format';
import { useAdmin } from './AdminContext';
import {
    Section,
    Field,
    inputBase,
    SidebarSection,
} from './common/FormPrimitives';
import { useConfirm } from '@/components/ui/confirm-dialog';
import HouseSelect from '../../common/HouseSelect';
import ModernModal from '../../common/ModernModal';
import RowCheckbox from '../../common/RowCheckbox';

/* ─── Category Icons Map ──────────────────────────────────── */
const CATEGORY_ICONS = {
    Espresso: Flame,
    Cold: IceCream2,
    Tea: GlassWater,
    Blend: Droplets,
    Coffee: Coffee,
    SIGNATURES: Star,
    CLASSICS: Award,
    Gin: Zap,
    Whisky: Flame,
    Rum: Wine,
    Vodka: Droplets,
    'Tequila & Mezcal': Zap,
    SOFT_DRINKS: GlassWater,
    BEER: Beer,
    SNACKS: Cookie,
    WINE: Wine,
    GRAB: Milk,
};
const getCatIcon = (cat) => CATEGORY_ICONS[cat] || Coffee;

/* ─── Category Color Map ──────────────────────────────────── */
const CATEGORY_COLORS = {
    Espresso: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
    Cold: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
    Tea: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-foreground',
        fill: 'fill-current',
    },
    Blend: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
    SIGNATURES: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
    CLASSICS: {
        bg: 'bg-secondary',
        border: 'border-destructive/40',
        text: 'text-destructive',
        fill: 'fill-current',
    },
    Gin: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
    Whisky: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
    Rum: {
        bg: 'bg-secondary',
        border: 'border-destructive/40',
        text: 'text-destructive',
        fill: 'fill-current',
    },
    SNACKS: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
    default: {
        bg: 'bg-secondary',
        border: 'border-border',
        text: 'text-muted-foreground',
        fill: 'fill-current',
    },
};
const getCategoryColor = (cat) =>
    CATEGORY_COLORS[cat] || CATEGORY_COLORS.default;

/* ─── Animations ──────────────────────────────────────────── */

const BespokeSelect = ({
    value,
    options,
    onChange,
    onAction,
    placeholder = 'Select...',
    className = '',
    direction = 'down',
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [calculatedDirection, setCalculatedDirection] = useState(direction);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (isOpen && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            if (spaceBelow < 300) setCalculatedDirection('up');
            else setCalculatedDirection('down');
        }
    }, [isOpen]);

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full bg-secondary p-4 text-[11px] font-medium outline-none border border-border focus:border-primary transition-all uppercase text-foreground flex items-center justify-between group"
            >
                <span
                    className={
                        !value ? 'text-muted-foreground truncate' : 'truncate'
                    }
                >
                    {value || placeholder}
                </span>
                <ChevronDown
                    size={14}
                    className={`text-primary shrink-0 transition-colors duration-300 ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>
            {isOpen && (
                <div
                    className={`absolute z-100 min-w-full w-max max-w-[300px] mt-2 bg-card border-2 border-border   overflow-hidden py-2 ${calculatedDirection === 'up' ? 'bottom-full mb-2' : ''}`}
                >
                    <div className="max-h-75 overflow-y-auto attire-scrollbar">
                        {options.map((option, i) => {
                            if (!option) return null;
                            const isString = typeof option === 'string';
                            const label = isString ? option : option.label;
                            const val = isString ? option : option.value;
                            const isAction = !isString && option.isAction;

                            return (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => {
                                        if (isAction && onAction) {
                                            onAction(val);
                                        } else {
                                            onChange(val);
                                            setIsOpen(false);
                                        }
                                    }}
                                    className={`w-full px-5 py-4 text-left text-[11px] font-medium uppercase tracking-[0.14em] transition-colors flex items-center justify-between group
                                            ${
                                                val === value
                                                    ? 'bg-primary/5 text-primary'
                                                    : isAction
                                                      ? 'text-primary border-t-2 border-border mt-2'
                                                      : 'text-muted-foreground hover:bg-secondary'
                                            }`}
                                >
                                    <span>{label}</span>
                                    {val === value && <Check size={14} />}
                                    {isAction && <Plus size={14} />}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

const FilterDropdown = ({
    label,
    icon: Icon,
    value,
    options,
    onChange,
    className = '',
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find((opt) => opt.value === value);

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center gap-2 px-4 py-2.5  border transition-all text-[11px] font-medium uppercase tracking-[0.14em] whitespace-nowrap
                    ${
                        isOpen
                            ? 'bg-primary text-primary-foreground  border-transparent  scale-[1.02]'
                            : 'bg-secondary border-border text-muted-foreground hover:border-primary/30 hover:text-primary'
                    }`}
            >
                <Icon
                    size={14}
                    className={
                        isOpen
                            ? 'text-primary-foreground '
                            : 'text-muted-foreground'
                    }
                />
                <span>{selectedOption ? selectedOption.label : label}</span>
                <ChevronDown
                    size={14}
                    className={`transition-colors duration-300 ${isOpen ? 'rotate-180' : 'opacity-40'}`}
                />
            </button>

            {isOpen && (
                <div className="absolute right-0 md:left-0 z-[100] mt-2 min-w-[200px] bg-card border-2 border-border overflow-hidden py-2">
                    <div className="max-h-80 overflow-y-auto attire-scrollbar">
                        {options.map((option, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                className={`w-full px-5 py-3.5 text-left text-[10px] font-medium uppercase tracking-[0.14em] transition-all flex items-center justify-between group
                                        ${
                                            option.value === value
                                                ? 'bg-primary/5 text-primary'
                                                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                                        }`}
                            >
                                <span>{option.label}</span>
                                {option.value === value && <Check size={14} />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

const QuickEditCell = ({ value, prefix, onSave, onClose }) => {
    const [val, setVal] = useState(value);
    const inputRef = useRef(null);

    useEffect(() => {
        if (inputRef.current) inputRef.current.focus();
    }, []);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            onSave(val);
            onClose();
        } else if (e.key === 'Escape') {
            onClose();
        }
    };

    return (
        <div className="absolute inset-0 z-50 bg-secondary flex items-center px-4 ring-inset ring-primary translate-y-0">
            {prefix && (
                <span className="text-[14px] font-medium text-primary mr-2">
                    {prefix}
                </span>
            )}
            <input
                ref={inputRef}
                value={val}
                onChange={(e) => setVal(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={onClose}
                className="flex-1 bg-transparent border-none outline-none text-[15.5px] font-medium text-foreground"
            />
            <div className="flex items-center gap-1 ml-2">
                <div className="px-2 py-1 bg-secondary border border-border text-[10px] font-medium uppercase text-primary">
                    Enter: Save
                </div>
            </div>
        </div>
    );
};

const DrinkRow = React.memo(
    ({
        drink,
        isSelected,
        isFocused,
        quickEditField,
        onToggleSelect,
        onFocus,
        onEdit,
        onQuickEdit,
        onUpdateField,
        performanceMode,
    }) => {
        const d = drink;
        const CatIcon = getCatIcon(d.category);
        const colorScheme = getCategoryColor(d.category);
        const isOut = d.stock_qty <= 0 && !d.is_service;

        return (
            <React.Fragment>
                <tr
                    id={`row-${d.id}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        onFocus(isFocused ? null : d.id);
                    }}
                    onDoubleClick={(e) => {
                        e.stopPropagation();
                        onEdit(d);
                    }}
                    className={`group cursor-pointer border-b border-border ${isSelected ? 'bg-primary/5' : performanceMode ? '' : 'hover:bg-black/[0.01] '} ${isFocused ? 'bg-black/[0.03] ' : ''}`}
                >
                    <td className="px-4 py-3 text-center relative">
                        {isFocused && (
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                        )}
                        <RowCheckbox
                            checked={isSelected}
                            onToggle={() => onToggleSelect(d.id)}
                            label={`Select ${d.name || d.sku || 'drink'}`}
                            className={performanceMode ? 'transition-none' : ''}
                        />
                    </td>
                    <td className="px-4 py-3 text-center border-l-2 border-border">
                        <div className="flex items-center justify-center gap-2">
                            <div
                                className={`w-2 h-2   ${!d.is_active ? 'bg-secondary ' : d.stock_qty > 0 || d.is_service ? 'bg-secondary ' : 'bg-secondary '}`}
                            />
                        </div>
                    </td>
                    <td className="px-5 py-3 font-mono font-medium tracking-tighter text-primary uppercase text-[12px] border-l-2 border-border text-center">
                        {d.sku || '—'}
                    </td>
                    <td className="px-6 py-3 border-l-2 border-border overflow-hidden">
                        <div className="flex items-center gap-3 leading-tight truncate">
                            <div
                                className={`w-8 h-8  flex items-center justify-center shrink-0 ${colorScheme.bg} border ${colorScheme.border}`}
                            >
                                {d.image_path ? (
                                    <img
                                        src={d.image_path}
                                        alt={d.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <CatIcon
                                        size={14}
                                        className={colorScheme.text}
                                    />
                                )}
                            </div>
                            <span
                                className={`font-medium uppercase tracking-wider ${performanceMode ? '' : 'group-hover:text-primary transition-colors'} text-[14px] truncate flex items-center gap-2 ${!d.is_active ? 'text-muted-foreground opacity-50 line-through' : 'text-foreground'}`}
                            >
                                {d.name}
                                {!d.is_active && (
                                    <span className="text-[9px] px-1.5 py-0.5 bg-secondary text-muted-foreground uppercase tracking-[0.14em] no-underline">
                                        Archived
                                    </span>
                                )}
                            </span>
                        </div>
                    </td>
                    <td className="px-5 py-3 border-l-2 border-border text-center">
                        <span
                            className={`inline-block max-w-[100px] truncate px-2 py-0.5 ${colorScheme.bg} text-[9px] font-medium ${colorScheme.text}  uppercase tracking-[0.2em] border ${colorScheme.border} whitespace-nowrap`}
                            title={d.category}
                        >
                            {d.category}
                        </span>
                    </td>
                    <td
                        className={`px-6 py-3 text-right font-mono font-medium relative text-[20px] border-l-2 border-border ${isOut ? 'text-destructive' : 'text-foreground'}`}
                    >
                        {isFocused && quickEditField === 'stock' ? (
                            <QuickEditCell
                                value={d.stock_qty}
                                onSave={(val) =>
                                    onUpdateField(d.id, { stock_qty: val })
                                }
                                onClose={() => onQuickEdit(null)}
                            />
                        ) : (
                            <div className="flex items-center justify-end gap-1">
                                <span className="drop-">
                                    {d.is_service ? '∞' : d.stock_qty}
                                </span>
                                {!d.is_service && (
                                    <Box size={14} className="opacity-60" />
                                )}
                            </div>
                        )}
                    </td>
                    <td className="px-8 py-3 text-center font-mono font-medium text-foreground text-[16px] relative border-l-2 border-border">
                        {isFocused && quickEditField === 'price' ? (
                            <QuickEditCell
                                value={d.price}
                                prefix="$"
                                onSave={(val) =>
                                    onUpdateField(d.id, { price: val })
                                }
                                onClose={() => onQuickEdit(null)}
                            />
                        ) : (
                            formatPrice(d.price)
                        )}
                    </td>
                </tr>
            </React.Fragment>
        );
    }
);

/* ─── Main Component ──────────────────────────────────────── */
export default function DrinkManager() {
    const queryClient = useQueryClient();
    const {
        activeOutlet,
        performanceMode,
        OUTLET_CONFIG,
        stats: apiStats,
    } = useAdmin();

    // State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
    const [bulkProducts, setBulkProducts] = useState([]);
    const [bulkBatchCategory, setBulkBatchCategory] = useState('');
    const [bulkBatchPriceType, setBulkBatchPriceType] = useState('set'); // 'set', 'fixed_inc', 'fixed_dec', 'percent_inc', 'percent_dec'
    const [bulkBatchPriceVal, setBulkBatchPriceVal] = useState('');
    const [bulkBatchStockVal, setBulkBatchStockVal] = useState('');
    const [editingDrink, setEditingDrink] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [page, setPage] = useState(1);
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [filters, setFilters] = useState({
        search: '',
        category: '',
        status: 'active',
        stockStatus: '',
    });

    // High Performance Matrix State
    const [selectedDrinksMap, setSelectedDrinksMap] = useState({});
    const [focusedId, setFocusedId] = useState(null);
    const [quickEditField, setQuickEditField] = useState(null);

    const [formData, setFormData] = useState({
        sku: '',
        name: '',
        price: '',
        stock_qty: '',
        category: '',
        is_active: true,
        is_service: false,
        image_path: '',
    });
    const [uploading, setUploading] = useState(false);
    const [toast, setToast] = useState(null);
    const { confirm } = useConfirm();
    const [newCategoryRow, setNewCategoryRow] = useState(null);
    const [newCategoryValue, setNewCategoryValue] = useState('');

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        const formDataUpload = new FormData();
        formDataUpload.append('image', file);

        try {
            const response = await axios.post(
                '/api/v1/admin/images/upload',
                formDataUpload,
                {
                    headers: { 'Content-Type': 'multipart/form-data' },
                }
            );
            setFormData((prev) => ({ ...prev, image_path: response.data.url }));
        } catch (err) {
            console.error('Upload Failed:', err);
            setToast({ type: 'error', message: 'Failed to upload image' });
            setTimeout(() => setToast(null), 3000);
        } finally {
            setUploading(false);
        }
    };

    // Auto-dismiss toasts
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(timer);
    }, [toast]);

    // Centralized modal close — always resets everything
    const closeModal = useCallback(() => {
        setIsModalOpen(false);
        setIsSaving(false);
        // Delay state reset so the exit animation plays with current data
        setTimeout(() => {
            setEditingDrink(null);
            setFormData({
                sku: '',
                name: '',
                price: '',
                stock_qty: '',
                category: '',
                is_active: true,
                is_service: false,
                image_path: '',
            });
            setIsCreatingCategory(false);
            setNewCategoryName('');
        }, 200);
    }, []);

    // API Query
    const { data, isLoading } = useQuery({
        queryKey: ['admin-drinks', page, filters, activeOutlet],
        queryFn: async () => {
            const params = {
                page,
                status: filters.status,
                category: filters.category,
                search: filters.search,
                stock_status: filters.stockStatus,
                outlet: activeOutlet,
            };
            const res = await axios.get('/api/v1/admin/pos/products', {
                params,
                headers: { 'X-Active-Outlet': activeOutlet },
            });
            return res.data;
        },
        staleTime: 1000 * 15,
        placeholderData: keepPreviousData,
    });

    // Reset page and filters when outlet changes to maintain consistency
    useEffect(() => {
        setPage(1);
        setFilters((f) => ({ ...f, category: '', stockStatus: '' }));
        setSelectedDrinksMap({});
        setFocusedId(null);
    }, [activeOutlet]);

    // Prefetch for inactive outlets to make switching instant
    useEffect(() => {
        const otherOutlets = Object.keys(
            OUTLET_CONFIG || { attire_lounge: 1, caffeine: 1, kravat: 1 }
        ).filter((o) => o !== activeOutlet);
        otherOutlets.forEach((outlet) => {
            queryClient.prefetchQuery({
                queryKey: [
                    'admin-drinks',
                    1,
                    {
                        status: 'active',
                        category: '',
                        search: '',
                        stockStatus: '',
                    },
                    outlet,
                ],
                queryFn: async () => {
                    const params = {
                        page: 1,
                        status: 'active',
                        category: '',
                        search: '',
                        stockStatus: '',
                        outlet,
                    };
                    const res = await axios.get('/api/v1/admin/pos/products', {
                        params,
                        headers: { 'X-Active-Outlet': outlet },
                    });
                    return res.data;
                },
                staleTime: 5 * 60 * 1000,
            });
        });
    }, [activeOutlet, queryClient, OUTLET_CONFIG]);

    // Independent category fetching to prevent filter list shrinking
    const { data: categoryData } = useQuery({
        queryKey: ['admin-categories', activeOutlet],
        queryFn: async () => {
            const res = await axios.get(
                '/api/v1/admin/pos/products/categories',
                {
                    headers: { 'X-Active-Outlet': activeOutlet },
                }
            );
            return res.data;
        },
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    const categories = useMemo(() => {
        const remoteCats = Array.isArray(categoryData)
            ? categoryData
            : Array.isArray(categoryData?.data)
              ? categoryData.data
              : [];
        let baseCategories = [];
        if (activeOutlet === 'caffeine') {
            baseCategories = ['Espresso', 'Cold', 'Tea', 'Blend'];
        }
        return [...baseCategories, ...remoteCats]
            .filter((v, i, a) => a.indexOf(v) === i)
            .sort();
    }, [categoryData, activeOutlet]);

    const drinks = data?.data || [];
    const meta = data?.meta || data || {};

    const stats = useMemo(
        () => ({
            total: apiStats?.pos_products ?? (meta.total || drinks.length),
            active:
                apiStats?.pos_active_products ?? (meta.total || drinks.length),
            lowStock:
                apiStats?.low_stock ??
                drinks.filter(
                    (d) => d.stock_qty <= 5 && d.stock_qty > 0 && !d.is_service
                ).length,
            outOfStock:
                apiStats?.out_of_stock ??
                drinks.filter((d) => d.stock_qty <= 0 && !d.is_service).length,
            unlimited: drinks.filter((d) => d.is_service).length,
        }),
        [drinks, meta.total, apiStats]
    );

    // Grouping should happen on the API results directly to maintain pagination integrity
    const groupedByCategory = useMemo(() => {
        const groups = {};
        drinks.forEach((d) => {
            const cat = d.category || 'Uncategorized';
            if (!groups[cat]) groups[cat] = { name: cat, items: [] };
            groups[cat].items.push(d);
        });
        return Object.values(groups).sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }, [drinks]);

    // Mutations
    const mutation = useMutation({
        mutationFn: async (payload) => {
            const data = { ...payload };

            // Clean up fields that aren't in the backend validation schema
            delete data.status; // Not a validated field
            delete data.outlet; // Sent via header, not body

            // Clean up empty optional fields to prevent Laravel validation 422s
            if (!data.sku) delete data.sku;
            if (data.image_path === '') data.image_path = null;
            if (
                data.price === '' ||
                data.price === null ||
                data.price === undefined
            )
                delete data.price;
            if (
                data.stock_qty === '' ||
                data.stock_qty === null ||
                data.stock_qty === undefined
            )
                data.stock_qty = 0;
            if (data.category === '') delete data.category;

            if (editingDrink) {
                return axios.put(
                    `/api/v1/admin/pos/products/${editingDrink.id}`,
                    data
                );
            }
            return axios.post('/api/v1/admin/pos/products', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-drinks'] });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            closeModal();
            setToast({ message: `Drink saved successfully!`, type: 'success' });
        },
        onError: (err) => {
            setIsSaving(false);
            const errors = err.response?.data?.errors;
            let detail = '';
            if (errors) {
                detail =
                    ': ' +
                    Object.values(errors)
                        .map((e) => e.join(', '))
                        .join(' | ');
            }
            console.error('Validation Errors:', errors);
            setToast({
                message:
                    (err.response?.data?.message || 'Failed to save drink.') +
                    detail,
                type: 'error',
            });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id) =>
            axios.delete(`/api/v1/admin/pos/products/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-drinks'] });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            setToast({
                message: 'Drink deleted successfully!',
                type: 'success',
            });
            setSelectedDrinksMap({});
        },
        onError: (err) => {
            setToast({
                message:
                    err.response?.data?.message || 'Failed to delete drink.',
                type: 'error',
            });
        },
    });

    const bulkDeactivateMutation = useMutation({
        mutationFn: (ids) =>
            axios.post('/api/v1/admin/pos/products/bulk-deactivate', {
                product_ids: ids,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-drinks'] });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            setToast({
                message: 'Selected drinks deactivated.',
                type: 'success',
            });
            setSelectedDrinksMap({});
        },
        onError: (err) => {
            setToast({
                message: err.response?.data?.message || 'Failed to deactivate.',
                type: 'error',
            });
        },
    });

    const bulkRestoreMutation = useMutation({
        mutationFn: (ids) =>
            axios.post('/api/v1/admin/pos/products/bulk-restore', {
                product_ids: ids,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-drinks'] });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            setToast({ message: 'Selected drinks restored.', type: 'success' });
            setSelectedDrinksMap({});
        },
        onError: (err) => {
            setToast({
                message: err.response?.data?.message || 'Failed to restore.',
                type: 'error',
            });
        },
    });

    const bulkDeleteMutation = useMutation({
        mutationFn: (ids) =>
            axios.post('/api/v1/admin/pos/products/bulk-delete', {
                product_ids: ids,
            }),
        onSuccess: (_, ids) => {
            queryClient.invalidateQueries({ queryKey: ['admin-drinks'] });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            setToast({
                message: `${ids.length} drink(s) permanently deleted.`,
                type: 'success',
            });
            setSelectedDrinksMap({});
        },
        onError: (err) => {
            setToast({
                message: err.response?.data?.message || 'Failed to delete.',
                type: 'error',
            });
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) =>
            axios.put(`/api/v1/admin/pos/products/${id}`, {
                ...data,
                outlet: activeOutlet,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-drinks'] });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            setQuickEditField(null);
        },
    });

    // Handlers
    // Selection state helpers
    const selectedCount = useMemo(
        () => Object.keys(selectedDrinksMap).length,
        [selectedDrinksMap]
    );

    const toggleSelect = useCallback(
        (drinkOrId) => {
            setSelectedDrinksMap((prev) => {
                const next = { ...prev };
                const id =
                    typeof drinkOrId === 'object' ? drinkOrId.id : drinkOrId;
                if (next[id]) {
                    delete next[id];
                } else {
                    const drink =
                        typeof drinkOrId === 'object'
                            ? drinkOrId
                            : drinks.find((d) => d.id === id);
                    if (drink) {
                        next[id] = drink;
                    }
                }
                return next;
            });
        },
        [drinks]
    );

    const handleSelectAll = () => {
        const allOnPageSelected =
            drinks.length > 0 && drinks.every((d) => !!selectedDrinksMap[d.id]);
        setSelectedDrinksMap((prev) => {
            const next = { ...prev };
            drinks.forEach((d) => {
                if (allOnPageSelected) {
                    delete next[d.id];
                } else {
                    next[d.id] = d;
                }
            });
            return next;
        });
    };

    const handleBulkDeactivate = async () => {
        const ids = Object.keys(selectedDrinksMap).map(Number);
        if (ids.length === 0) return;
        const ok = await confirm({
            title: `Deactivate ${ids.length} selected drink${ids.length === 1 ? '' : 's'}?`,
            message:
                'They come off the till but stay in the catalogue, and can be restored.',
            confirmLabel: 'Deactivate',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        bulkDeactivateMutation.mutate(ids);
    };

    const handleBulkRestore = async () => {
        const ids = Object.keys(selectedDrinksMap).map(Number);
        if (ids.length === 0) return;
        const ok = await confirm({
            title: `Restore ${ids.length} selected drink${ids.length === 1 ? '' : 's'}?`,
            message: 'They go back on the till.',
            confirmLabel: 'Restore',
            cancelLabel: 'Cancel',
        });
        if (!ok) return;
        bulkRestoreMutation.mutate(ids);
    };

    const handleBulkDelete = async () => {
        const ids = Object.keys(selectedDrinksMap).map(Number);
        if (ids.length === 0) return;
        const ok = await confirm({
            title: `Permanently delete ${ids.length} drink${ids.length === 1 ? '' : 's'}?`,
            message:
                'This cannot be undone. They are removed from the database, not archived.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        bulkDeleteMutation.mutate(ids);
    };

    const bulkUpdateProductsMutation = useMutation({
        mutationFn: async (updatedProducts) => {
            const payload = {
                products: updatedProducts.map((p) => ({
                    id: p.id,
                    sku: p.sku || '',
                    name: p.name || '',
                    price: p.price !== '' ? parseFloat(p.price) : null,
                    stock_qty: p.is_service
                        ? 0
                        : p.stock_qty !== ''
                          ? parseInt(p.stock_qty, 10)
                          : 0,
                    category: p.category || '',
                    is_active: p.is_active,
                    is_service: p.is_service,
                })),
            };
            return axios.post(
                '/api/v1/admin/pos/products/bulk-update',
                payload,
                {
                    headers: { 'X-Active-Outlet': activeOutlet },
                }
            );
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-drinks'] });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            setIsBulkEditOpen(false);
            setSelectedDrinksMap({});
            setToast({
                message: 'Beverages bulk updated successfully!',
                type: 'success',
            });
        },
        onError: (err) => {
            const errors = err.response?.data?.errors;
            let detail = '';
            if (errors) {
                detail =
                    ': ' +
                    Object.values(errors)
                        .map((e) => e.join(', '))
                        .join(' | ');
            }
            setToast({
                message:
                    (err.response?.data?.message ||
                        'Failed to update beverages.') + detail,
                type: 'error',
            });
        },
    });

    const handleBulkEditOpen = () => {
        const stored = Object.values(selectedDrinksMap);
        if (stored.length === 0) return;
        const selectedDrinks = stored.map((d) => ({
            id: d.id,
            sku: d.sku || '',
            name: d.name || '',
            price: d.price ?? '',
            stock_qty: d.stock_qty ?? 0,
            category: d.category || '',
            is_active: d.is_active ?? true,
            is_service: d.is_service ?? false,
            image_path: d.image_path || '',
        }));
        setBulkProducts(selectedDrinks);
        setBulkBatchCategory('');
        setBulkBatchPriceType('set');
        setBulkBatchPriceVal('');
        setBulkBatchStockVal('');
        setIsBulkEditOpen(true);
    };

    const applyCategoryToAll = () => {
        if (!bulkBatchCategory) return;
        setBulkProducts((prev) =>
            prev.map((p) => ({ ...p, category: bulkBatchCategory }))
        );
        setToast({
            message: `Applied category "${bulkBatchCategory}" to all rows.`,
            type: 'success',
        });
    };

    const applyPriceToAll = () => {
        const val = parseFloat(bulkBatchPriceVal);
        if (isNaN(val)) return;

        setBulkProducts((prev) =>
            prev.map((p) => {
                let newPrice = parseFloat(p.price);
                if (isNaN(newPrice)) newPrice = 0;

                switch (bulkBatchPriceType) {
                    case 'set':
                        newPrice = val;
                        break;
                    case 'fixed_inc':
                        newPrice = newPrice + val;
                        break;
                    case 'fixed_dec':
                        newPrice = Math.max(0, newPrice - val);
                        break;
                    case 'percent_inc':
                        newPrice = newPrice * (1 + val / 100);
                        break;
                    case 'percent_dec':
                        newPrice = Math.max(0, newPrice * (1 - val / 100));
                        break;
                }
                return { ...p, price: parseFloat(newPrice.toFixed(2)) };
            })
        );
        setToast({
            message: 'Applied price updates to all rows.',
            type: 'success',
        });
    };

    const applyStockToAll = () => {
        const val = parseInt(bulkBatchStockVal, 10);
        if (isNaN(val)) return;

        setBulkProducts((prev) =>
            prev.map((p) => {
                if (p.is_service) return p;
                return { ...p, stock_qty: Math.max(0, val) };
            })
        );
        setToast({
            message: `Set stock quantity to ${val} for all products.`,
            type: 'success',
        });
    };

    const applyServiceStateToAll = (val) => {
        setBulkProducts((prev) =>
            prev.map((p) => ({
                ...p,
                is_service: val,
                stock_qty: val ? '' : p.stock_qty || 0,
            }))
        );
        setToast({
            message: `Marked all selected items as ${val ? 'Services' : 'Products'}.`,
            type: 'success',
        });
    };

    const applyActiveStateToAll = (val) => {
        setBulkProducts((prev) => prev.map((p) => ({ ...p, is_active: val })));
        setToast({
            message: `Marked all selected items as ${val ? 'Active' : 'Archived'}.`,
            type: 'success',
        });
    };

    // Keyboard Navigation
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
                e.preventDefault();
                document.getElementById('search-drinks')?.focus();
            }

            if (drinks.length === 0) return;

            if (e.key === 'ArrowDown') {
                if (
                    document.activeElement.tagName === 'INPUT' ||
                    document.activeElement.tagName === 'TEXTAREA'
                )
                    return;
                e.preventDefault();
                setFocusedId((prev) => {
                    const idx = drinks.findIndex((d) => d.id === prev);
                    if (idx === -1) return drinks[0]?.id;
                    return drinks[Math.min(idx + 1, drinks.length - 1)]?.id;
                });
            }
            if (e.key === 'ArrowUp') {
                if (
                    document.activeElement.tagName === 'INPUT' ||
                    document.activeElement.tagName === 'TEXTAREA'
                )
                    return;
                e.preventDefault();
                setFocusedId((prev) => {
                    const idx = drinks.findIndex((d) => d.id === prev);
                    if (idx <= 0) return drinks[0]?.id;
                    return drinks[idx - 1]?.id;
                });
            }
            if (e.key === ' ') {
                if (document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    if (focusedId) toggleSelect(focusedId);
                }
            }
            if (e.key.toLowerCase() === 'e') {
                if (focusedId && document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    setQuickEditField('price');
                }
            }
            if (e.key.toLowerCase() === 's') {
                if (focusedId && document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    setQuickEditField('stock');
                }
            }
            if (e.key === 'Enter') {
                if (
                    focusedId &&
                    document.activeElement.tagName !== 'INPUT' &&
                    !quickEditField
                ) {
                    e.preventDefault();
                    const drink = drinks.find((d) => d.id === focusedId);
                    if (drink) {
                        setEditingDrink(drink);
                        setFormData({
                            sku: drink.sku || '',
                            name: drink.name || '',
                            price: drink.price || '',
                            stock_qty: drink.stock_qty || '',
                            category: drink.category || '',
                            is_active: drink.is_active ?? true,
                            is_service: drink.is_service || false,
                            image_path: drink.image_path || '',
                        });
                        setIsModalOpen(true);
                    }
                }
            }
            if (e.key === 'Escape') {
                if (isModalOpen) {
                    closeModal();
                    return;
                }
                if (quickEditField) {
                    setQuickEditField(null);
                    return;
                }
                if (selectedCount > 0) {
                    setSelectedDrinksMap({});
                    return;
                }
                if (focusedId) {
                    setFocusedId(null);
                    return;
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        drinks,
        focusedId,
        quickEditField,
        toggleSelect,
        isModalOpen,
        closeModal,
        selectedDrinksMap,
        selectedCount,
    ]);

    // UI Render Matrix
    return (
        <div className="mx-auto mt-4 max-w-[1240px] space-y-5 px-4 pb-16 font-sans text-foreground sm:px-6">
            {toast && (
                <p
                    className={`border-l-2 bg-secondary px-4 py-3 text-[12.5px] text-foreground ${
                        toast.type === 'error'
                            ? 'border-l-destructive'
                            : 'border-l-primary'
                    }`}
                >
                    {toast.message}
                </p>
            )}

            {/* Header Section */}
            <header className="flex flex-col gap-4 border-b border-border pb-5 md:flex-row md:items-end md:justify-between">
                <div>
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7a5c40] dark:text-[#b18a62]">
                        Bar
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(24px,2.4vw,32px)] leading-[1.1] text-foreground">
                        {activeOutlet === 'attire_lounge'
                            ? 'Lounge'
                            : activeOutlet}{' '}
                        menu
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {stats.total} drink{stats.total === 1 ? '' : 's'} ·
                        prices, stock and categories
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => {
                            setEditingDrink(null);
                            setFormData({
                                sku: '',
                                name: '',
                                price: '',
                                stock_qty: '',
                                category: '',
                                is_active: true,
                                is_service: false,
                                image_path: '',
                            });
                            setIsModalOpen(true);
                        }}
                        className="inline-flex h-10 items-center gap-2 bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                    >
                        <Plus size={13} strokeWidth={1.8} /> New drink
                    </button>
                </div>
            </header>

            {/* Quick Stats */}
            <section className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
                {[
                    {
                        label: 'All drinks',
                        value: stats.total,
                        tone: 'text-foreground',
                    },
                    {
                        label: 'Active',
                        value: stats.active,
                        tone: 'text-foreground',
                    },
                    {
                        label: 'Low stock',
                        value: stats.lowStock,
                        tone: 'text-foreground',
                    },
                    {
                        label: 'Out of stock',
                        value: stats.outOfStock,
                        tone: 'text-destructive',
                    },
                ].map((stat) => (
                    <div key={stat.label} className="bg-card px-4 py-3.5">
                        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                            {stat.label}
                        </p>
                        <p
                            className={`mt-1.5 font-mono text-[18px] leading-none tabular-nums ${
                                stat.value > 0 ? stat.tone : 'text-foreground'
                            }`}
                        >
                            {stat.value}
                        </p>
                    </div>
                ))}
            </section>

            {/* Filter Bar */}
            <div className="relative z-20 flex flex-col md:flex-row gap-4 items-center bg-card p-4 border border-border">
                <div className="relative flex-1 w-full group">
                    <Search
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors"
                    />
                    <input
                        id="search-drinks"
                        type="text"
                        placeholder="Search drinks... (/)"
                        value={filters.search}
                        onChange={(e) => {
                            setFilters((f) => ({
                                ...f,
                                search: e.target.value,
                            }));
                            setPage(1);
                        }}
                        className="w-full bg-secondary border border-border py-3 pl-12 pr-4 text-sm font-medium uppercase tracking-[0.14em] outline-none focus:border-primary/50 transition-all placeholder:text-muted-foreground"
                    />
                </div>
                <div className="flex flex-wrap gap-2 w-full md:w-auto pb-1 md:pb-0">
                    <FilterDropdown
                        label="All Categories"
                        icon={Layers}
                        value={filters.category}
                        options={['', ...categories].map((cat) => ({
                            label: cat || 'All Categories',
                            value: cat,
                        }))}
                        onChange={(val) => {
                            setFilters((f) => ({ ...f, category: val }));
                            setPage(1);
                        }}
                    />

                    <FilterDropdown
                        label="All Stock"
                        icon={Package}
                        value={filters.stockStatus}
                        options={[
                            { label: 'All Stock', value: '' },
                            { label: 'Low Stock', value: 'low' },
                            { label: 'Out of Stock', value: 'out' },
                        ]}
                        onChange={(val) => {
                            setFilters((f) => ({ ...f, stockStatus: val }));
                            setPage(1);
                        }}
                    />

                    <FilterDropdown
                        label="Active Status"
                        icon={CheckCircle}
                        value={filters.status}
                        options={[
                            { label: 'Active', value: 'active' },
                            { label: 'Archived', value: 'inactive' },
                            { label: 'All Status', value: 'all' },
                        ]}
                        onChange={(val) => {
                            setFilters((f) => ({ ...f, status: val }));
                            setPage(1);
                        }}
                    />
                </div>
            </div>

            {/* Table Area */}
            <div className="bg-card border border-border overflow-hidden min-h-[400px]">
                <table className="w-full text-left border-collapse table-fixed">
                    <thead>
                        <tr className="bg-secondary border-b border-border">
                            <th className="w-16 px-6 py-5 text-center">
                                <button
                                    type="button"
                                    onClick={handleSelectAll}
                                    role="checkbox"
                                    aria-checked={
                                        drinks.length > 0 &&
                                        drinks.every(
                                            (d) => !!selectedDrinksMap[d.id]
                                        )
                                    }
                                    aria-label="Select every drink on this page"
                                    className={`relative mx-auto flex h-[36px] w-[36px] shrink-0 items-center justify-center transition-colors duration-150 before:absolute before:left-1/2 before:top-1/2 before:h-[18px] before:w-[18px] before:-translate-x-1/2 before:-translate-y-1/2 before:border before:content-[''] [&_svg]:relative [&_svg]:z-[1] ${
                                        drinks.length > 0 &&
                                        drinks.every(
                                            (d) => !!selectedDrinksMap[d.id]
                                        )
                                            ? 'before:border-primary before:bg-primary'
                                            : 'before:border-border'
                                    }`}
                                >
                                    {drinks.length > 0 &&
                                        drinks.every(
                                            (d) => !!selectedDrinksMap[d.id]
                                        ) && (
                                            <Check
                                                size={12}
                                                className="text-primary-foreground"
                                            />
                                        )}
                                </button>
                            </th>
                            <th className="w-16 px-6 py-5 text-center text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground whitespace-nowrap">
                                STS
                            </th>
                            <th className="w-32 px-6 py-5 text-center text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground whitespace-nowrap">
                                SKU
                            </th>
                            <th className="w-auto px-6 py-5 text-left text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground whitespace-nowrap">
                                Beverage
                            </th>
                            <th className="w-40 px-6 py-5 text-center text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground whitespace-nowrap">
                                Category
                            </th>
                            <th className="w-32 px-6 py-5 text-right text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground whitespace-nowrap">
                                Stock
                            </th>
                            <th className="w-32 px-6 py-5 text-center text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground whitespace-nowrap">
                                Price
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {isLoading && drinks.length === 0 ? (
                            Array.from({ length: 8 }).map((_, i) => (
                                <tr key={i} className="animate-pulse">
                                    <td className="px-6 py-4 text-center">
                                        <div className="w-5 h-5 bg-secondary mx-auto" />
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="w-2 h-2 bg-secondary mx-auto" />
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div
                                            className="h-4 w-16 mx-auto bg-secondary"
                                            style={{
                                                animationDelay: `${i * 80}ms`,
                                            }}
                                        />
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-secondary" />
                                            <div
                                                className={`h-4  bg-secondary`}
                                                style={{
                                                    width: `${100 + Math.random() * 120}px`,
                                                    animationDelay: `${i * 80 + 20}ms`,
                                                }}
                                            />
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div
                                            className="h-5 w-20 mx-auto bg-secondary"
                                            style={{
                                                animationDelay: `${i * 80 + 40}ms`,
                                            }}
                                        />
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div
                                            className="h-4 w-10 ml-auto bg-secondary"
                                            style={{
                                                animationDelay: `${i * 80 + 60}ms`,
                                            }}
                                        />
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div
                                            className="h-4 w-14 mx-auto bg-secondary"
                                            style={{
                                                animationDelay: `${i * 80 + 80}ms`,
                                            }}
                                        />
                                    </td>
                                </tr>
                            ))
                        ) : drinks.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="7"
                                    className="px-6 py-20 text-center opacity-40"
                                >
                                    <Coffee
                                        size={48}
                                        className="mx-auto mb-4 text-muted-foreground"
                                    />
                                    <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-foreground mb-1">
                                        No Drinks Found
                                    </h3>
                                    <p className="text-xs text-muted-foreground uppercase tracking-[0.14em]">
                                        Try adjusting your search or filters.
                                    </p>
                                </td>
                            </tr>
                        ) : (
                            groupedByCategory.map((group) => (
                                <React.Fragment key={group.name}>
                                    <tr className="bg-primary/5 border-b border-primary/20">
                                        <td colSpan="7" className="px-6 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    role="checkbox"
                                                    aria-label="Select every item in this group"
                                                    aria-checked={group.items.every(
                                                        (d) =>
                                                            !!selectedDrinksMap[
                                                                d.id
                                                            ]
                                                    )}
                                                    onClick={() => {
                                                        setSelectedDrinksMap(
                                                            (prev) => {
                                                                const next = {
                                                                    ...prev,
                                                                };
                                                                const allSelected =
                                                                    group.items.every(
                                                                        (d) =>
                                                                            !!next[
                                                                                d
                                                                                    .id
                                                                            ]
                                                                    );
                                                                group.items.forEach(
                                                                    (d) => {
                                                                        if (
                                                                            allSelected
                                                                        )
                                                                            delete next[
                                                                                d
                                                                                    .id
                                                                            ];
                                                                        else
                                                                            next[
                                                                                d.id
                                                                            ] =
                                                                                d;
                                                                    }
                                                                );
                                                                return next;
                                                            }
                                                        );
                                                    }}
                                                    className={`relative mx-auto flex h-[36px] w-[36px] shrink-0 items-center justify-center transition-colors duration-150 before:absolute before:left-1/2 before:top-1/2 before:h-[18px] before:w-[18px] before:-translate-x-1/2 before:-translate-y-1/2 before:border before:content-[''] [&_svg]:relative [&_svg]:z-[1] ${
                                                        group.items.every(
                                                            (d) =>
                                                                !!selectedDrinksMap[
                                                                    d.id
                                                                ]
                                                        )
                                                            ? 'before:border-primary before:bg-primary'
                                                            : 'before:border-border'
                                                    }`}
                                                >
                                                    {group.items.every(
                                                        (d) =>
                                                            !!selectedDrinksMap[
                                                                d.id
                                                            ]
                                                    ) && (
                                                        <Check
                                                            size={12}
                                                            className="text-primary-foreground"
                                                        />
                                                    )}
                                                </button>
                                                <div className="h-1 w-8 bg-primary" />
                                                <span className="text-[11px] font-medium uppercase tracking-[0.25em] text-primary">
                                                    {group.name}
                                                </span>
                                                <span className="px-2 py-0.5 bg-secondary text-[9px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                                                    {group.items.length} items
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                    {group.items.map((d) => (
                                        <DrinkRow
                                            key={d.id}
                                            drink={d}
                                            isSelected={
                                                !!selectedDrinksMap[d.id]
                                            }
                                            isFocused={focusedId === d.id}
                                            quickEditField={quickEditField}
                                            onToggleSelect={toggleSelect}
                                            onFocus={setFocusedId}
                                            onEdit={(drink) => {
                                                setEditingDrink(drink);
                                                setFormData({
                                                    sku: drink.sku || '',
                                                    name: drink.name || '',
                                                    price: drink.price || '',
                                                    stock_qty:
                                                        drink.stock_qty || '',
                                                    category:
                                                        drink.category || '',
                                                    is_active:
                                                        drink.is_active ?? true,
                                                    is_service:
                                                        drink.is_service ||
                                                        false,
                                                    image_path:
                                                        drink.image_path || '',
                                                });
                                                setIsModalOpen(true);
                                            }}
                                            onQuickEdit={setQuickEditField}
                                            onUpdateField={(id, data) =>
                                                updateMutation.mutate({
                                                    id,
                                                    data,
                                                })
                                            }
                                            performanceMode={performanceMode}
                                        />
                                    ))}
                                </React.Fragment>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between pb-10">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-[0.14em]">
                    Showing {drinks.length} of {meta.total || drinks.length}{' '}
                    drinks
                </p>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={page === 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        aria-label="Previous page"
                        className="grid h-[32px] w-[32px] place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:text-primary disabled:opacity-30"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button
                        type="button"
                        disabled={!meta.last_page || page >= meta.last_page}
                        onClick={() => setPage((p) => p + 1)}
                        aria-label="Next page"
                        className="grid h-[32px] w-[32px] place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:text-primary disabled:opacity-30"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            {/* Editing Form Modal */}
            <ModernModal
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editingDrink ? 'Edit Drink' : 'New Drink'}
                icon={Coffee}
                overflowVisible={true}
            >
                <div className="p-6 font-sans">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            setIsSaving(true);
                            mutation.mutate(formData);
                        }}
                        className="space-y-6"
                    >
                        {/* Image Uploader */}
                        <div className="flex items-center gap-4 p-4 bg-card border border-border">
                            <label
                                className={`w-20 h-20 shrink-0  border border-dashed border-border bg-secondary flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-all group overflow-hidden relative ${uploading ? 'pointer-events-none opacity-50' : ''}`}
                            >
                                <input
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                />
                                {formData.image_path ? (
                                    <img
                                        src={formData.image_path}
                                        alt="Preview"
                                        className="w-full h-full object-cover"
                                    />
                                ) : uploading ? (
                                    <Loader2
                                        size={20}
                                        className="animate-spin text-primary"
                                    />
                                ) : (
                                    <Upload
                                        size={20}
                                        className="text-muted-foreground group-hover:text-primary transition-colors mb-1"
                                    />
                                )}
                            </label>
                            <div className="flex-1">
                                <h4 className="text-[12px] font-medium uppercase tracking-[0.14em] text-foreground mb-1">
                                    Drink Image
                                </h4>
                                <p className="text-[11px] font-medium text-muted-foreground">
                                    Upload a high-quality picture for the POS
                                    menu (Optional).
                                </p>
                                {formData.image_path && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFormData((f) => ({
                                                ...f,
                                                image_path: '',
                                            }))
                                        }
                                        className="mt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-destructive hover:text-destructive transition-colors"
                                    >
                                        Remove Image
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5 col-span-2">
                                <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-[0.15em] ml-0.5">
                                    Name
                                </label>
                                <input
                                    required
                                    value={formData.name}
                                    onChange={(e) =>
                                        setFormData((f) => ({
                                            ...f,
                                            name: e.target.value,
                                        }))
                                    }
                                    className="w-full bg-card text-foreground px-4 py-3 border border-border focus:border-primary outline-none text-sm font-medium tracking-wide transition-colors"
                                    placeholder="Latte, Mocha..."
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-[0.15em] ml-0.5">
                                    Category
                                </label>
                                {isCreatingCategory ? (
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={newCategoryName}
                                            onChange={(e) =>
                                                setNewCategoryName(
                                                    e.target.value.toUpperCase()
                                                )
                                            }
                                            onKeyDown={(e) => {
                                                if (
                                                    e.key === 'Enter' &&
                                                    newCategoryName.trim()
                                                ) {
                                                    setFormData({
                                                        ...formData,
                                                        category:
                                                            newCategoryName.trim(),
                                                    });
                                                    setIsCreatingCategory(
                                                        false
                                                    );
                                                    setNewCategoryName('');
                                                    e.preventDefault();
                                                }
                                                if (e.key === 'Escape') {
                                                    setIsCreatingCategory(
                                                        false
                                                    );
                                                    setNewCategoryName('');
                                                    e.preventDefault();
                                                }
                                            }}
                                            autoFocus
                                            className="flex-1 min-w-0 w-full bg-card text-foreground px-4 py-3 border border-border focus:border-primary outline-none text-sm font-medium tracking-wide transition-colors"
                                            placeholder="ENTER CATEGORY..."
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (newCategoryName.trim()) {
                                                    setFormData({
                                                        ...formData,
                                                        category:
                                                            newCategoryName.trim(),
                                                    });
                                                    setIsCreatingCategory(
                                                        false
                                                    );
                                                    setNewCategoryName('');
                                                }
                                            }}
                                            className="px-3 py-3 bg-primary text-primary-foreground hover:opacity-90 transition-all"
                                        >
                                            <Check size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsCreatingCategory(false);
                                                setNewCategoryName('');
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
                                            ...categories,
                                            {
                                                label: '+ Create New Category',
                                                value: 'NEW_CATEGORY',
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
                                            setIsCreatingCategory(true)
                                        }
                                        placeholder="Select Category"
                                    />
                                )}{' '}
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-[0.15em] ml-0.5">
                                    Price
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    value={formData.price}
                                    onChange={(e) =>
                                        setFormData((f) => ({
                                            ...f,
                                            price: e.target.value,
                                        }))
                                    }
                                    className="w-full bg-card text-foreground px-4 py-3 border border-border focus:border-primary outline-none text-sm font-medium tracking-wide transition-colors"
                                    placeholder="0.00"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-[0.15em] ml-0.5">
                                    Stock
                                </label>
                                <input
                                    type="number"
                                    disabled={formData.is_service}
                                    value={formData.stock_qty}
                                    onChange={(e) =>
                                        setFormData((f) => ({
                                            ...f,
                                            stock_qty: e.target.value,
                                        }))
                                    }
                                    className="w-full bg-card text-foreground px-4 py-3 border border-border focus:border-primary outline-none text-sm font-medium tracking-wide transition-colors disabled:opacity-50"
                                    placeholder={
                                        formData.is_service ? '∞' : '0'
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-[0.15em] ml-0.5">
                                    SKU (Optional)
                                </label>
                                <input
                                    value={formData.sku}
                                    onChange={(e) =>
                                        setFormData((f) => ({
                                            ...f,
                                            sku: e.target.value,
                                        }))
                                    }
                                    className="w-full bg-card text-foreground px-4 py-3 border border-border focus:border-primary outline-none text-sm font-medium tracking-wide transition-colors"
                                    placeholder="Auto-gen if empty"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 bg-card border border-border">
                                <label className="flex items-center gap-4 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.is_active}
                                        onChange={(e) =>
                                            setFormData((f) => ({
                                                ...f,
                                                is_active: e.target.checked,
                                            }))
                                        }
                                        className="w-4 h-4 text-primary bg-white border-border focus:ring-primary"
                                    />
                                    <div>
                                        <span className="text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                                            Active Product
                                        </span>
                                        <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-[0.14em] mt-0.5">
                                            Uncheck to archive
                                        </p>
                                    </div>
                                </label>
                            </div>
                            <div className="p-4 bg-card border border-border">
                                <label className="flex items-center gap-4 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.is_service}
                                        onChange={(e) =>
                                            setFormData((f) => ({
                                                ...f,
                                                is_service: e.target.checked,
                                                stock_qty: e.target.checked
                                                    ? ''
                                                    : f.stock_qty,
                                            }))
                                        }
                                        className="w-4 h-4 text-primary bg-white border-border focus:ring-primary"
                                    />
                                    <div>
                                        <span className="text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                                            Service Item
                                        </span>
                                        <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-[0.14em] mt-0.5">
                                            Does not track stock
                                        </p>
                                    </div>
                                </label>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-4 border-t border-border">
                            {editingDrink && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        const ok = await confirm({
                                            title: 'Delete this drink?',
                                            message: 'This cannot be undone.',
                                            confirmLabel: 'Delete',
                                            cancelLabel: 'Cancel',
                                            danger: true,
                                        });
                                        if (!ok) return;
                                        deleteMutation.mutate(editingDrink.id);
                                        closeModal();
                                    }}
                                    className="px-4 py-3 text-muted-foreground hover:text-destructive hover:bg-secondary transition-colors border border-transparent"
                                    title="Delete Drink"
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={closeModal}
                                className="flex-1 py-3 text-[11px] font-medium uppercase tracking-[0.14em] border border-border hover:bg-secondary transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="flex-[2] py-3 bg-primary text-primary-foreground text-[11px] font-medium uppercase tracking-[0.14em] hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSaving ? (
                                    <Loader2
                                        className="animate-spin"
                                        size={16}
                                    />
                                ) : (
                                    <Save size={16} />
                                )}
                                {editingDrink ? 'Save Changes' : 'Create Drink'}
                            </button>
                        </div>
                    </form>
                </div>
            </ModernModal>

            {/* --- Floating Command Bar --- */}
            {selectedCount > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
                    <div className="bg-secondary px-6 h-14 flex items-center gap-4 border border-primary/20 ring-inset transition-all duration-300">
                        <div className="flex items-center gap-2 pr-4 border-r border-border">
                            <div className="bg-primary text-primary-foreground text-[10px] font-medium h-6 w-6 flex items-center justify-center">
                                {selectedCount}
                            </div>
                            <span className="text-primary text-[10px] font-medium uppercase tracking-[0.2em] whitespace-nowrap hidden sm:inline">
                                Selected
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            <button
                                onClick={handleBulkEditOpen}
                                className="flex items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors group"
                            >
                                <Edit
                                    size={12}
                                    className="group- transition-colors"
                                />
                                <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
                                    Bulk Edit
                                </span>
                            </button>
                            <div className="w-px h-4 bg-secondary" />
                            <button
                                onClick={handleBulkDeactivate}
                                className="flex items-center gap-1.5 text-muted-foreground hover:text-muted-foreground transition-colors group"
                            >
                                <Archive
                                    size={12}
                                    className="group- transition-colors"
                                />
                                <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
                                    Deactivate
                                </span>
                            </button>
                            <div className="w-px h-4 bg-secondary" />
                            <button
                                onClick={handleBulkRestore}
                                className="flex items-center gap-1.5 text-muted-foreground hover:text-muted-foreground transition-colors group"
                            >
                                <RefreshCw
                                    size={12}
                                    className="group- transition-colors"
                                />
                                <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
                                    Restore
                                </span>
                            </button>
                            <div className="w-px h-4 bg-secondary" />
                            <button
                                onClick={handleBulkDelete}
                                className="flex items-center gap-1.5 text-muted-foreground hover:text-destructive transition-colors group"
                            >
                                <Trash2
                                    size={12}
                                    className="group- transition-colors"
                                />
                                <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
                                    Delete
                                </span>
                            </button>
                            <div className="w-px h-4 bg-secondary" />
                            <button
                                onClick={() => setSelectedDrinksMap({})}
                                className="text-muted-foreground hover:text-foreground text-[9px] font-medium uppercase tracking-[0.2em]"
                            >
                                Clear
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- Bulk Edit Spreadsheet Modal --- */}
            <ModernModal
                isOpen={isBulkEditOpen}
                onClose={() => setIsBulkEditOpen(false)}
                title={`Bulk Edit ${bulkProducts.length} Beverages`}
                maxWidth="max-w-7xl"
                overflowVisible={true}
            >
                <div className="p-6 space-y-6 max-h-[85vh] flex flex-col font-sans">
                    {/* --- Batch Apply Card (Top) --- */}
                    <div className="bg-secondary border border-border p-4 shrink-0">
                        <h4 className="text-[10px] font-medium uppercase tracking-[0.2em] text-primary mb-3 flex items-center gap-2">
                            <Command size={12} />
                            Quick-Apply to All Rows
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                            {/* Category Batch */}
                            <div className="space-y-1 col-span-1 md:col-span-2">
                                <label className="block text-[9px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                                    Category
                                </label>
                                <div className="flex items-center bg-card border border-border focus-within:border-primary overflow-hidden">
                                    <HouseSelect
                                        id="bulk-batch-category"
                                        ariaLabel="Category"
                                        variant="control"
                                        value={bulkBatchCategory}
                                        onChange={setBulkBatchCategory}
                                        options={[
                                            {
                                                label: 'Select category',
                                                value: '',
                                            },
                                            ...categories.map((cat) => ({
                                                label: cat,
                                                value: cat,
                                            })),
                                        ]}
                                        placeholder="Select category"
                                    />
                                    <button
                                        type="button"
                                        onClick={applyCategoryToAll}
                                        className="px-3 py-2 bg-primary text-primary-foreground hover:opacity-90 shrink-0 h-full border-l border-border transition-all cursor-pointer flex items-center justify-center"
                                        title="Apply Category to All"
                                    >
                                        <Check size={16} strokeWidth={3} />
                                    </button>
                                </div>
                            </div>

                            {/* Price Batch */}
                            <div className="space-y-1 col-span-1 md:col-span-2">
                                <label className="block text-[9px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                                    Price Change
                                </label>
                                <div className="flex items-center bg-card border border-border focus-within:border-primary overflow-hidden">
                                    <HouseSelect
                                        id="bulk-batch-price-type"
                                        ariaLabel="Adjustment"
                                        variant="control"
                                        value={bulkBatchPriceType}
                                        onChange={setBulkBatchPriceType}
                                        options={[
                                            { label: 'Set to $', value: 'set' },
                                            {
                                                label: 'Increase by $',
                                                value: 'fixed_inc',
                                            },
                                            {
                                                label: 'Decrease by $',
                                                value: 'fixed_dec',
                                            },
                                            {
                                                label: 'Increase by %',
                                                value: 'percent_inc',
                                            },
                                            {
                                                label: 'Decrease by %',
                                                value: 'percent_dec',
                                            },
                                        ]}
                                        placeholder="Adjustment"
                                    />
                                    <input
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={bulkBatchPriceVal}
                                        onChange={(e) =>
                                            setBulkBatchPriceVal(e.target.value)
                                        }
                                        className="flex-1 bg-transparent text-foreground px-3 py-2 text-xs font-medium outline-none border-none focus: focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={applyPriceToAll}
                                        className="px-3 py-2 bg-primary text-primary-foreground hover:opacity-90 shrink-0 h-full border-l border-border transition-all cursor-pointer flex items-center justify-center"
                                        title="Apply Price to All"
                                    >
                                        <Check size={16} strokeWidth={3} />
                                    </button>
                                </div>
                            </div>

                            {/* Stock Batch */}
                            <div className="space-y-1">
                                <label className="block text-[9px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                                    Stock Level
                                </label>
                                <div className="flex items-center bg-card border border-border focus-within:border-primary overflow-hidden">
                                    <input
                                        type="number"
                                        placeholder="Reset Qty"
                                        value={bulkBatchStockVal}
                                        onChange={(e) =>
                                            setBulkBatchStockVal(e.target.value)
                                        }
                                        className="flex-1 bg-transparent text-foreground px-3 py-2 text-xs font-medium outline-none border-none focus: focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={applyStockToAll}
                                        className="px-3 py-2 bg-primary text-primary-foreground hover:opacity-90 shrink-0 h-full border-l border-border transition-all cursor-pointer flex items-center justify-center"
                                        title="Apply Stock to All"
                                    >
                                        <Check size={16} strokeWidth={3} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Additional Quick Status Toggles */}
                        <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-border/40">
                            <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-[0.14em] mr-2 flex items-center">
                                Status Shortcuts:
                            </span>
                            <button
                                type="button"
                                onClick={() => applyActiveStateToAll(true)}
                                className="px-3 py-1.5 bg-secondary hover:bg-secondary text-foreground border border-border text-[10px] font-medium uppercase tracking-wider"
                            >
                                Activate All
                            </button>
                            <button
                                type="button"
                                onClick={() => applyActiveStateToAll(false)}
                                className="px-3 py-1.5 bg-secondary hover:bg-secondary text-muted-foreground border border-border text-[10px] font-medium uppercase tracking-wider"
                            >
                                Archive All
                            </button>
                            <button
                                type="button"
                                onClick={() => applyServiceStateToAll(true)}
                                className="px-3 py-1.5 bg-secondary hover:bg-secondary text-muted-foreground border border-border text-[10px] font-medium uppercase tracking-wider"
                            >
                                Set All as Service (No Stock)
                            </button>
                            <button
                                type="button"
                                onClick={() => applyServiceStateToAll(false)}
                                className="px-3 py-1.5 bg-secondary hover:bg-secondary text-muted-foreground border border-border text-[10px] font-medium uppercase tracking-wider"
                            >
                                Set All as Product (Stock Enabled)
                            </button>
                        </div>
                    </div>

                    {/* --- Spreadsheet Table (Middle) --- */}
                    <div className="flex-1 overflow-auto border border-border attire-scrollbar">
                        <table className="w-full text-left border-collapse table-fixed">
                            <thead className="sticky top-0 z-30 bg-secondary border-b border-border">
                                <tr>
                                    <th className="w-1/4 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                                        Beverage
                                    </th>
                                    <th className="w-1/6 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                                        SKU
                                    </th>
                                    <th className="w-1/6 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                                        Category
                                    </th>
                                    <th className="w-1/8 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground text-center">
                                        Stock
                                    </th>
                                    <th className="w-1/8 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground text-center">
                                        Price ($)
                                    </th>
                                    <th className="w-28 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground text-center">
                                        Service?
                                    </th>
                                    <th className="w-24 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground text-center">
                                        Active?
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {bulkProducts.map((p, idx) => {
                                    const colorScheme = getCategoryColor(
                                        p.category
                                    );
                                    return (
                                        <tr
                                            key={p.id}
                                            className="hover:bg-black/[0.01]"
                                        >
                                            {/* Name & Icon */}
                                            <td className="px-4 py-2">
                                                <div className="flex items-center gap-2 truncate">
                                                    <div
                                                        className={`w-6 h-6  flex items-center justify-center shrink-0 ${colorScheme.bg} border ${colorScheme.border}`}
                                                    >
                                                        {p.image_path ? (
                                                            <img
                                                                src={
                                                                    p.image_path
                                                                }
                                                                alt={p.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            React.createElement(
                                                                getCatIcon(
                                                                    p.category
                                                                ),
                                                                {
                                                                    size: 12,
                                                                    className:
                                                                        colorScheme.text,
                                                                }
                                                            )
                                                        )}
                                                    </div>
                                                    <span className="font-medium text-xs uppercase tracking-wider text-foreground truncate">
                                                        {p.name}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* SKU */}
                                            <td className="px-4 py-2">
                                                <input
                                                    type="text"
                                                    value={p.sku}
                                                    onChange={(e) => {
                                                        const val =
                                                            e.target.value;
                                                        setBulkProducts(
                                                            (prev) =>
                                                                prev.map(
                                                                    (
                                                                        item,
                                                                        i
                                                                    ) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...item,
                                                                                  sku: val,
                                                                              }
                                                                            : item
                                                                )
                                                        );
                                                    }}
                                                    className="w-full bg-card text-foreground px-2 py-1 border border-border text-xs font-semibold focus:border-primary outline-none"
                                                />
                                            </td>

                                            {/* Category */}
                                            <td className="px-4 py-2">
                                                {newCategoryRow === idx ? (
                                                    <div className="flex items-center gap-1">
                                                        <input
                                                            autoFocus
                                                            value={
                                                                newCategoryValue
                                                            }
                                                            onChange={(e) =>
                                                                setNewCategoryValue(
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            onKeyDown={(e) => {
                                                                if (
                                                                    e.key ===
                                                                    'Enter'
                                                                ) {
                                                                    e.preventDefault();
                                                                    const name =
                                                                        newCategoryValue
                                                                            .trim()
                                                                            .toUpperCase();
                                                                    if (!name)
                                                                        return;
                                                                    setBulkProducts(
                                                                        (
                                                                            prev
                                                                        ) =>
                                                                            prev.map(
                                                                                (
                                                                                    item,
                                                                                    i
                                                                                ) =>
                                                                                    i ===
                                                                                    idx
                                                                                        ? {
                                                                                              ...item,
                                                                                              category:
                                                                                                  name,
                                                                                          }
                                                                                        : item
                                                                            )
                                                                    );
                                                                    setNewCategoryRow(
                                                                        null
                                                                    );
                                                                    setNewCategoryValue(
                                                                        ''
                                                                    );
                                                                }
                                                                if (
                                                                    e.key ===
                                                                    'Escape'
                                                                ) {
                                                                    setNewCategoryRow(
                                                                        null
                                                                    );
                                                                    setNewCategoryValue(
                                                                        ''
                                                                    );
                                                                }
                                                            }}
                                                            placeholder="New category"
                                                            className="h-8 w-full min-w-0 border border-border bg-secondary px-2 text-[11px] uppercase tracking-[0.08em] text-foreground outline-none focus:border-foreground/40"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const name =
                                                                    newCategoryValue
                                                                        .trim()
                                                                        .toUpperCase();
                                                                if (!name)
                                                                    return;
                                                                setBulkProducts(
                                                                    (prev) =>
                                                                        prev.map(
                                                                            (
                                                                                item,
                                                                                i
                                                                            ) =>
                                                                                i ===
                                                                                idx
                                                                                    ? {
                                                                                          ...item,
                                                                                          category:
                                                                                              name,
                                                                                      }
                                                                                    : item
                                                                        )
                                                                );
                                                                setNewCategoryRow(
                                                                    null
                                                                );
                                                                setNewCategoryValue(
                                                                    ''
                                                                );
                                                            }}
                                                            title="Use this category"
                                                            className="grid h-8 w-8 shrink-0 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                                        >
                                                            <Check
                                                                size={12}
                                                                strokeWidth={2}
                                                            />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setNewCategoryRow(
                                                                    null
                                                                );
                                                                setNewCategoryValue(
                                                                    ''
                                                                );
                                                            }}
                                                            title="Cancel"
                                                            className="grid h-8 w-8 shrink-0 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                                        >
                                                            <X
                                                                size={12}
                                                                strokeWidth={2}
                                                            />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <HouseSelect
                                                        id={`bulk-category-${idx}`}
                                                        ariaLabel="Category"
                                                        variant="control"
                                                        value={p.category}
                                                        onChange={(val) => {
                                                            if (
                                                                val ===
                                                                'NEW_CATEGORY'
                                                            ) {
                                                                setNewCategoryRow(
                                                                    idx
                                                                );
                                                                setNewCategoryValue(
                                                                    ''
                                                                );
                                                                return;
                                                            }
                                                            setBulkProducts(
                                                                (prev) =>
                                                                    prev.map(
                                                                        (
                                                                            item,
                                                                            i
                                                                        ) =>
                                                                            i ===
                                                                            idx
                                                                                ? {
                                                                                      ...item,
                                                                                      category:
                                                                                          val,
                                                                                  }
                                                                                : item
                                                                    )
                                                            );
                                                        }}
                                                        options={[
                                                            ...categories.map(
                                                                (cat) => ({
                                                                    label: cat,
                                                                    value: cat,
                                                                })
                                                            ),
                                                            {
                                                                label: '+ New category',
                                                                value: 'NEW_CATEGORY',
                                                            },
                                                        ]}
                                                        placeholder="Pick a category"
                                                    />
                                                )}
                                            </td>

                                            {/* Stock */}
                                            <td className="px-4 py-2">
                                                <input
                                                    type="number"
                                                    disabled={p.is_service}
                                                    value={
                                                        p.is_service
                                                            ? ''
                                                            : p.stock_qty
                                                    }
                                                    placeholder={
                                                        p.is_service ? '∞' : '0'
                                                    }
                                                    onChange={(e) => {
                                                        const val =
                                                            e.target.value;
                                                        setBulkProducts(
                                                            (prev) =>
                                                                prev.map(
                                                                    (
                                                                        item,
                                                                        i
                                                                    ) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...item,
                                                                                  stock_qty:
                                                                                      val,
                                                                              }
                                                                            : item
                                                                )
                                                        );
                                                    }}
                                                    className="w-full bg-card text-foreground px-2 py-1 border border-border text-xs text-center font-medium outline-none disabled:opacity-40"
                                                />
                                            </td>

                                            {/* Price */}
                                            <td className="px-4 py-2">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    value={p.price}
                                                    onChange={(e) => {
                                                        const val =
                                                            e.target.value;
                                                        setBulkProducts(
                                                            (prev) =>
                                                                prev.map(
                                                                    (
                                                                        item,
                                                                        i
                                                                    ) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...item,
                                                                                  price: val,
                                                                              }
                                                                            : item
                                                                )
                                                        );
                                                    }}
                                                    className="w-full bg-card text-foreground px-2 py-1 border border-border text-xs text-center font-medium outline-none"
                                                />
                                            </td>

                                            {/* Service */}
                                            <td className="px-4 py-2 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={p.is_service}
                                                    onChange={(e) => {
                                                        const checked =
                                                            e.target.checked;
                                                        setBulkProducts(
                                                            (prev) =>
                                                                prev.map(
                                                                    (
                                                                        item,
                                                                        i
                                                                    ) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...item,
                                                                                  is_service:
                                                                                      checked,
                                                                                  stock_qty:
                                                                                      checked
                                                                                          ? ''
                                                                                          : item.stock_qty ||
                                                                                            0,
                                                                              }
                                                                            : item
                                                                )
                                                        );
                                                    }}
                                                    className="w-4 h-4 text-primary bg-white border-border focus:ring-primary"
                                                />
                                            </td>

                                            {/* Active */}
                                            <td className="px-4 py-2 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={p.is_active}
                                                    onChange={(e) => {
                                                        const checked =
                                                            e.target.checked;
                                                        setBulkProducts(
                                                            (prev) =>
                                                                prev.map(
                                                                    (
                                                                        item,
                                                                        i
                                                                    ) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...item,
                                                                                  is_active:
                                                                                      checked,
                                                                              }
                                                                            : item
                                                                )
                                                        );
                                                    }}
                                                    className="w-4 h-4 text-primary bg-white border-border focus:ring-primary"
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* --- Footer Buttons (Bottom) --- */}
                    <div className="flex justify-end gap-3 pt-4 border-t border-border shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsBulkEditOpen(false)}
                            className="px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] border border-border hover:bg-secondary transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={bulkUpdateProductsMutation.isPending}
                            onClick={() =>
                                bulkUpdateProductsMutation.mutate(bulkProducts)
                            }
                            className="px-6 py-2.5 bg-primary text-primary-foreground text-xs font-medium uppercase tracking-[0.14em] hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
                        >
                            {bulkUpdateProductsMutation.isPending ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Save size={14} />
                            )}
                            Save Changes ({bulkProducts.length} items)
                        </button>
                    </div>
                </div>
            </ModernModal>
        </div>
    );
}
