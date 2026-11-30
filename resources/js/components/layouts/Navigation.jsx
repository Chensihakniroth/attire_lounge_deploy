import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Heart, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFavorites } from '../../context/FavoritesContext.jsx';

/**
 * Navigation follows the drafted storefront bar: wordmark centred, actions
 * right, hairline in the solid state. The bar carries no inline links on
 * purpose. Every destination lives in the drawer, so there is one place to
 * look rather than two lists that can drift out of sync.
 */
const MENU_ITEMS = [
  { name: 'Home', path: '/' },
  { name: 'Collections', path: '/collections' },
  { name: 'Lookbook', path: '/lookbook' },
  { name: 'Gifts', path: '/customize-gift' },
  { name: 'Contact', path: '/contact' },
];

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isLookbookFilterOpen, setIsLookbookFilterOpen] = useState(false);
  const { favorites } = useFavorites();
  const navRef = useRef(null);
  const location = useLocation();

  // Glass is cheap here (one small blur, never animated) but it is still GPU
  // work. On a machine with little memory or few cores, fall back to a denser
  // solid band so scrolling stays smooth.
  useEffect(() => {
    const mem = navigator.deviceMemory;
    const cores = navigator.hardwareConcurrency;
    if ((mem && mem <= 4) || (cores && cores <= 4)) {
      document.documentElement.classList.add('site-nav-noblur');
    }
  }, []);

  useEffect(() => {
    const handler = ({ detail }) => setIsLookbookFilterOpen(detail.isFilterOpen);
    window.addEventListener('lookbookFilterStateChange', handler);
    return () => window.removeEventListener('lookbookFilterStateChange', handler);
  }, []);

  const isHomePage = location.pathname === '/';
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      window.dispatchEvent(new CustomEvent('menuStateChange', { detail: { isMenuOpen } }));
    }, 50);
    return () => clearTimeout(timer);
  }, [isMenuOpen]);

  useEffect(() => {
    const onNativeScroll = () => setIsScrolled(window.scrollY >= 5);
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    return () => window.removeEventListener('scroll', onNativeScroll);
  }, []);

  useEffect(() => {
    const handleEscape = (e) => { if (e.key === 'Escape') setIsMenuOpen(false); };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  // Over the home hero the bar sits directly on the video. Everywhere else, and
  // as soon as the page moves, it becomes a solid band with a hairline.
  const isTransparentNav = isHomePage && !isScrolled && !isMenuOpen;

  const navVariants = { visible: { y: '0%', opacity: 1 }, hidden: { y: '-100%', opacity: 0 } };
  const navTransition = { duration: 0.2, ease: 'easeInOut' };
  const sidebarVariants = {
    open: { x: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
    closed: { x: '-100%', transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } },
  };
  const listVariants = {
    open: { transition: { staggerChildren: 0.035, delayChildren: 0.06 } },
    closed: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
  };
  const itemVariants = {
    open: { y: 0, opacity: 1, transition: { duration: 0.28, ease: 'easeOut' } },
    closed: { y: 12, opacity: 0, transition: { duration: 0.16, ease: 'easeIn' } },
  };

  if ((isLookbookFilterOpen && isMobile) || isAdminRoute) return null;

  const navContent = (
    <>
      <motion.nav
        ref={navRef}
        initial="visible"
        animate="visible"
        variants={navVariants}
        transition={navTransition}
        className={`print:hidden fixed inset-x-0 top-0 z-50 ${isTransparentNav ? 'site-nav-clear' : 'site-nav-glass'}`}
      >
        <div className="mx-auto max-w-[1400px] px-6 md:px-10">
          <div className="relative flex h-16 items-center justify-between md:h-[78px]">

            {/* Menu toggle, pinned to the left edge */}
            <button
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open menu"
              className="-ml-2 rounded-md p-2 text-[#FAF8F3]/70 transition-colors duration-300 hover:bg-white/10 hover:text-[#FAF8F3] active:scale-95"
            >
              <Menu size={20} strokeWidth={1.6} />
            </button>

            {/* Wordmark */}
            <Link
              to="/"
              aria-label="Attire Lounge Official, home"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-2"
            >
              <span className="whitespace-nowrap font-serif text-[13px] uppercase tracking-[0.26em] text-[#FAF8F3] transition-colors duration-300 hover:text-[#f5a81c] sm:text-[15px] sm:tracking-[0.3em] md:text-[17px]">
                Attire Lounge
              </span>
            </Link>

            {/* Actions */}
            <div className="flex items-center gap-1 md:gap-2">
              <Link
                to="/favorites"
                aria-label={favorites.length > 0 ? `Favorites, ${favorites.length} saved` : 'Favorites'}
                className="group flex items-center gap-2 p-2 text-[#FAF8F3]/70 transition-colors duration-300 hover:text-[#FAF8F3]"
              >
                <Heart size={17} strokeWidth={1.6} className="transition-transform duration-300 group-hover:scale-110" />
                {favorites.length > 0 && (
                  <span className="min-w-[18px] rounded-full border border-white/25 px-1.5 text-center text-[9.5px] tabular-nums leading-[16px] text-[#FAF8F3]">
                    {favorites.length}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>
      </motion.nav>

      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="fixed inset-0 z-40 bg-black/70"
              onClick={() => setIsMenuOpen(false)}
            />
            <motion.div
              variants={sidebarVariants}
              initial="closed"
              animate="open"
              exit="closed"
              className="fixed bottom-0 left-0 top-0 z-50 flex w-full max-w-[420px] flex-col bg-[#121110] shadow-2xl"
            >
              <div className="flex h-16 flex-shrink-0 items-center justify-between border-b border-white/10 px-6 md:h-[78px] md:px-8">
                <span className="text-[10px] uppercase tracking-[0.3em] text-white/45">Menu</span>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  aria-label="Close menu"
                  className="-mr-2 rounded-md p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
                >
                  <X size={18} />
                </button>
              </div>

              <nav aria-label="Full menu" className="flex-1 overflow-y-auto px-6 md:px-8">
                <motion.ul variants={listVariants}>
                  {MENU_ITEMS.map((item) => (
                    <motion.li key={item.path} variants={itemVariants} className="border-b border-white/[0.07]">
                      <Link
                        to={item.path}
                        onClick={() => setIsMenuOpen(false)}
                        className="group flex items-center justify-between py-3.5"
                      >
                        <span className="font-serif text-[21px] leading-none text-[#FAF8F3]/85 transition-colors duration-300 group-hover:text-[#f5a81c]">
                          {item.name}
                        </span>
                        <ArrowRight
                          size={14}
                          className="text-white/15 transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#f5a81c]"
                        />
                      </Link>
                    </motion.li>
                  ))}
                </motion.ul>
              </nav>

              <div className="flex-shrink-0 border-t border-white/10 px-6 py-6 md:px-8">
                <Link
                  to="/contact"
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center gap-2 border-b border-white/25 pb-1 text-[10.5px] uppercase tracking-[0.18em] text-[#FAF8F3]/80 transition-colors hover:border-[#f5a81c] hover:text-[#f5a81c]"
                >
                  Book an appointment
                  <ArrowRight size={12} />
                </Link>
                <p className="mt-6 text-[10px] uppercase tracking-[0.22em] text-white/30">
                  Phnom Penh
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );

  // The page-transition wrapper animates `filter`, which makes it the containing
  // block for fixed children. Left in place the bar would be pinned to that
  // wrapper and scroll away with the page. A portal keeps it on the viewport.
  return typeof document === 'undefined' ? navContent : createPortal(navContent, document.body);
};

export default Navigation;