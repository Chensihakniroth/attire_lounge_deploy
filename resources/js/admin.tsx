import React from 'react';
import ReactDOM from 'react-dom/client';
import './bootstrap';
import AdminApp from './components/AdminApp.tsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';

const container = document.getElementById('admin-app');

// The admin runs its own warm token ramp. It lives on <body> as well as the
// app wrapper so portalled UI (modals, toasts) mounted on body picks it up.
// admin.tsx only loads on the admin page, so the storefront never sees it.
document.body.classList.add('admin-theme');

if (container) {
    const root = ReactDOM.createRoot(container);
    root.render(
        <React.StrictMode>
            <ErrorBoundary>
                <AdminApp />
            </ErrorBoundary>
        </React.StrictMode>
    );
} else {
    console.error('Admin root element not found');
}