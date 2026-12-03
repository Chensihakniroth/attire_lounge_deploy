import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Minus, Plus, Printer, X, SlidersHorizontal, Copy } from 'lucide-react';
import Barcode from 'react-barcode';
import { getLabelPrintConfig, setLabelPrintConfig } from './labelPrintConfig';

/**
 * BarcodePrintModal — Shared barcode label printer modal used by PosProductManager and ShoeManager.
 *
 * Label size / per-row count / gutter come from labelPrintConfig (default 32×22mm, 2-up, 2mm
 * gutter → 66mm wide sheet). The preview renders each label at its true physical size
 * (3.78 px per mm, i.e. 96 DPI) in fixed-width grid columns, so the on-screen gaps are the
 * printed gaps, and the print window's markup is generated from the product data so the
 * preview's Tailwind/inline styles can never leak into the printed output.
 *
 * Props:
 *   products — array of { id, name, variant, parsed_attributes, barcode, sku, price }
 *   onClose  — close handler
 *   formatPrice — price formatter function
 */

/* ─── Print layout is configurable via localStorage and can be tuned per printer. ─── */
const DEFAULT_LAYOUT = getLabelPrintConfig();

const esc = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

// Split a price string into currency symbol + amount, so we can render the
// currency smaller than the amount (e.g. "$ 49.00").
const splitPrice = (raw) => {
    const s = String(raw ?? '');
    const m = s.match(/^(\$|USD|KHR|៛|€|£|¥)\s*(.+)$/);
    if (m) return { currency: m[1], amount: m[2] };
    // Non-ASCII currency or unknown format: keep whole thing as amount.
    return { currency: '', amount: s };
};

/**
 * Pick a name font size (mm) that keeps the name on ONE line inside the label's
 * usable width. A wrapped name costs a whole extra line of a 22mm label and
 * pushes the price out of the box, so the size is fitted to the string length
 * instead of being picked from coarse length buckets.
 *
 * GLYPH_RATIO is measured, not guessed: Arial/Helvetica bold uppercase averages
 * ~0.59-0.62em per glyph for real product names ("BRUSH (HORSEHAIR)" = 0.618),
 * ~0.89em for wide-letter strings ("MMMWWW"). 0.65 leaves ~5% headroom.
 */
const GLYPH_RATIO = 0.65;
const MIN_NAME_MM = 1.7;

const getNameFontSize = (name, baseMm, usableMm = 29.6) => {
    const text = String(name ?? '').trim();
    const base = Number.parseFloat(baseMm) || 3.1;
    const usable = Number.parseFloat(usableMm) || 29.6;
    const len = text.length;

    if (!len) return `${base}mm`;

    const fitted = usable / (len * GLYPH_RATIO);
    return `${Math.max(Math.min(base, fitted), MIN_NAME_MM)}mm`;
};

const getProductColor = (p) => {
    const parsed = Array.isArray(p?.parsed_attributes)
        ? p.parsed_attributes
        : [];
    const colorCandidate = parsed.find((attr) => {
        const key = String(
            attr?.name || attr?.key || attr?.label || ''
        ).toLowerCase();
        return key.includes('color') || key.includes('colour');
    });

    if (colorCandidate) {
        const value = String(
            colorCandidate.value ?? colorCandidate.name ?? ''
        ).trim();
        if (value) return value;
    }

    const direct = p?.color || p?.colour || p?.color_name || p?.colour_name;
    if (direct) {
        return String(direct).trim();
    }

    return '';
};

