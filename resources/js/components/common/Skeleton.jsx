import React from 'react';

// A skeleton is a shape, not a comment: Tailwind's own animate-pulse is the
// animation, and the injected keyframes that used to ride along here were
// referenced by nothing.
const Skeleton = ({ className = '' }) => (
    <div
        className={`bg-secondary animate-pulse ${className}`}
        style={{ willChange: 'opacity' }}
    />
);

export default Skeleton;
