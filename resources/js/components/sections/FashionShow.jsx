import React, { memo, forwardRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import OptimizedImage from '../common/OptimizedImage.jsx';

/* Runway / event band. Follows the storefront draft: one full-bleed photograph,
   caption below on the paper ground, hairline underneath. No pill button, no
   label pinned on the image, no decorative frame, no section numbering. */

const FashionShow = memo(forwardRef((props, ref) => {
  const reduce = useReducedMotion();

  return (
    <section ref={ref} className="bg-[#faf8f3]">
      <div className="relative h-[clamp(300px,44vw,560px)] w-full overflow-hidden bg-[#e7e2da]">
        <OptimizedImage
          src="https://images.prestigeonline.com/wp-content/uploads/sites/9/2026/02/02140813/Z629270-1353x900.jpg"
          alt="Attire Lounge showing the spring collection at Rosewood Phnom Penh"
          containerClassName="absolute inset-0 h-full w-full"
          className="h-full w-full object-cover"
          objectFit="cover"
          loading="lazy"
        />
      </div>

      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6 border-b border-[#0d3542]/12 py-10 md:flex-row md:items-end md:justify-between md:gap-12"
        >
          <div>
            <h2 className="max-w-[24ch] font-serif text-[clamp(26px,3.1vw,40px)] leading-[1.18] text-[#0d3542]">
              Our fashion show at <span className="text-[#c47f08]">Rosewood Phnom Penh</span>
            </h2>
            <p className="mt-3 max-w-[54ch] text-[15.5px] font-light leading-[1.7] text-[#35505a]/80">
              A season shown on the runway, with the atelier open backstage and the cloth that made it up close.
            </p>
          </div>

          <div className="flex items-center gap-6 md:flex-col md:items-end md:gap-3">
            <span className="whitespace-nowrap text-[10px] uppercase tracking-[0.2em] text-[#8b6b4d]">
              February 2025
            </span>
            <Link
              to="/fashion-show"
              className="group inline-flex items-center gap-2.5 whitespace-nowrap border-b border-[#0d3542]/15 pb-1 text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542]/80 transition-colors hover:border-[#8b6b4d] hover:text-[#8b6b4d]"
            >
              Read the event report
              <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}));

FashionShow.displayName = 'FashionShow';

export default FashionShow;
