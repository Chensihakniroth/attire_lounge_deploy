import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isSafari } from '../../helpers/browserUtils';

const PolicyLayout = ({ title, lastUpdated, children }) => {
    const [isSafariBrowser, setIsSafariBrowser] = useState(false);

    useEffect(() => {
        setIsSafariBrowser(isSafari());
    }, []);

    return (
        <div className="min-h-screen bg-[#faf8f3] relative overflow-hidden">
            <div className="relative z-10 pt-32 pb-24 px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto">
                    {/* Breadcrumbs */}
                    <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="flex items-center gap-2 text-xs text-[#35505a]/50 uppercase tracking-widest mb-12 font-medium"
                    >
                        <Link to="/" className="hover:text-attire-bronze transition-colors">Home</Link>
                        <ChevronRight className="w-3 h-3" />
                        <span className="text-attire-bronze">{title}</span>
                    </motion.div>

                    {/* Header */}
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        className="text-center mb-20"
                    >
                        <h1 className="text-5xl md:text-7xl font-serif text-[#0d3542] mb-6 tracking-tight">
                            {title}
                        </h1>
                        {lastUpdated && (
                            <div className="inline-block px-4 py-2 rounded-full border border-[#0d3542]/12 bg-white/5">
                                <span className="text-sm text-[#35505a]/80">Last Updated: <span className="text-attire-bronze font-medium">{lastUpdated}</span></span>
                            </div>
                        )}
                    </motion.div>

                    {/* Content Card */}
                    <motion.div 
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="relative"
                    >
                        <div className="relative bg-black/40 border border-[#0d3542]/12 rounded-[2rem] p-8 md:p-16 shadow-2xl overflow-hidden">
                            {/* Decorative Line */}
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-gradient-to-r from-transparent via-attire-accent to-transparent opacity-50" />
                            
                            <div className="prose prose-invert prose-lg max-w-none prose-headings:font-serif prose-headings:text-[#0d3542] prose-p:text-[#35505a] prose-li:text-[#35505a] prose-strong:text-[#0d3542] prose-a:text-attire-bronze hover:prose-a:text-[#0d3542]">
                                {children}
                            </div>

                            {/* Bottom fade for a polished look */}
                            <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default PolicyLayout;
