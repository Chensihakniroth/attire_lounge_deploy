import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Loader2 } from 'lucide-react';
import { useAdmin } from './AdminContext';
import API from '../../../api';

const LOGO_URL = 'https://bucket-production-4ca0.up.railway.app/product-assets/uploads/asset/ALO.png';

/**
 * The house signs in the way it opens the shop: quietly. One column, one
 * action. The only ornament is the day's date over a bronze rule, the same
 * mark this back office puts under every day it names.
 */
const AdminLogin = () => {
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { setUserData, adminToken, userRoles } = useAdmin();

    const today = new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    // Already signed in: straight through.
    useEffect(() => {
        if (adminToken && userRoles.length > 0) {
            navigate('/admin');
        }
    }, [adminToken, userRoles, navigate]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await API.adminLogin({ login, password });
            const responseData = response?.data?.data ?? response?.data ?? response;

            if (!responseData || !responseData.token) {
                throw new Error('Invalid response from server');
            }

            // Context persists the token; give it a beat before routing.
            setUserData(responseData);
            setTimeout(() => navigate('/admin'), 100);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Could not sign in. Try again.');
            setPassword('');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-dvh items-center justify-center bg-background px-6 py-16 font-sans text-foreground">
            <div className="w-full max-w-[384px]">

                <div className="flex items-center gap-3">
                    <img src={LOGO_URL} alt="" className="h-10 w-auto object-contain" />
                    <span className="font-serif text-[17px] leading-none text-foreground">
                        Attire Lounge Official
                    </span>
                </div>
                <p className="mt-3 text-[13px] text-muted-foreground">
                    Styling house, Phnom Penh
                </p>

                <div className="mt-6">
                    <p className="text-[12px] tabular-nums text-muted-foreground">{today}</p>
                    <div className="mt-2 h-px w-12 bg-primary/60" />
                </div>

                <h1 className="mt-8 text-[28px] font-medium leading-tight text-foreground">
                    Sign in
                </h1>

                <form onSubmit={handleLogin} className="mt-6 space-y-5">
                    <div className="space-y-2">
                        <label
                            htmlFor="admin-login-identity"
                            className="block text-[12px] text-muted-foreground"
                        >
                            Username or email
                        </label>
                        <input
                            id="admin-login-identity"
                            type="text"
                            autoComplete="username"
                            value={login}
                            onChange={(e) => setLogin(e.target.value)}
                            className="h-11 w-full rounded-[10px] border border-input bg-card px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/60 transition-colors duration-150 focus:border-primary/50 focus:outline-none"
                            placeholder="Username or email"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="admin-login-password"
                            className="block text-[12px] text-muted-foreground"
                        >
                            Password
                        </label>
                        <input
                            id="admin-login-password"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="h-11 w-full rounded-[10px] border border-input bg-card px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/60 transition-colors duration-150 focus:border-primary/50 focus:outline-none"
                            placeholder="Password"
                            required
                        />
                    </div>

                    <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[13px] text-muted-foreground">
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="peer sr-only"
                        />
                        <span className="grid h-4 w-4 place-items-center rounded-[4px] border border-input bg-card transition-colors duration-150 peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:border-primary">
                            {rememberMe && (
                                <Check size={11} strokeWidth={3} className="text-primary-foreground" />
                            )}
                        </span>
                        Remember me
                    </label>

                    {error && (
                        <div className="flex items-start gap-2 text-[13px] text-destructive">
                            <AlertCircle size={15} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                            <p>{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary text-[14px] font-medium text-primary-foreground transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.99] disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Signing in
                            </>
                        ) : (
                            <>
                                Sign in
                                <ArrowRight size={16} strokeWidth={1.5} />
                            </>
                        )}
                    </button>
                </form>

                <p className="mt-10 text-[12px] text-muted-foreground">
                    © 2026 Attire Lounge Official
                </p>
            </div>
        </div>
    );
};

export default AdminLogin;