import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbProps {
  items: {
    label: string;
    path?: string;
  }[];
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items }) => {
  return (
    <nav className="flex items-center gap-1.5 text-xs text-[#5C677D] py-3 px-4 bg-[#F8F9FA] rounded-md border border-[#DEE2E6] mb-6 overflow-x-auto select-none">
      <Link 
        id="breadcrumb-home-link"
        to="/" 
        className="flex items-center gap-1 hover:text-[#1054A3] font-medium transition-colors"
      >
        <Home className="w-3.5 h-3.5 text-[#1054A3]" />
        <span>Início</span>
      </Link>

      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <React.Fragment key={index}>
            <ChevronRight className="w-3.5 h-3.5 text-[#5C677D]/60 shrink-0" />
            {isLast || !item.path ? (
              <span className="font-semibold text-[#212529] truncate">{item.label}</span>
            ) : (
              <Link 
                id={`breadcrumb-item-link-${index}`}
                to={item.path} 
                className="hover:text-[#1054A3] hover:underline font-medium transition-colors truncate"
              >
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
