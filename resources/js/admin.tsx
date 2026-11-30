import React from 'react';
import ReactDOM from 'react-dom/client';
import './bootstrap';
import AdminApp from './components/AdminApp.tsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';

const container = document.getElementById('admin-app');

// The admin runs its own warm token ramp. It lives on <html> and <body> as well
// as the app wrapper: <html> paints the page canvas, and portalled UI (modals,
// toasts) mounts on body. admin.tsx only loads on the admin page, so the
// storefront never sees it.
document.documentElement.classList.add('admin-theme');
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