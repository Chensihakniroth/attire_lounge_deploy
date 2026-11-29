import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

/* The draft's footer, followed literally: mark plus four link columns, then a
   hairline legal bar. Column widths, type scale and spacing are the draft's. */

const HOUSE = [
  { name: 'Our story', path: '/about' },
  { name: 'The atelier', path: '/about' },
  { name: 'Journal', path: '/journal' },
  { name: 'Careers', path: '/contact' },
];

const SHOP = [
  { name: 'Tailoring', path: '/collections' },
  { name: 'Shirting', path: '/collections' },
  { name: 'Outerwear', path: '/collections' },
  { name: 'Accessories', path: '/products?collection=accessories' },
];

const SERVICES = [
  { name: 'Styling', path: '/styling' },
  { name: 'Alterations', path: '/styling' },
  { name: 'Appointments', path: '/contact' },
  { name: 'Gift cards', path: '/customize-gift' },
];

const VISIT = [
  { name: '10 E0, Street 03, Phnom Penh', href: 'https://maps.app.goo.gl/vZbPnCNMmmiKcR9g7' },
  { name: 'WhatsApp', href: 'https://wa.me/85569256369' },
  { name: 'Email us', href: 'mailto:attireloungekh@gmail.com' },
  { name: 'Opening hours', path: '/contact' },
];

const linkClass = 'text-[13.5px] transition-colors duration-200 hover:text-white';

const FooterLinkList = ({ items }) => (
  <ul className="space-y-[10px]">
    {items.map((item) => (
      <li key={item.name}>
        {item.href ? (
          <a href={item.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {item.name}
          </a>
        ) : (
          <Link to={item.path} className={linkClass}>
            {item.name}
          </Link>
        )}
      </li>
    ))}
  </ul>
);

const Footer = () => {
  const [adminClickCount, setAdminClickCount] = useState(0);
  const navigate = useNavigate();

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

  const currentYear = new Date().getFullYear();
  const columnHeading = 'mb-[16px] text-[10.5px] font-medium uppercase tracking-[0.18em] text-white';

  return (
    <footer className="bg-[#0c0c0d] pt-[clamp(56px,7vw,88px)] font-light text-white/[.66]">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <div className="grid grid-cols-1 gap-x-[32px] gap-y-[40px] min-[561px]:grid-cols-2 min-[901px]:grid-cols-[1.5fr_repeat(4,1fr)]">

          {/* Mark */}
          <div>
            <Link
              to="/"
              className="block font-serif text-[19px] uppercase tracking-[0.3em] [text-indent:0.3em] text-white"
            >
              Attire Lounge
            </Link>
            <p className="mt-[16px] max-w-[30ch] text-[13px] leading-[1.7] text-white/50">
              A styling house in Phnom Penh. Tailoring, shirting and outerwear for men who dress deliberately.
            </p>
          </div>

          <div>
            <h3 className={columnHeading}>The house</h3>
            <FooterLinkList items={HOUSE} />
          </div>

          <div>
            <h3 className={columnHeading}>Shop</h3>
            <FooterLinkList items={SHOP} />
          </div>

          <div>
            <h3 className={columnHeading}>Services</h3>
            <FooterLinkList items={SERVICES} />
          </div>

          <div>
            <h3 className={columnHeading}>Visit</h3>
            <FooterLinkList items={VISIT} />
          </div>
        </div>

        {/* Legal */}
        <div className="mt-[clamp(48px,6vw,72px)] flex flex-wrap justify-between gap-[20px] border-t border-white/10 pb-[30px] pt-[24px] text-[11.5px] text-white/[.58]">
          <span className="cursor-pointer" onClick={handleAdminClick}>
            Attire Lounge {currentYear}. All rights reserved.
          </span>

          <div className="flex flex-wrap gap-[22px]">
            <Link to="/privacy" className="transition-colors hover:text-white">Privacy</Link>
            <Link to="/terms" className="transition-colors hover:text-white">Terms</Link>
            <Link to="/returns" className="transition-colors hover:text-white">Returns</Link>
            <Link to="/returns" className="transition-colors hover:text-white">Shipping</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;