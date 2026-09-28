import React from 'react';
import { Phone, Mail, MapPin, ExternalLink } from 'lucide-react';

interface ContactCardProps {
  name: string;
  phone: string;
  email?: string;
  address?: string;
}

export const ContactCard: React.FC<ContactCardProps> = ({ name, phone, email, address }) => {
  return (
    <div className="bg-slate-50 border border-[#DEE2E6] rounded-lg p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <h4 className="font-sans font-bold text-sm text-[#212529] tracking-tight border-b border-slate-200 pb-2">
          {name}
        </h4>
        
        <ul className="space-y-2 text-xs text-[#5C677D] font-medium">
          <li className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#1054A3] shrink-0" />
            <a href={`tel:${phone.replace(/\s+/g, '')}`} className="hover:text-[#1054A3] hover:underline">
              {phone}
            </a>
          </li>
          {email && (
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#1054A3] shrink-0" />
              <a href={`mailto:${email}`} className="hover:text-[#1054A3] hover:underline break-all">
                {email}
              </a>
            </li>
          )}
          {address && (
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#1054A3] shrink-0 mt-0.5" />
              <span className="leading-snug">{address}</span>
            </li>
          )}
        </ul>
      </div>

      <div className="flex gap-2 pt-2 border-t border-slate-100">
        <a 
          href={`tel:${phone.replace(/\s+/g, '')}`} 
          className="flex-1 text-center py-2 bg-[#1054A3] hover:bg-[#072144] text-white rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
        >
          Telefonar
        </a>
        {email && (
          <a 
            href={`mailto:${email}`} 
            className="flex-1 text-center py-2 bg-white border border-[#DEE2E6] hover:bg-slate-100 text-[#5C677D] rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
          >
            Enviar Email
          </a>
        )}
      </div>
    </div>
  );
};
