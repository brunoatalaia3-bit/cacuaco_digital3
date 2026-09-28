import React from 'react';
import { LucideIcon } from './LucideIcon';

interface StatisticCardProps {
  count: string;
  label: string;
  iconName: string;
}

export const StatisticCard: React.FC<StatisticCardProps> = ({ count, label, iconName }) => {
  return (
    <div className="bg-white rounded-lg border border-[#DEE2E6] p-5 text-center flex flex-col items-center space-y-2.5 shadow-xs hover:border-[#1054A3]/20 transition-colors">
      <div className="h-10 w-10 rounded-full bg-[#1054A3]/5 text-[#1054A3] flex items-center justify-center">
        <LucideIcon name={iconName} className="w-5 h-5" />
      </div>
      <div className="space-y-0.5">
        <div className="text-2xl md:text-3xl font-extrabold text-[#1054A3] tracking-tight font-sans">
          {count}
        </div>
        <div className="text-[11px] font-bold text-[#5C677D] uppercase tracking-wide">
          {label}
        </div>
      </div>
    </div>
  );
};
