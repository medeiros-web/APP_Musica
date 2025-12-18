import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  fullWidth?: boolean;
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "relative px-4 py-3.5 rounded-2xl font-bold transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:active:scale-100";
  
  const variants = {
    // Gradient Violet/Indigo with 3D border effect
    primary: "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200 hover:shadow-indigo-300 border-b-4 border-indigo-800 hover:-translate-y-0.5 active:border-b-0 active:translate-y-1",
    
    // Gradient Teal/Cyan
    secondary: "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-lg shadow-teal-200 hover:shadow-teal-300 border-b-4 border-teal-700 hover:-translate-y-0.5 active:border-b-0 active:translate-y-1",
    
    // Clean outline
    outline: "bg-white border-2 border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-indigo-600 active:bg-slate-50",
    
    // Soft red
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-100",
    
    // Ghost
    ghost: "bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`} 
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;