const BarcodePrintModal = ({ products, onClose, formatPrice }) => {
    const labelsRef = useRef(null);
    const [layout, setLayout] = useState(() => getLabelPrintConfig());
    const [showSettings, setShowSettings] = useState(false);
    // Print failures used to raise alert(); they belong in the modal, next to the
    // button that failed.
    const [printError, setPrintError] = useState(null);

    const LABEL_W = Number(
        layout.label.widthMm || DEFAULT_LAYOUT.label.widthMm
    );
    const LABEL_H = Number(
        layout.label.heightMm || DEFAULT_LAYOUT.label.heightMm
    );
    const LABEL_UP = Number(
        layout.label.labelsPerRow || DEFAULT_LAYOUT.label.labelsPerRow
    );
    const GUTTER = Number(
        layout.label.gutterMm || DEFAULT_LAYOUT.label.gutterMm
    );
    // px per mm at 96 DPI — the preview shows the label at 1:1 (100% zoom).
    const PREVIEW_SCALE = 3.78;
    const SHEET_W = LABEL_W * LABEL_UP + (LABEL_UP - 1) * GUTTER;
    // Preview geometry. Each preview card gets a DEFINITE width — the true label
    // width — and the on-screen gutter mirrors the print gutter, with a small
    // floor so two cards can never merge into one white block when the gutter is
    // configured as 0mm.
    const PREVIEW_CARD_W = LABEL_W * PREVIEW_SCALE;
    const PREVIEW_GUTTER = Math.max(GUTTER * PREVIEW_SCALE, 8);
    const MM = {
        padX: layout.label.paddingX || DEFAULT_LAYOUT.label.paddingX,
        padY: layout.label.paddingY || DEFAULT_LAYOUT.label.paddingY,
        gap: layout.label.gap || DEFAULT_LAYOUT.label.gap,
        name: layout.label.name || DEFAULT_LAYOUT.label.name,
        variant: layout.label.variant || DEFAULT_LAYOUT.label.variant,
        sku: layout.label.sku || DEFAULT_LAYOUT.label.sku,
        price: layout.label.price || DEFAULT_LAYOUT.label.price,
        priceCurrency:
            layout.label.priceCurrency || DEFAULT_LAYOUT.label.priceCurrency,
        barcodeH:
            layout.label.barcodeHeight || DEFAULT_LAYOUT.label.barcodeHeight,
        priceRuleW:
            layout.label.priceRuleWidth || DEFAULT_LAYOUT.label.priceRuleWidth,
    };
    // Width the name can actually use (label width minus its horizontal padding) —
    // feeds getNameFontSize so the name never wraps onto a second line.
    const NAME_USABLE_MM = LABEL_W - 2 * (Number.parseFloat(MM.padX) || 1.2);
    const baseCardStyle = {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: '0.4mm',
        textAlign: 'center',
        overflow: 'hidden',
        boxSizing: 'border-box',
        fontFamily: "Arial, Helvetica, 'Liberation Sans', sans-serif",
        color: '#000',
    };

    const handleLayoutFieldChange = (section, key, value) => {
        const normalized = Number.isFinite(Number(value))
            ? Number(value)
            : value;
        setLayout((prev) => ({
            ...prev,
            [section]: {
                ...prev[section],
                [key]: normalized,
            },
        }));
    };

    const saveLayout = () => {
        const next = setLabelPrintConfig(layout);
        setLayout(next);
    };

    // Per-label copy count (QoL): repeat a single label N times without re-clicking print.
    const keyOf = (p, i) => p.id ?? i;
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
    const [copies, setCopies] = useState(() =>
        Object.fromEntries(products.map((p, i) => [keyOf(p, i), 1]))
    );
    // Which label is currently shown in the magnified detail overlay (null = none).
    const [enlargedIdx, setEnlargedIdx] = useState(null);
    const bump = (k, d) =>
        setCopies((c) => ({ ...c, [k]: clamp((c[k] ?? 1) + d, 1, 99) }));
    const setAll = (n) =>
        setCopies(
            Object.fromEntries(
                products.map((p, i) => [keyOf(p, i), clamp(n, 1, 99)])
            )
        );
    const expanded = useMemo(
        () =>
            products.flatMap((p, i) => {
                const k = keyOf(p, i);
                const n = clamp(copies[k] ?? 1, 1, 99);
                return Array.from({ length: n }, () => ({ p, k }));
            }),
        [products, copies]
    );

    const labelText = (p) => {
        const productName = p.name || '—';
        const productColor = getProductColor(p);
        const colorSuffix = productColor ? ` (${productColor})` : '';

        // Build extraNameParts from parsed_attributes but skip any value that
        // duplicates the color already shown on the name line (otherwise shoes
        // print "(BLACK)" on the name AND "BLACK · 40" on a second line).
        // For a shoe {COLOR:'Black', SIZE:'40'} this leaves ["40"] so the name
        // becomes "CROSS-BUCKLE (BLACK · 40)" — color and size on one line.
        const parsed = Array.isArray(p.parsed_attributes)
            ? p.parsed_attributes
            : [];
        const extraNameParts =
            parsed.length > 0
                ? parsed
                      .map((a) => a.value)
                      .filter((v) => {
                          const trimmed = String(v ?? '').trim();
                          if (!trimmed) return false;
                          if (
                              productColor &&
                              trimmed.toLowerCase() ===
                                  String(productColor).trim().toLowerCase()
                          )
                              return false;
                          return true;
                      })
                : [];

        // Combine any non-color parts (typically the size) onto the name line
        // with a " · " separator. VariantText stays empty so the dedicated
        // variant row below the name is suppressed — saves a row of vertical
        // space on the small 32x22mm label.
        const extraSuffix =
            extraNameParts.length > 0 ? ` · ${extraNameParts.join(' · ')}` : '';

        return {
            name: `${productName}${colorSuffix}${extraSuffix}`,
            variantText: '',
            code: p.barcode || p.sku || 'N/A',
            sku: p.sku || '',
            price: formatPrice ? formatPrice(p.price) : p.price,
        };
    };

    const handlePrint = () => {
        if (!labelsRef.current || products.length === 0) return;
        setPrintError(null);

        // Barcode SVGs come from the rendered preview (react-barcode needs React);
        // everything else is generated cleanly from data so no preview styles leak.
        const cards = labelsRef.current.querySelectorAll('.bc-label');
        const svgByKey = {};
        cards.forEach((card) => {
            const k = card.getAttribute('data-key');
            if (k)
                svgByKey[k] = card.querySelector('.lbc svg')?.outerHTML || '';
        });

        const rows = [];
        for (let i = 0; i < expanded.length; i += LABEL_UP) {
            rows.push(expanded.slice(i, i + LABEL_UP));
        }

        let labelsHtml = '';
        rows.forEach((row) => {
            let cells = '';
            row.forEach(({ p, k }) => {
                const svg = svgByKey[k] || '';
                const t = labelText(p);
                const nameSize = getNameFontSize(
                    t.name,
                    MM.name,
                    NAME_USABLE_MM
                );
                cells += `
                    <div class="bc-label">
                        <div class="ln" style="font-size:${nameSize} !important;">${esc(t.name)}</div>
                        ${t.variantText ? `<div class="lv">${esc(t.variantText)}</div>` : ''}
                        <div class="lbc">${svg}</div>
                        <div class="ls">${esc(t.sku)}</div>
                        <div class="lp"><span class="lpa">${esc(t.price)}</span></div>
                    </div>`;
            });
            labelsHtml += `<div class="lg">${cells}</div>`;
        });

        const printHtml = `<html><head><title>Barcode Labels — 35 × 22 mm</title>
            <style>
                *{margin:0;padding:0;box-sizing:border-box}
                /* Single font stack for the whole label — narrower than Arial Black so
                   long product names don't overflow. Weight controls emphasis, not font. */
                html,body{width:${SHEET_W}mm;height:${LABEL_H}mm;background:#fff;color:#000;
                    font-family:Arial,Helvetica,'Liberation Sans',sans-serif;font-size:0;
                    margin:0;padding:0;-webkit-font-smoothing:antialiased}
                @media print{@page{size:${SHEET_W}mm ${LABEL_H}mm;margin:0mm}
                    html,body{width:${SHEET_W}mm;height:${LABEL_H}mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}}

                .lg{display:grid !important;grid-template-columns:repeat(${LABEL_UP}, ${LABEL_W}mm) !important;
                    column-gap:${GUTTER}mm !important;row-gap:0 !important;
                    justify-content:flex-start !important;width:${SHEET_W}mm !important;
                    height:${LABEL_H}mm !important;max-height:${LABEL_H}mm !important;
                    overflow:hidden !important;align-items:stretch !important;
                    margin:0 !important;padding:0 !important;page-break-inside:avoid !important}

                .bc-label{width:${LABEL_W}mm !important;height:${LABEL_H}mm !important;
                    max-height:${LABEL_H}mm !important;min-height:${LABEL_H}mm !important;
                    padding:${MM.padY} ${MM.padX} !important;
                    display:flex !important;flex-direction:column !important;
                    align-items:center !important;justify-content:center !important;
                    gap:${MM.gap} !important;text-align:center !important;overflow:hidden !important;
                    box-sizing:border-box !important;border:none !important;background:transparent !important;
                    border-radius:0 !important;page-break-inside:avoid !important;page-break-after:avoid !important}

                .ln{font-size:${MM.name} !important;font-weight:700 !important;
                    text-transform:uppercase !important;letter-spacing:0 !important;
                    line-height:1 !important;color:#000 !important;
                    display:block !important;max-width:100% !important;
                    overflow:hidden !important;word-break:break-word !important;
                    margin:0 !important;padding:0 !important;flex:0 0 auto !important}

                .lv{font-size:${MM.variant} !important;font-weight:600 !important;
                    text-transform:uppercase !important;color:#000 !important;
                    letter-spacing:0 !important;line-height:1 !important;
                    white-space:nowrap !important;overflow:hidden !important;
                    text-overflow:ellipsis !important;max-width:100% !important;
                    margin:0 !important;padding:0 !important;flex:0 0 auto !important}

                .lbc{line-height:0 !important;width:100% !important;text-align:center !important;
                    margin:0 !important;padding:0 !important;flex:0 0 auto !important}
                .lbc svg{max-width:100% !important;height:${MM.barcodeH} !important;
                    max-height:${MM.barcodeH} !important;display:inline-block !important;
                    shape-rendering:crispEdges !important}

                .ls{font-size:${MM.sku} !important;font-weight:700 !important;
                    font-family:'Courier New',monospace !important;letter-spacing:0 !important;
                    color:#000 !important;line-height:1 !important;margin:0 !important;
                    padding:0 !important;flex:0 0 auto !important;
                    white-space:nowrap !important;overflow:hidden !important;
                    text-overflow:ellipsis !important;max-width:100% !important}

                .lp{font-weight:900 !important;line-height:1 !important;margin:0 !important;
                    width:100% !important;display:flex !important;align-items:center !important;
                    justify-content:center !important;flex:0 0 auto !important}
                .lpa{font-size:${MM.price} !important;color:#000 !important;line-height:1 !important}
            </style></head><body>
            ${labelsHtml}
        </body></html>`;

        // Open a popup synchronously inside the click handler so the browser doesn't
        // block it as a popup. Then immediately write into it. We can't reliably
        // use window.onload for `print()` — in many browsers document.write() makes
        // the load event never fire, OR it fires before the document is ready.
        // Instead: write+close the document synchronously, then use a microtask delay
        // (long enough for parser to settle, short enough to feel instant) and call
        // print() directly. If the popup is blocked, fall back to a hidden iframe.
        const triggerPrint = (win) => {
            try {
                win.focus();
                // Two RAFs + small delay — guarantees layout is computed and SVGs have
                // their final size before the print dialog opens.
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                        setTimeout(() => {
                            try {
                                win.print();
                            } catch (e) {
                                console.error('Print failed:', e);
                                setPrintError(
                                    'Print failed: ' + (e?.message || e)
                                );
                            }
                        }, 150);
                    })
                );
            } catch (e) {
                console.error('Print trigger failed:', e);
                setPrintError('Print failed: ' + (e?.message || e));
            }
        };

        let printWindow = null;
        try {
            printWindow = window.open('', '_blank', 'width=900,height=700');
        } catch (e) {
            printWindow = null;
        }
        if (printWindow && printWindow.document) {
            try {
                printWindow.document.open();
                printWindow.document.write(printHtml);
                printWindow.document.close();
                printWindow.onafterprint = () => {
                    try {
                        printWindow.close();
                    } catch (_) {}
                };
                triggerPrint(printWindow);
            } catch (e) {
                console.error('Popup write failed, falling back to iframe:', e);
                printWindow = null;
            }
        }
        if (!printWindow) {
            // Fallback: hidden iframe. Doesn't need popup permission, prints within
            // the same tab. User clicks the iframe's print dialog and then we remove it.
            const iframe = document.createElement('iframe');
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            iframe.setAttribute('aria-hidden', 'true');
            iframe.title = 'barcode-print';
            document.body.appendChild(iframe);
            const iwin = iframe.contentWindow;
            const idoc = iframe.contentDocument || (iwin && iwin.document);
            if (!idoc) {
                setPrintError(
                    'Could not open the print preview. Allow popups for this site, or turn off the popup blocker, and try again.'
                );
                return;
            }
            idoc.open();
            idoc.write(printHtml);
            idoc.close();
            // Auto-remove iframe shortly after the print dialog closes.
            iwin.onafterprint = () =>
                setTimeout(() => {
                    try {
                        iframe.remove();
                    } catch (_) {}
                }, 500);
            // Safety net: remove iframe after 60s if user never prints.
            setTimeout(() => {
                try {
                    iframe.remove();
                } catch (_) {}
            }, 60000);
            triggerPrint(iwin);
        }
    };

    if (!products || products.length === 0) return null;

    // ESC closes the magnified detail overlay (if open).
    useEffect(() => {
        if (enlargedIdx === null) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setEnlargedIdx(null);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [enlargedIdx]);

    return (
        <div className="fixed inset-0 z-200 flex items-center justify-center font-sans">
            <div
                className="absolute inset-0 bg-foreground/25"
                onClick={onClose}
            />
            <div className="relative flex max-h-[88vh] w-[94vw] max-w-7xl flex-col overflow-hidden border border-border bg-background">
                <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-4">
                    <div>
                        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7a5c40] dark:text-[#b18a62]">
                            Labels
                        </p>
                        <h2 className="mt-1.5 font-serif text-[22px] leading-none text-foreground">
                            Barcode labels
                        </h2>
                        <p className="mt-1.5 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                            {expanded.length} label
                            {expanded.length > 1 ? 's' : ''} · {LABEL_W} x{' '}
                            {LABEL_H} mm · {LABEL_UP}-up
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <label className="flex h-9 items-center gap-2 border border-border px-2.5">
                            <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                                Copies each
                            </span>
                            <input
                                type="number"
                                min={1}
                                max={99}
                                defaultValue={1}
                                onChange={(e) =>
                                    setAll(
                                        parseInt(e.target.value || '1', 10) || 1
                                    )
                                }
                                className="h-6 w-10 bg-transparent text-center font-mono text-[12px] tabular-nums text-foreground outline-none [appearance:textfield]"
                            />
                        </label>
                        <button
                            type="button"
                            onClick={() => setShowSettings((v) => !v)}
                            aria-label="Toggle label layout settings"
                            title="Label layout settings"
                            className={`grid h-9 w-9 place-items-center border transition-colors duration-150 ${
                                showSettings
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                            }`}
                        >
                            <SlidersHorizontal size={14} strokeWidth={1.8} />
                        </button>
                        <button
                            onClick={handlePrint}
                            className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[10.5px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                        >
                            <Printer size={13} strokeWidth={1.8} />
                            Print all
                        </button>
                        <button
                            onClick={onClose}
                            aria-label="Close"
                            className="grid h-9 w-9 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                        >
                            <X size={15} strokeWidth={1.8} />
                        </button>
                    </div>
                </div>

                {showSettings && (
                    <div className="border-b border-border bg-card px-5 py-4">
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                            <label className="block">
                                <span className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Width (mm)
                                </span>
                                <input
                                    type="number"
                                    min="10"
                                    step="1"
                                    value={layout.label.widthMm}
                                    onChange={(e) =>
                                        handleLayoutFieldChange(
                                            'label',
                                            'widthMm',
                                            e.target.value
                                        )
                                    }
                                    className="h-9 w-full border border-border bg-background px-2.5 font-mono text-[12px] tabular-nums text-foreground outline-none transition-colors duration-150 focus:border-foreground/30"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Height (mm)
                                </span>
                                <input
                                    type="number"
                                    min="10"
                                    step="1"
                                    value={layout.label.heightMm}
                                    onChange={(e) =>
                                        handleLayoutFieldChange(
                                            'label',
                                            'heightMm',
                                            e.target.value
                                        )
                                    }
                                    className="h-9 w-full border border-border bg-background px-2.5 font-mono text-[12px] tabular-nums text-foreground outline-none transition-colors duration-150 focus:border-foreground/30"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Per row
                                </span>
                                <input
                                    type="number"
                                    min="1"
                                    max="4"
                                    step="1"
                                    value={layout.label.labelsPerRow}
                                    onChange={(e) =>
                                        handleLayoutFieldChange(
                                            'label',
                                            'labelsPerRow',
                                            e.target.value
                                        )
                                    }
                                    className="h-9 w-full border border-border bg-background px-2.5 font-mono text-[12px] tabular-nums text-foreground outline-none transition-colors duration-150 focus:border-foreground/30"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                    Gutter (mm)
                                </span>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={layout.label.gutterMm}
                                    onChange={(e) =>
                                        handleLayoutFieldChange(
                                            'label',
                                            'gutterMm',
                                            e.target.value
                                        )
                                    }
                                    className="h-9 w-full border border-border bg-background px-2.5 font-mono text-[12px] tabular-nums text-foreground outline-none transition-colors duration-150 focus:border-foreground/30"
                                />
                            </label>
                        </div>
                        <div className="mt-3 flex items-center justify-end gap-3 border-t border-border pt-3">
                            <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                                Sheet {SHEET_W} mm
                            </span>
                            <button
                                onClick={saveLayout}
                                className="h-9 border border-border px-3 text-[10.5px] uppercase tracking-[0.14em] text-foreground transition-colors duration-150 hover:bg-secondary"
                            >
                                Save layout
                            </button>
                        </div>
                    </div>
                )}

                <div className="attire-scrollbar flex-1 overflow-y-auto bg-secondary p-6">
                    {printError && (
                        <p className="mb-4 border-l-2 border-l-destructive bg-background px-3 py-2 text-[12px] text-destructive">
                            {printError}
                        </p>
                    )}
                    <div className="mb-4 flex flex-wrap items-baseline gap-2">
                        <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                            In the print dialog
                        </span>
                        <span className="text-[11.5px] text-muted-foreground">
                            set margins to none, scale to 100% (actual size),
                            and use - / + under a label for copies.
                        </span>
                    </div>
                    <div
                        ref={labelsRef}
                        className="grid"
                        style={{
                            // One grid column per label, each column exactly the
                            // printed label width (aspect-ratio LABEL_W/LABEL_H keeps
                            // the shape true-to-print). Columns are FIXED px, not
                            // minmax(px, 1fr): a barcode SVG is drawn at its natural
                            // 96 DPI width, which can be wider than the column, so a
                            // 1fr grid item grew to fit the SVG and the cards bled
                            // into their neighbours — swallowing the gutter. The print
                            // sheet layout (2-up etc.) is built separately in
                            // handlePrint() — this is preview only.
                            gridTemplateColumns: `repeat(auto-fill, ${PREVIEW_CARD_W}px)`,
                            columnGap: `${PREVIEW_GUTTER}px`,
                            rowGap: '12px',
                            justifyContent: 'flex-start',
                            width: '100%',
                        }}
                    >
                        {products.map((p, idx) => {
                            const t = labelText(p);
                            const k = p.id ?? idx;
                            // Each preview is a true-to-print label rendered at a scaled-up
                            // visual size (scale = px-per-mm ratio at 96 DPI: 1mm = 3.78px).
                            // The preview's INTERNAL CSS matches the print CSS exactly, so
                            // the on-screen card is WYSIWYG against the printed output.
                            const nameSizePx =
                                parseFloat(
                                    getNameFontSize(
                                        t.name,
                                        MM.name,
                                        NAME_USABLE_MM
                                    )
                                ) * PREVIEW_SCALE;
                            return (
                                <div
                                    key={k}
                                    className="flex flex-col items-center gap-3 group"
                                >
                                    {/* True-to-print card. WYSIWYG sizing — same internal CSS as the
                                   printed output so what you see is what prints. */}
                                    <div
                                        data-key={k}
                                        className="bc-label relative border border-border bg-white"
                                        style={{
                                            // Width comes from the grid column (auto-fill
                                            // minmax above). Height is derived from width via
                                            // aspect-ratio so the card keeps its true-to-print
                                            // shape regardless of column size.
                                            width: '100%',
                                            aspectRatio: `${LABEL_W} / ${LABEL_H}`,
                                            padding: `${parseFloat(MM.padY) * PREVIEW_SCALE}px ${parseFloat(MM.padX) * PREVIEW_SCALE}px`,
                                            ...baseCardStyle,
                                            justifyContent: 'flex-start',
                                            gap: `${parseFloat(MM.gap) * PREVIEW_SCALE}px`,
                                        }}
                                    >
                                        {/* Magnifier button — top-right of the card. Click to open an
                                       enlarged detail view of this single label so the user can
                                       actually inspect the barcode + text before printing. */}
                                        <button
                                            type="button"
                                            aria-label={`Enlarge label ${t.name}`}
                                            onClick={() => setEnlargedIdx(k)}
                                            className="absolute right-0 top-0 grid h-5 w-5 place-items-center border border-transparent bg-white/90 text-muted-foreground transition-colors duration-150 hover:border-border hover:text-foreground"
                                            title="Enlarge to inspect"
                                        >
                                            <svg
                                                width="10"
                                                height="10"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <circle cx="11" cy="11" r="8" />
                                                <line
                                                    x1="21"
                                                    y1="21"
                                                    x2="16.65"
                                                    y2="16.65"
                                                />
                                                <line
                                                    x1="11"
                                                    y1="8"
                                                    x2="11"
                                                    y2="14"
                                                />
                                                <line
                                                    x1="8"
                                                    y1="11"
                                                    x2="14"
                                                    y2="11"
                                                />
                                            </svg>
                                        </button>
                                        <div
                                            className="ln"
                                            style={{
                                                width: '100%',
                                                fontSize: `${nameSizePx}px`,
                                                fontWeight: 700,
                                                textTransform: 'uppercase',
                                                lineHeight: 1,
                                                color: '#000',
                                                whiteSpace: 'normal',
                                                overflow: 'hidden',
                                                wordBreak: 'break-word',
                                                maxWidth: '100%',
                                                flex: '0 0 auto',
                                                margin: 0,
                                                padding: 0,
                                            }}
                                        >
                                            {t.name}
                                        </div>
                                        {t.variantText && (
                                            <div
                                                className="lv"
                                                style={{
                                                    width: '100%',
                                                    fontSize: `${parseFloat(MM.variant) * PREVIEW_SCALE}px`,
                                                    fontWeight: 600,
                                                    color: '#000',
                                                    textTransform: 'uppercase',
                                                    lineHeight: 1,
                                                    whiteSpace: 'nowrap',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    maxWidth: '100%',
                                                    flex: '0 0 auto',
                                                    margin: 0,
                                                    padding: 0,
                                                }}
                                            >
                                                {t.variantText}
                                            </div>
                                        )}
                                        <div
                                            className="lbc"
                                            style={{
                                                width: '100%',
                                                textAlign: 'center',
                                                lineHeight: 0,
                                                flex: '0 0 auto',
                                                margin: 0,
                                                padding: 0,
                                            }}
                                        >
                                            {/* margin={0} + left/right only: jsbarcode's `margin` is SVG
                                           padding on ALL four sides, and the vertical half inflated
                                           the barcode box past the configured barcodeHeight — the
                                           print CSS then scaled the whole SVG down, printing a
                                           smaller barcode than the preview showed (and pushing the
                                           price out of the label). The horizontal margin is the
                                           barcode quiet zone that stops multi-beep scans, so it is
                                           kept; the vertical space is just white label stock.
                                           NB: marginTop/Bottom fall back to `margin` via `||`, so
                                           margin MUST be 0 for the per-side margins to take effect.
                                           max-w-full mirrors the print CSS so an over-wide barcode
                                           scales down on screen exactly like it prints. */}
                                            <Barcode
                                                className="max-w-full"
                                                value={t.code}
                                                format="CODE128"
                                                width={1.2}
                                                height={Math.round(
                                                    parseFloat(MM.barcodeH) *
                                                        PREVIEW_SCALE
                                                )}
                                                displayValue={false}
                                                margin={0}
                                                marginLeft={6}
                                                marginRight={6}
                                                background="#fff"
                                            />
                                        </div>
                                        <div
                                            className="ls"
                                            style={{
                                                fontSize: `${parseFloat(MM.sku) * PREVIEW_SCALE}px`,
                                                fontFamily:
                                                    "'Courier New', monospace",
                                                fontWeight: 700,
                                                color: '#000',
                                                lineHeight: 1,
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                maxWidth: '100%',
                                                flex: '0 0 auto',
                                                margin: 0,
                                                padding: 0,
                                            }}
                                        >
                                            {t.sku || t.code}
                                        </div>
                                        <div
                                            className="lp"
                                            style={{
                                                width: '100%',
                                                fontWeight: 900,
                                                lineHeight: 1,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flex: '0 0 auto',
                                                margin: 0,
                                            }}
                                        >
                                            <span
                                                className="lpa"
                                                style={{
                                                    fontSize: `${parseFloat(MM.price) * PREVIEW_SCALE}px`,
                                                    color: '#000',
                                                }}
                                            >
                                                {t.price}
                                            </span>
                                        </div>
                                    </div>
                                    {/* Copies stepper — OUTSIDE the print card so it has its own row
                                   and never gets clipped by the card's overflow:hidden. */}
                                    <div
                                        className="flex w-full min-w-0 items-center justify-between gap-1 border border-border bg-card px-2 py-1"
                                        title="Copies"
                                    >
                                        {/* Icon instead of the word "Copies": at the true 32mm card
                                       width the word truncated to "COP…" and pushed the + / -
                                       buttons to the pill edge. */}
                                        <Copy
                                            size={11}
                                            strokeWidth={1.8}
                                            className="shrink-0 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <span className="sr-only">Copies</span>
                                        <div className="flex items-center gap-1 shrink-0">
                                            <button
                                                type="button"
                                                aria-label={`Decrease copies for ${t.name}`}
                                                onClick={() => bump(k, -1)}
                                                className="grid h-6 w-6 place-items-center text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                            >
                                                <Minus
                                                    size={11}
                                                    strokeWidth={2}
                                                />
                                            </button>
                                            <span className="w-5 text-center font-mono text-[11px] tabular-nums text-foreground">
                                                {copies[k] ?? 1}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Increase copies for ${t.name}`}
                                                onClick={() => bump(k, 1)}
                                                className="grid h-6 w-6 place-items-center text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                            >
                                                <Plus
                                                    size={11}
                                                    strokeWidth={2}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Magnified detail overlay — opens when user clicks the magnifier on a preview.
                Renders the SAME label structure at 4× scale (528×332 px) so the user can
                actually inspect barcode + text + price before printing. ESC or backdrop
                click closes. The printed output is unchanged. */}
            {enlargedIdx !== null &&
                (() => {
                    const ep = products.find(
                        (pp, i) => keyOf(pp, i) === enlargedIdx
                    );
                    if (!ep) return null;
                    const et = labelText(ep);
                    const BIG = PREVIEW_SCALE * 4; // 15.12 px per mm
                    return (
                        <div
                            className="fixed inset-0 z-300 flex items-center justify-center p-6"
                            onClick={() => setEnlargedIdx(null)}
                        >
                            <div className="absolute inset-0 bg-foreground/40" />
                            <div
                                className="relative flex max-h-[85vh] max-w-[90vw] flex-col items-center border border-border bg-background p-5"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="mb-4 flex w-full items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                            Preview at 4x
                                        </p>
                                        <p className="mt-1 truncate text-[13.5px] text-foreground">
                                            {et.name}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setEnlargedIdx(null)}
                                        className="grid h-8 w-8 shrink-0 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                        aria-label="Close preview"
                                    >
                                        <X size={14} strokeWidth={1.8} />
                                    </button>
                                </div>
                                {/* Same .bc-label structure, just scaled. Print output untouched. */}
                                <div
                                    className="bc-label border border-border bg-white"
                                    style={{
                                        width: `${LABEL_W * BIG}px`,
                                        height: `${LABEL_H * BIG}px`,
                                        padding: `${parseFloat(MM.padY) * BIG}px ${parseFloat(MM.padX) * BIG}px`,
                                        ...baseCardStyle,
                                        justifyContent: 'flex-start',
                                        gap: `${parseFloat(MM.gap) * BIG}px`,
                                    }}
                                >
                                    <div
                                        style={{
                                            width: '100%',
                                            fontSize: `${parseFloat(getNameFontSize(et.name, MM.name, NAME_USABLE_MM)) * BIG}px`,
                                            fontWeight: 700,
                                            textTransform: 'uppercase',
                                            lineHeight: 1,
                                            color: '#000',
                                            whiteSpace: 'normal',
                                            overflow: 'hidden',
                                            wordBreak: 'break-word',
                                            maxWidth: '100%',
                                            flex: '0 0 auto',
                                            margin: 0,
                                            padding: 0,
                                        }}
                                    >
                                        {et.name}
                                    </div>
                                    {et.variantText && (
                                        <div
                                            style={{
                                                width: '100%',
                                                fontSize: `${parseFloat(MM.variant) * BIG}px`,
                                                fontWeight: 600,
                                                color: '#000',
                                                textTransform: 'uppercase',
                                                lineHeight: 1,
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                maxWidth: '100%',
                                                flex: '0 0 auto',
                                                margin: 0,
                                                padding: 0,
                                            }}
                                        >
                                            {et.variantText}
                                        </div>
                                    )}
                                    <div
                                        style={{
                                            width: '100%',
                                            textAlign: 'center',
                                            lineHeight: 0,
                                            flex: '0 0 auto',
                                            margin: 0,
                                            padding: 0,
                                        }}
                                    >
                                        <Barcode
                                            className="max-w-full"
                                            value={et.code}
                                            format="CODE128"
                                            width={1.2}
                                            height={Math.round(
                                                parseFloat(MM.barcodeH) * BIG
                                            )}
                                            displayValue={false}
                                            margin={0}
                                            marginLeft={6}
                                            marginRight={6}
                                            background="#fff"
                                        />
                                    </div>
                                    <div
                                        style={{
                                            fontSize: `${parseFloat(MM.sku) * BIG}px`,
                                            fontFamily:
                                                "'Courier New', monospace",
                                            fontWeight: 700,
                                            color: '#000',
                                            lineHeight: 1,
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            maxWidth: '100%',
                                            flex: '0 0 auto',
                                            margin: 0,
                                            padding: 0,
                                        }}
                                    >
                                        {et.sku || et.code}
                                    </div>
                                    <div
                                        style={{
                                            width: '100%',
                                            fontWeight: 900,
                                            lineHeight: 1,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flex: '0 0 auto',
                                            margin: 0,
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontSize: `${parseFloat(MM.price) * BIG}px`,
                                                color: '#000',
                                            }}
                                        >
                                            {et.price}
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-4 text-[11.5px] text-muted-foreground">
                                    The same layout that prints, zoomed up to
                                    check it.
                                </div>
                            </div>
                        </div>
                    );
                })()}
        </div>
    );
};

export default BarcodePrintModal;
