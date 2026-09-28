import React from 'react';
import * as Icons from 'lucide-react';

interface IconProps {
  name: string;
  className?: string;
  size?: number;
}

export const LucideIcon: React.FC<IconProps> = ({ name, className = "w-5 h-5", size }) => {
  // Retrieve the icon component dynamically from lucide-react exports
  const IconComponent = (Icons as any)[name];

  if (!IconComponent) {
    // Fallback icon in case of any mismatched string
    return <Icons.HelpCircle className={className} size={size} />;
  }

  return <IconComponent className={className} size={size} />;
};
