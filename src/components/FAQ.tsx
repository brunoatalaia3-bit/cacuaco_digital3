import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { FAQItem } from '../types';

interface FAQProps {
  items: FAQItem[];
}

export const FAQ: React.FC<FAQProps> = ({ items }) => {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggleFAQ = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  if (!items || items.length === 0) return null;

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openId === item.id;
        return (
          <div 
            id={`faq-item-container-${idx}`}
            key={item.id} 
            className="border border-[#DEE2E6] rounded-lg bg-white overflow-hidden transition-all duration-200"
          >
            <button
              id={`faq-question-btn-${idx}`}
              onClick={() => toggleFAQ(item.id)}
              className="w-full flex items-start gap-3 justify-between p-4 text-left font-semibold text-sm text-[#212529] hover:bg-slate-50 transition-colors"
            >
              <div className="flex gap-2.5 items-start">
                <HelpCircle className="w-4 h-4 text-[#1054A3] shrink-0 mt-0.5" />
                <span>{item.question}</span>
              </div>
              <ChevronDown className={`w-4.5 h-4.5 text-[#5C677D] transition-transform duration-200 shrink-0 ${
                isOpen ? 'rotate-180 text-[#1054A3]' : ''
              }`} />
            </button>

            {isOpen && (
              <div 
                id={`faq-answer-container-${idx}`}
                className="px-4 pb-4 pt-1 text-xs text-[#5C677D] leading-relaxed bg-slate-50 border-t border-slate-100 animate-in fade-in duration-150"
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
