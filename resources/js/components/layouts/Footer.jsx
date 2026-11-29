import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin, Phone, Mail,
  Instagram, Facebook, Send,
  ArrowRight, Check, AlertTriangle
} from 'lucide-react';
import api from '../../api';
import { isSafari } from '../../helpers/browserUtils.js';

const COLLECTIONS = [
  { name: 'Havana', path: '/products?collection=havana-collection' },
  { name: 'Mocha Mousse', path: '/products?collection=mocha-mousse-25' },
  { name: 'Groom', path: '/products?collection=groom-collection' },
  { name: 'Office', path: '/products?collection=office-collection' },
  { name: 'Accessories', path: '/products?collection=accessories' },
];

const DISCOVER = [
  { name: 'Attire Club', path: '/#membership' },
  { name: 'Lookbook', path: '/lookbook' },
  { name: 'Tips & Tricks', path: '/#tips-tricks' },
  { name: 'Contact Us', path: '/contact' },
  { name: 'Book Appointment', path: '/contact' },
];

const SOCIALS = [
  { name: 'Instagram', icon: Instagram, url: 'https://instagram.com/attireloungeofficial' },
  { name: 'Facebook', icon: Facebook, url: 'https://facebook.com/attireloungeofficial' },
  { name: 'Telegram', icon: Send, url: 'https://t.me/attireloungeofficial' },
];

