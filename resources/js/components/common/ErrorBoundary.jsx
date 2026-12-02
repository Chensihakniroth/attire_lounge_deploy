import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error('React Error Boundary caught:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-[100dvh] items-center justify-center bg-[#faf8f3] px-6">
                    <div className="w-full max-w-[420px] border-t border-[#0d3542]/12 pt-10">
                        <h2 className="font-serif text-[clamp(22px,2.4vw,30px)] leading-[1.2] tracking-[-0.005em] text-[#0d3542]">
                            Something went wrong
                        </h2>
                        <p className="mt-4 max-w-[46ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                            We're working to fix this issue.
                        </p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-8 border border-[#0d3542]/80 px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px"
                        >
                            Reload Page
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
