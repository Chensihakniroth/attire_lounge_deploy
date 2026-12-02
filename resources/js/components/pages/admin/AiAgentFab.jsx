import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Bot } from 'lucide-react';

/**
 * Opens the AI data assistant. Only renders while the admin is authenticated
 * and browsing admin routes (not on the login page or the chat itself).
 *
 * The button is an action, not a status light: no pulsing dot, no gradient,
 * no glow. It sits in the chrome like every other control.
 */
export default function AiAgentFab({ variant = 'fab' }) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [authed, setAuthed] = useState(false);

    useEffect(() => {
        setAuthed(
            !!(
                localStorage.getItem('admin_token') ||
                sessionStorage.getItem('admin_token')
            )
        );
    }, []);

    if (
        !authed ||
        !pathname.startsWith('/admin') ||
        pathname === '/admin/login' ||
        pathname === '/admin/ai'
    ) {
        return null;
    }

    if (variant === 'header') {
        return (
            <button
                type="button"
                onClick={() => navigate('/admin/ai')}
                aria-label="Open the AI assistant"
                title="Ask Attire AI"
                className="group flex items-center gap-2 border border-border bg-secondary px-2.5 py-2 transition-colors duration-150 hover:bg-white/[0.07] sm:px-3"
            >
                <Bot
                    size={15}
                    strokeWidth={1.5}
                    className="text-muted-foreground group-hover:text-foreground"
                />
                <span className="hidden text-[12px] font-medium text-foreground sm:block">
                    AI
                </span>
            </button>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 z-[1000]">
            <button
                type="button"
                onClick={() => navigate('/admin/ai')}
                aria-label="Open the AI assistant"
                className="group relative flex h-12 w-12 items-center justify-center  bg-primary text-primary-foreground shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)] shadow-black/25 transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.97]"
            >
                <Bot size={20} strokeWidth={1.5} />
                <span className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap border border-border bg-card px-2.5 py-1.5 text-[12px] text-foreground opacity-0 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)] transition-opacity duration-150 group-hover:opacity-100">
                    Ask Attire AI
                </span>
            </button>
        </div>
    );
}