const Footer = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [subscribeStatus, setSubscribeStatus] = useState('idle'); // idle, loading, success, error
  const [errorMessage, setErrorMessage] = useState('');
  const [adminClickCount, setAdminClickCount] = useState(0);
  const navigate = useNavigate();
  const [isSafariBrowser, setIsSafariBrowser] = useState(false);

  useEffect(() => {
      setIsSafariBrowser(isSafari());
  }, []);

  useEffect(() => {
    if (adminClickCount > 0) {
      const timer = setTimeout(() => setAdminClickCount(0), 1000); // Reset after 1 second
      return () => clearTimeout(timer);
    }
  }, [adminClickCount]);

  const handleAdminClick = () => {
    const newClickCount = adminClickCount + 1;
    setAdminClickCount(newClickCount);
    if (newClickCount >= 5) {
      navigate('/admin/login');
      setAdminClickCount(0);
    }
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!phoneNumber) return;

    setSubscribeStatus('loading');
    setErrorMessage('');

    try {
      await api.subscribeNewsletter({ phone_number: phoneNumber });
      setSubscribeStatus('success');
      setTimeout(() => {
        setSubscribeStatus('idle');
        setPhoneNumber('');
      }, 3000);
      } catch (error) {
      setSubscribeStatus('error');
      if (error.response && error.response.data && error.response.data.message) {
        setErrorMessage(error.response.data.message);
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.');
      }
      setTimeout(() => {
        setSubscribeStatus('idle');
        setErrorMessage('');
      }, 5000);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative bg-[#0c0c0d] font-light text-white/65">
      <div className="mx-auto max-w-[1400px] px-6 pb-8 pt-16 md:px-10 md:pt-24">
        <div className="grid gap-x-8 gap-y-12 lg:grid-cols-12">

          {/* Mark, tagline, contact, socials */}
          <div className="lg:col-span-4">
            <Link to="/" className="group inline-block">
              <span className="block font-serif text-[19px] uppercase tracking-[0.3em] [text-indent:0.3em] text-[#FAF8F3] transition-colors duration-300 group-hover:text-[#f5a81c]">
                Attire Lounge
              </span>
              <span className="mt-3 block h-px w-10 bg-[#f5a81c] transition-all duration-500 ease-out group-hover:w-24" />
            </Link>

            <p className="mt-6 max-w-[30ch] text-[13px] leading-[1.7] text-white/50">
              A styling house in Phnom Penh. Tailoring, shirting and outerwear for men who dress deliberately.
            </p>

            <div className="mt-8 space-y-3">
              <a
                href="https://maps.app.goo.gl/vZbPnCNMmmiKcR9g7"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 text-[13px] leading-[1.6] text-white/55 transition-colors hover:text-[#FAF8F3]"
              >
                <MapPin size={13} className="mt-1 shrink-0 text-[#f5a81c]/70" />
                <span>
                  10 E0, Street 03, Sangkat Chey Chumneah,<br />
                  Khan Daun Penh, Phnom Penh
                </span>
              </a>
              <a
                href="tel:+855****6369"
                className="flex items-center gap-3 text-[13px] text-white/55 transition-colors hover:text-[#FAF8F3]"
              >
                <Phone size={13} className="shrink-0 text-[#f5a81c]/70" />
                (+855) 69-25-63-69
              </a>
              <a
                href="mailto:attireloungekh@gmail.com"
                className="flex items-center gap-3 text-[13px] text-white/55 transition-colors hover:text-[#FAF8F3]"
              >
                <Mail size={13} className="shrink-0 text-[#f5a81c]/70" />
                attireloungekh@gmail.com
              </a>
            </div>

            <div className="mt-8 flex items-center gap-3">
              {SOCIALS.map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  className="flex h-9 w-9 items-center justify-center border border-white/12 text-white/55 transition-colors duration-300 hover:border-[#f5a81c] hover:text-[#f5a81c]"
                >
                  <social.icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2">
            <h3 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#FAF8F3]">
              Collections
            </h3>
            <ul className="mt-5 space-y-2.5">
              {COLLECTIONS.map((item) => (
                <li key={item.name}>
                  <Link
                    to={item.path}
                    className="text-[13.5px] text-white/60 transition-colors duration-200 hover:text-[#FAF8F3]"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Discover */}
          <div className="lg:col-span-2">
            <h3 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#FAF8F3]">
              Discover
            </h3>
            <ul className="mt-5 space-y-2.5">
              {DISCOVER.map((item) => (
                <li key={item.name}>
                  <Link
                    to={item.path}
                    className="text-[13.5px] text-white/60 transition-colors duration-200 hover:text-[#FAF8F3]"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4">
            <h3 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#FAF8F3]">
              The Gentleman's Digest
            </h3>
            <p className="mt-5 max-w-[34ch] text-[12.5px] leading-[1.7] text-white/50">
              Join our Telegram VIP group for early access to new drops, styling guides and member&#8209;only privileges.
            </p>

            <form onSubmit={handleSubscribe} className="mt-6">
              <div className="relative">
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Telegram phone number"
                  aria-label="Telegram phone number"
                  className="w-full border-b border-white/15 bg-transparent pb-3 pr-10 text-[13px] text-[#FAF8F3] transition-colors placeholder:text-white/30 focus:border-[#f5a81c] focus:outline-none"
                  required
                  disabled={subscribeStatus === 'loading'}
                />
                <button
                  type="submit"
                  aria-label="Subscribe to the digest"
                  disabled={subscribeStatus === 'loading' || subscribeStatus === 'success'}
                  className="absolute bottom-2 right-0 text-white/55 transition-colors hover:text-[#f5a81c] disabled:opacity-40"
                >
                  <ArrowRight size={15} />
                </button>
              </div>

              <div className="mt-3 min-h-[16px] text-[11.5px]">
                {subscribeStatus === 'loading' && <span className="text-white/45">Sending…</span>}
                {subscribeStatus === 'success' && (
                  <span className="inline-flex items-center gap-1.5 text-[#f5a81c]">
                    <Check size={12} /> Joined the digest
                  </span>
                )}
                {subscribeStatus === 'error' && (
                  <span className="inline-flex items-center gap-1.5 text-red-300/80">
                    <AlertTriangle size={12} /> {errorMessage}
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Legal */}
        <div className="mt-[clamp(48px,6vw,72px)] flex flex-wrap items-center justify-between gap-5 border-t border-white/10 py-6 text-[11.5px] text-white/58">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <button
              type="button"
              onClick={handleAdminClick}
              className="text-left transition-colors hover:text-white/85"
            >
              © {currentYear} Attire Lounge Official
            </button>
            <span>First gentlemen's styling house in Cambodia</span>
          </div>

          <div className="flex items-center gap-6">
            <Link to="/privacy" className="transition-colors hover:text-[#FAF8F3]">Privacy</Link>
            <Link to="/terms" className="transition-colors hover:text-[#FAF8F3]">Terms</Link>
            <Link to="/returns" className="transition-colors hover:text-[#FAF8F3]">Returns</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;