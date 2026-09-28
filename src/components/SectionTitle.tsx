import React from 'react';

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  centered?: boolean;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({ title, subtitle, centered = false }) => {
  return (
    <div className={`mb-8 space-y-2 ${centered ? 'text-center' : ''}`}>
      <h2 className="text-xl md:text-2xl font-bold font-sans text-[#212529] tracking-tight leading-none">
        {title}
      </h2>
      <div className={`h-1 w-16 bg-[#F5A623] rounded-full ${centered ? 'mx-auto' : ''}`}></div>
      {subtitle && (
        <p className="text-xs text-[#5C677D] font-medium max-w-2xl">
          {subtitle}
        </p>
      )}
    </div>
  );
};
