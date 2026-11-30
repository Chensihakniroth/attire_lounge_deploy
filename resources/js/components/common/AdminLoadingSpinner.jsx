import React from 'react';
import { LumaSpin } from "../ui/luma-spin";

const AdminLoadingSpinner = () => {
    return (
        <div className="flex h-full min-h-[100vh] w-full flex-1 flex-col items-center justify-center gap-4 bg-background transition-colors duration-300">
            <LumaSpin size="xl" />
            <p className="text-[12px] text-muted-foreground">Loading the admin panel</p>
        </div>
    );
};

export default AdminLoadingSpinner;
