import React from 'react';
import {
    Activity,
    User,
    Calendar,
    ShoppingBag,
    Gift,
    ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAdmin } from './AdminContext';
import { useQuery } from '@tanstack/react-query';
import API from '../../../api';

const iconFor = (type) => {
    switch (type) {
        case 'appointment':
            return Calendar;
        case 'customer':
            return User;
        case 'product':
            return ShoppingBag;
        case 'gift':
            return Gift;
        default:
            return Activity;
    }
};

const timeAgo = (dateString) => {
    if (!dateString) return '';
    const diffMs = new Date() - new Date(dateString);
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
};

/** One row of the appointment book: who, what, when. Nothing else. */
const ActivityItem = ({ item, type }) => {
    const Icon = iconFor(type);

    const primaryText =
        type === 'appointment'
            ? item.service || item.appointment_type || 'Bespoke fitting'
            : item.name || 'Client registration';

    const secondaryText =
        type === 'appointment'
            ? item.name
                ? `${item.name}${item.status ? ` · ${item.status}` : ''}`
                : item.phone || item.email || 'Scheduled booking'
            : item.email ||
              item.phone ||
              item.nationality ||
              'New client profile';

    return (
        <div className="flex gap-3">
            <Icon
                size={14}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] text-foreground">
                    {primaryText}
                </p>
                <p className="truncate text-[11.5px] text-muted-foreground">
                    {secondaryText}
                </p>
            </div>
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                {timeAgo(item.created_at)}
            </span>
        </div>
    );
};

const RecentActivityWidget = () => {
    const { activeOutlet } = useAdmin() || {};

    const { data: recentActivities = [] } = useQuery({
        queryKey: ['admin-recent-activities', activeOutlet],
        queryFn: async () => {
            const [appointments, customers] = await Promise.all([
                API.getAdminAppointments({ per_page: 5 }).catch(() => ({
                    data: [],
                })),
                API.getAdminCustomers({ per_page: 5 }).catch(() => ({
                    data: [],
                })),
            ]);

            const appList = Array.isArray(appointments)
                ? appointments
                : Array.isArray(appointments?.data)
                  ? appointments.data
                  : [];

            const custList = Array.isArray(customers)
                ? customers
                : Array.isArray(customers?.data)
                  ? customers.data
                  : [];

            return [
                ...appList.map((item) => ({ ...item, type: 'appointment' })),
                ...custList.map((item) => ({ ...item, type: 'customer' })),
            ]
                .sort(
                    (a, b) =>
                        new Date(b.created_at || 0) -
                        new Date(a.created_at || 0)
                )
                .slice(0, 6);
        },
        staleTime: 60000,
    });

    return (
        <div className="flex flex-col">
            <div className="flex-1 space-y-3.5 overflow-y-auto">
                {recentActivities.length === 0 ? (
                    <p className="py-6 text-[12px] text-muted-foreground">
                        Nothing yet
                    </p>
                ) : (
                    recentActivities.map((item) => (
                        <ActivityItem
                            key={`${item.type}-${item.id}`}
                            item={item}
                            type={item.type}
                        />
                    ))
                )}
            </div>

            <Link
                to="/admin/appointments"
                className="-my-1.5 mt-4 flex items-center py-1.5 gap-1.5 text-[12px] text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
                All appointments
                <ArrowRight size={12} strokeWidth={1.5} />
            </Link>
        </div>
    );
};

export default RecentActivityWidget;
