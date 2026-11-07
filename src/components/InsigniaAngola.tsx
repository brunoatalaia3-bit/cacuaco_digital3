import React from 'react';
import { INSIGNIA_ANGOLA_URL } from '../utils/insigniaAngola';

interface InsigniaProps {
  className?: string;
  alt?: string;
  title?: string;
}

export const InsigniaAngola: React.FC<InsigniaProps> = ({
  className = 'w-8 h-8 object-contain',
  alt = 'Insígnia Oficial da República de Angola',
  title = 'República de Angola'
}) => {
  return (
    <img
      src={INSIGNIA_ANGOLA_URL}
      alt={alt}
      title={title}
      className={`select-none shrink-0 ${className}`}
      loading="eager"
    />
  );
};

export default InsigniaAngola;
