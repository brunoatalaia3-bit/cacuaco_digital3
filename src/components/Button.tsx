import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  variant = 'primary', 
  size = 'md', 
  children, 
  className = '', 
  ...props 
}) => {
  const baseStyle = "inline-flex items-center justify-center font-semibold rounded-md transition-all duration-150 select-none cursor-pointer focus:outline-none";
  
  const variants = {
    primary: "bg-[#1054A3] hover:bg-[#072144] text-white border border-[#1054A3]",
    secondary: "bg-amber-500 hover:bg-amber-600 text-white border border-amber-500",
    outline: "bg-transparent hover:bg-slate-50 text-[#1054A3] border border-[#1054A3]",
    danger: "bg-red-600 hover:bg-red-700 text-white border border-red-600"
  };

  const sizes = {
    sm: "px-3.5 py-1.5 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-base"
  };

  return (
    <button
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
