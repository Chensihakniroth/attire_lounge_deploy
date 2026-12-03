import React, { useState } from 'react';
import { X, Check, Loader2 } from 'lucide-react';
import axios from 'axios';
import ModernModal from '../../common/ModernModal';
import DatePicker from '@/components/ui/DatePicker';

export default function QuickCustomerModal({ isOpen, onClose, onSuccess }) {
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        is_vip: false,
        birthday: '',
        notes: '',
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const token =
                localStorage.getItem('admin_token') ||
                sessionStorage.getItem('admin_token');
            const payload = {
                name: formData.name,
                phone: formData.phone || null,
                email: formData.email || null,
                birthday: formData.birthday || null,
                is_vip: formData.is_vip,
                remarks: formData.notes || null,
                date: new Date().toISOString().split('T')[0],
                client_status: 'New',
            };
            const response = await axios.post(
                '/api/v1/admin/customer-profiles',
                payload,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            onSuccess(response.data.data);
            setFormData({
                name: '',
                phone: '',
                email: '',
                is_vip: false,
                birthday: '',
                notes: '',
            });
            onClose();
        } catch (error) {
            console.error('Failed to register customer:', error);
            const msg = error.response?.data?.errors
                ? Object.values(error.response.data.errors).flat().join('\n')
                : error.response?.data?.message ||
                  'Error registering customer. Please check details.';
            setError(msg);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <ModernModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="max-w-md"
            showCloseButton={false}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                <div>
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7a5c40] dark:text-[#b18a62]">
                        Client
                    </p>
                    <h2 className="mt-1.5 font-serif text-[22px] leading-none text-foreground">
                        Quick register
                    </h2>
                </div>
                <button
                    onClick={onClose}
                    aria-label="Close"
                    className="grid h-8 w-8 place-items-center border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:text-foreground"
                >
                    <X size={15} strokeWidth={1.8} />
                </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5 p-5">
                <div className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                            Full name
                        </label>
                        <input
                            required
                            autoFocus
                            value={formData.name}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    name: e.target.value,
                                })
                            }
                            className="h-11 w-full border border-border bg-card px-3 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/50 focus:border-foreground/30"
                            placeholder="Name"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                Phone
                            </label>
                            <input
                                required
                                value={formData.phone}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        phone: e.target.value,
                                    })
                                }
                                className="h-11 w-full border border-border bg-card px-3 font-mono text-[12.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/50 focus:border-foreground/30"
                                placeholder="012 345 678"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                Email
                            </label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        email: e.target.value,
                                    })
                                }
                                className="h-11 w-full border border-border bg-card px-3 font-mono text-[12.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/50 focus:border-foreground/30"
                                placeholder="client@mail.com"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                            Birthday
                        </label>
                        <DatePicker
                            value={formData.birthday}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    birthday: e.target.value,
                                })
                            }
                            name="birthday"
                            inputClassName="bg-card border border-border text-foreground"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                            Notes
                        </label>
                        <textarea
                            rows={2}
                            value={formData.notes}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    notes: e.target.value,
                                })
                            }
                            className="w-full resize-none border border-border bg-card px-3 py-2 text-[12.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/50 focus:border-foreground/30"
                            placeholder="Preferences, sizes, anything worth knowing"
                        />
                    </div>

                    <label className="flex cursor-pointer items-start gap-3">
                        <button
                            type="button"
                            onClick={() =>
                                setFormData({
                                    ...formData,
                                    is_vip: !formData.is_vip,
                                })
                            }
                            aria-pressed={formData.is_vip}
                            className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center border transition-colors duration-150 ${
                                formData.is_vip
                                    ? 'border-primary bg-primary'
                                    : 'border-border hover:border-foreground/40'
                            }`}
                        >
                            {formData.is_vip && (
                                <Check
                                    size={11}
                                    strokeWidth={3}
                                    className="text-primary-foreground"
                                />
                            )}
                        </button>
                        <span>
                            <span className="block text-[12.5px] text-foreground">
                                VIP member
                            </span>
                            <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                Gets the spend tiers on every order
                            </span>
                        </span>
                    </label>
                </div>

                {error && (
                    <p className="whitespace-pre-line border-l-2 border-l-destructive bg-secondary px-3 py-2 text-[12px] text-destructive">
                        {error}
                    </p>
                )}

                <div className="flex gap-2 border-t border-border pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-11 flex-1 border border-border text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                    >
                        Discard
                    </button>
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="flex h-11 flex-1 items-center justify-center gap-2 bg-primary text-[10.5px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:opacity-50"
                    >
                        {isSaving ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Check size={14} strokeWidth={2} />
                        )}
                        {isSaving ? 'Saving' : 'Register'}
                    </button>
                </div>
            </form>
        </ModernModal>
    );
}
