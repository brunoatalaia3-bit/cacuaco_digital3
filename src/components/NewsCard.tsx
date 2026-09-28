import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, ArrowRight } from 'lucide-react';
import { NewsItem } from '../types';

interface NewsCardProps {
  item: NewsItem;
}

export const NewsCard: React.FC<NewsCardProps> = ({ item }) => {
  const [_, setSearchParams] = useSearchParams();

  return (
    <div 
      id={`news-card-${item.id}`}
      className="bg-white rounded-lg border border-[#DEE2E6] overflow-hidden hover:shadow-md hover:border-[#1054A3]/30 transition-all duration-200 flex flex-col h-full group"
    >
      {/* News Banner */}
      <div className="relative h-44 w-full bg-slate-100 border-b border-slate-100 overflow-hidden shrink-0">
        {item.image ? (
          <img 
            src={item.image} 
            alt={item.title} 
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/IMG-20260703-WA0032.webp';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-50 text-[#1054A3] opacity-35">
            <Calendar className="w-8 h-8" />
          </div>
        )}
        <span className="absolute top-3 left-3 bg-[#1054A3] text-white text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wide shadow-xs backdrop-blur-xs">
          {item.category}
        </span>
      </div>

      {/* Content Box */}
      <div className="p-4 flex flex-col flex-grow justify-between space-y-3">
        <div className="space-y-2">
          {/* Date metadata */}
          <div className="flex items-center gap-1.5 text-[10px] text-[#5C677D] font-semibold">
            <Calendar className="w-3 h-3 text-[#1054A3]" />
            <span>{item.date}</span>
          </div>

          <h3 className="font-sans font-bold text-sm text-[#212529] group-hover:text-[#1054A3] transition-colors leading-snug line-clamp-2">
            {item.title}
          </h3>
          
          <p className="text-xs text-[#5C677D] leading-relaxed line-clamp-3">
            {item.summary}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 shrink-0">
          <button
            id={`read-news-btn-${item.id}`}
            onClick={() => setSearchParams({ newsId: item.id })}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1054A3] hover:text-[#072144] transition-colors cursor-pointer bg-transparent border-none outline-none"
          >
            <span>Ler Comunicado</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </div>
  );
};
