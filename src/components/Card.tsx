import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { LucideIcon } from './LucideIcon';

interface CardProps {
  id: string;
  title: string;
  description: string;
  iconName: string;
  to: string;
}

export const Card: React.FC<CardProps> = ({ id, title, description, iconName, to }) => {
  return (
    <div 
      id={`service-card-${id}`}
      className="bg-white rounded-lg border border-[#DEE2E6] hover:border-[#1054A3] hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between group"
    >
      <div className="space-y-3">
        {/* Animated Icon Circle */}
        <div className="h-10 w-10 rounded-lg bg-[#1054A3]/5 text-[#1054A3] flex items-center justify-center group-hover:bg-[#1054A3] group-hover:text-white transition-all duration-300">
          <LucideIcon name={iconName} className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
        </div>

        <div className="space-y-1">
          <h3 className="font-sans font-bold text-base text-[#212529] group-hover:text-[#1054A3] transition-colors tracking-tight">
            {title}
          </h3>
          <p className="text-xs text-[#5C677D] leading-relaxed line-clamp-2">
            {description}
          </p>
        </div>
      </div>

      <div className="pt-4 mt-auto">
        <Link 
          id={`service-card-link-${id}`}
          to={to} 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1054A3] hover:text-[#072144] group-hover:underline transition-all"
        >
          <span>Saber Mais</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
};
