import React from 'react';
import ProductCatalog from './ProductCatalog';
import ModernModal from '../../common/ModernModal';

const ProductSearchModal = ({ isOpen, onClose }) => {
    return (
        <ModernModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="max-w-[95vw]"
            showCloseButton={false}
        >
            <div className="relative flex h-[90vh] flex-col">
                {/* Integrated Catalog Dashboard */}
                <div className="flex-1 overflow-hidden">
                    <ProductCatalog onSearchClick={onClose} />
                </div>

                {/* Footer: the keyboard hint, and the way out */}
                <div className="flex items-center justify-between border-t border-border bg-card px-5 py-3">
                    <div className="flex items-center gap-2">
                        <span className="border border-border px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">
                            Esc
                        </span>
                        <span className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                            to close
                        </span>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-9 border border-border px-4 text-[10.5px] uppercase tracking-[0.14em] text-foreground transition-colors duration-150 hover:bg-secondary"
                    >
                        Close
                    </button>
                </div>
            </div>
        </ModernModal>
    );
};

export default ProductSearchModal;
