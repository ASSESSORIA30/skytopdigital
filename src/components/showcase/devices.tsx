import type { ReactNode } from 'react';

/**
 * Realistic device frames (pure CSS, no images): an aluminium laptop and a phone. The screens show
 * only real project media passed as children.
 */
export function LaptopFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative w-full ${className ?? ''}`}>
      <div className="relative rounded-[1.4rem] bg-linear-to-b from-[#f3f5f8] via-[#dfe4ea] to-[#c9d0d9] p-[1.3%] shadow-[0_50px_90px_-40px_rgb(0_40_100/0.45),0_0_0_1px_rgb(255_255_255/0.8)_inset]">
        <div className="relative overflow-hidden rounded-[0.9rem] bg-[#0b0f17] p-[0.6%]">
          <div className="absolute left-1/2 top-[0.8%] z-10 h-[1.4%] min-h-1.5 w-[1.4%] min-w-1.5 -translate-x-1/2 rounded-full bg-[#1d2430]" aria-hidden />
          <div className="relative aspect-[16/10] overflow-hidden rounded-[0.55rem] bg-white">{children}</div>
        </div>
      </div>
      <div aria-hidden className="relative mx-[-4%] h-[0.9rem] rounded-b-[1.2rem] bg-linear-to-b from-[#e8ecf1] to-[#aeb8c5] shadow-[0_24px_40px_-22px_rgb(0_40_100/0.55)] md:h-[1.1rem]">
        <div className="absolute left-1/2 top-0 h-[45%] w-[16%] -translate-x-1/2 rounded-b-lg bg-[#c4ccd6]" />
      </div>
    </div>
  );
}

/** `screen`: aspect ratio of the visible page (a recording's own ratio, so nothing is cropped). */
export function PhoneFrame({ children, className, screen = '9 / 19.5' }: { children: ReactNode; className?: string; screen?: string }) {
  return (
    <div className={`relative rounded-[2.6rem] bg-linear-to-b from-[#f4f6f9] to-[#cfd6df] p-[3.2%] shadow-[0_40px_70px_-30px_rgb(0_40_100/0.5),0_0_0_1px_rgb(255_255_255/0.9)_inset] ${className ?? ''}`}>
      <div className="relative overflow-hidden rounded-[2.2rem] bg-[#0b0f17] p-[2.5%]">
        <div aria-hidden className="absolute left-1/2 top-[2.2%] z-10 h-[3.2%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
        <div className="relative overflow-hidden rounded-[1.9rem] bg-white" style={{ aspectRatio: screen }}>{children}</div>
      </div>
    </div>
  );
}
