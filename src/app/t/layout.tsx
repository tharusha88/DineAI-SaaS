import React from 'react';

export default function GuestPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    /* Luxury Desktop Zen Presentation Wrapper */
    <div className="min-h-screen w-full bg-[#FAF8F5] relative flex items-center justify-center overflow-x-hidden md:py-10 md:px-4">
      
      {/* Zen Wallpapers/Calligraphy visible only on Desktop */}
      <div className="absolute inset-0 pointer-events-none hidden md:block select-none opacity-90">
        {/* Soft Zen Red Sun / Ambient Circular Accents */}
        <div className="absolute top-1/2 left-[12%] -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-primary/5 filter blur-3xl" />
        <div className="absolute top-1/2 left-[15%] -translate-y-1/2 w-72 h-72 rounded-full border border-primary/10 flex items-center justify-center">
          <div className="w-52 h-52 rounded-full bg-primary/10" />
        </div>
        
        {/* Ambient Accent circles on the right */}
        <div className="absolute top-[20%] right-[10%] w-64 h-64 rounded-full border border-primary/5 flex items-center justify-center opacity-60">
          <div className="w-44 h-44 rounded-full bg-primary/5 filter blur-xl" />
        </div>
      </div>
      
      {/* Mobile Phone Mockup Container */}
      <div className="w-full max-w-md min-h-screen md:min-h-[820px] md:max-h-[90vh] md:h-[820px] bg-background text-text md:border border-border-custom md:rounded-[40px] md:shadow-[0_25px_60px_rgba(0,0,0,0.12)] relative flex flex-col overflow-hidden">
        {/* Optional Notch for Phone Mockup */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-5 bg-black rounded-b-2xl z-50 hidden md:block" />
        
        <div className="flex-grow flex flex-col w-full h-full relative overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}
