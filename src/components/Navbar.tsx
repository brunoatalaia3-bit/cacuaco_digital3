import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, Search, ArrowRight, User, Users, Landmark, Megaphone, FileText, GraduationCap, HeartPulse, Sparkles, Building2, HardHat, Droplet, Leaf, Store, Sprout, Compass, Music, Laptop, Flame, Shield, ShieldAlert, HelpCircle, MessageSquare, Award, HeartHandshake, Settings } from 'lucide-react';
import { CacuacoLogo } from './CacuacoLogo';

interface NavbarProps {
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const navigate = useNavigate();
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isInsideNav = navRef.current && navRef.current.contains(target);
      const isInsideMobileMenu = document.getElementById('mobile-menu-overlay')?.contains(target);
      const isMobileToggle = document.getElementById('mobile-menu-toggle-btn')?.contains(target);
      
      if (!isInsideNav && !isInsideMobileMenu && !isMobileToggle) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleDropdownToggle = (menuName: string) => {
    if (activeDropdown === menuName) {
      setActiveDropdown(null);
    } else {
      setActiveDropdown(menuName);
    }
  };

  const closeAllMenus = () => {
    setActiveDropdown(null);
    setMobileMenuOpen(false);
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    closeAllMenus();
  };

  // Nav menus structure
  const menus = [
    {
      name: "Administração Municipal",
      id: "administracao",
      items: [
        { label: "1. Órgãos de Direção", path: "/administracao?tab=direcao", icon: Award },
        { label: "2. Serviços de Apoio Técnico", path: "/administracao?tab=tecnico", icon: Settings },
        { label: "3. Serviços Executivos Desconcentrados", path: "/administracao?tab=desconcentrados", icon: Building2 }
      ]
    }
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-white border-b border-[#DEE2E6] shadow-xs">
        {/* Top bar: official identity */}
        <div className="bg-[#1054A3] text-white py-1.5 px-4 text-xs font-sans font-medium flex justify-between items-center">
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <img 
                src="/assets/aistudio/image_768eb6df.png" 
                alt="Insígnia da República de Angola" 
                className="w-4 h-4 object-contain brightness-110 drop-shadow-xs" 
              />
              <span className="opacity-95 font-semibold">Governo da República de Angola</span>
            </div>
            <span className="hidden sm:inline opacity-50">|</span>
            <span className="hidden sm:inline opacity-90">Província de Luanda</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-blue-200">Cacuaco - Município Real</span>
          </div>
        </div>

        {/* Main Navbar */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            {/* Mobile Toggle on the Left */}
            <button
              id="mobile-menu-toggle-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-[#212529] hover:bg-slate-100 active:bg-slate-200 rounded-xl transition-all focus:outline-none cursor-pointer shrink-0 -ml-1"
              aria-label="Abrir Menu de Navegação"
            >
              <Menu className="w-6 h-6 text-[#1054A3]" />
            </button>

            {/* Logo */}
            <Link to="/" onClick={closeAllMenus} className="flex items-center min-w-0">
              <CacuacoLogo />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav ref={navRef} className="hidden lg:flex items-center gap-1">
            <Link
              id="nav-home-btn"
              to="/"
              onClick={closeAllMenus}
              className="px-3 py-2 rounded-md text-sm font-semibold text-[#212529] hover:bg-slate-50 hover:text-[#1054A3] transition-all duration-150"
            >
              Início
            </Link>
            {menus.map((menu) => (
              <div 
                key={menu.id} 
                className="relative"
              >
                <button
                  id={`nav-menu-btn-${menu.id}`}
                  onClick={() => handleDropdownToggle(menu.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold transition-all duration-150 cursor-pointer ${
                    activeDropdown === menu.id ? 'bg-slate-100 text-[#1054A3]' : 'text-[#212529] hover:bg-slate-50 hover:text-[#1054A3]'
                  }`}
                >
                  {menu.name}
                  <ChevronDown className={`w-4 h-4 opacity-70 transition-transform duration-200 ${
                    activeDropdown === menu.id ? 'rotate-180' : ''
                  }`} />
                </button>

                {/* Dropdown Menu */}
                {activeDropdown === menu.id && (
                  <div 
                    id={`dropdown-${menu.id}`}
                    className="absolute left-0 mt-1.5 w-64 bg-white rounded-lg shadow-xl border border-[#DEE2E6] py-2 overflow-hidden animate-in fade-in slide-in-from-top-3 duration-150 z-50"
                  >
                    <div className="px-3 py-1.5 mb-1 text-[10px] font-bold text-[#5C677D] tracking-wider uppercase bg-slate-50 border-b border-slate-100">
                      {menu.name}
                    </div>
                    {menu.items.map((item, idx) => {
                      const IconComponent = item.icon;
                      return (
                        <button
                          id={`dropdown-item-${menu.id}-${idx}`}
                          key={item.label}
                          onClick={() => handleNavigate(item.path)}
                          className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#212529] hover:bg-[#1054A3]/5 hover:text-[#1054A3] transition-colors cursor-pointer"
                        >
                          <IconComponent className="w-4 h-4 text-[#5C677D]" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            <Link
              id="nav-sobre-btn"
              to="/sobre"
              onClick={closeAllMenus}
              className="px-3 py-2 rounded-md text-sm font-semibold text-[#212529] hover:bg-slate-50 hover:text-[#1054A3] transition-all duration-150"
            >
              Sobre o Município
            </Link>

          </nav>

          {/* Quick Action Icons on Right Side for Mobile Viewports */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <button
              onClick={onOpenSearch}
              className="p-2 text-slate-700 hover:text-[#1054A3] hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              title="Pesquisar no Portal"
              aria-label="Pesquisar"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Spacer to push content down below fixed navbar */}
      <div className="h-24"></div>

      {/* Mobile Drawer (Sidebar) */}
      {mobileMenuOpen && (
        <div id="mobile-menu-overlay" className="fixed inset-0 z-50 lg:hidden flex justify-start">
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/50 transition-opacity duration-200" onClick={() => setMobileMenuOpen(false)}></div>

          {/* Drawer Panel */}
          <div className="relative flex flex-col w-full max-w-xs bg-white h-full shadow-2xl z-50 animate-in slide-in-from-left duration-200 border-r border-[#DEE2E6]">
            {/* Top bar replica for pixel-perfect vertical alignment */}
            <div className="bg-[#1054A3] py-1.5 px-4 h-[28px] shrink-0 flex items-center gap-1.5 select-none">
              <img 
                src="/assets/aistudio/image_768eb6df.png" 
                alt="Insígnia da República de Angola" 
                className="w-3.5 h-3.5 object-contain" 
              />
              <span className="text-[10px] text-white/90 font-medium">Governo da República de Angola</span>
            </div>

            {/* Drawer Header */}
            <div className="flex items-center gap-2 px-4 h-18 border-b border-[#DEE2E6] bg-slate-50 shrink-0">
              <button 
                id="close-mobile-menu"
                onClick={() => setMobileMenuOpen(false)} 
                className="p-2.5 rounded-full text-[#212529] hover:bg-slate-200 transition-colors cursor-pointer -ml-2"
              >
                <Menu className="w-6 h-6" />
              </button>
              <CacuacoLogo />
            </div>

            {/* Scrollable menu content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Home button (Início) */}
              <Link
                id="mobile-nav-home-btn"
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-between py-2 text-sm font-bold text-[#1054A3] uppercase tracking-wider border-b border-slate-100 hover:text-[#1054A3]/80 transition-colors"
              >
                Início
              </Link>
              {/* Navigation Accordion Items */}
              <div className="space-y-3">
                {menus.map((menu) => (
                  <div key={menu.id} className="space-y-1">
                    <button
                      id={`mobile-accordion-${menu.id}`}
                      onClick={() => handleDropdownToggle(menu.id)}
                      className="w-full flex items-center justify-between py-2 text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b border-slate-100 hover:text-[#1054A3]/80 transition-colors cursor-pointer"
                    >
                      <span>{menu.name}</span>
                      <ChevronDown className={`w-4 h-4 text-[#5C677D] transition-transform duration-200 ${
                        activeDropdown === menu.id ? 'rotate-180 text-[#1054A3]' : ''
                      }`} />
                    </button>

                    {activeDropdown === menu.id && (
                      <div className="pl-1 pt-1.5 pb-2.5 space-y-1.5 bg-slate-50/50 rounded-xl border border-slate-100 mt-1">
                        {menu.items.map((item, idx) => {
                          const IconComponent = item.icon;
                          return (
                            <button
                              id={`mobile-item-${menu.id}-${idx}`}
                              key={item.label}
                              onClick={() => handleNavigate(item.path)}
                              className="w-full text-left flex items-center gap-3 py-2 px-3 text-sm text-[#212529] hover:text-[#1054A3] hover:bg-slate-100 rounded-lg transition-colors font-semibold cursor-pointer"
                            >
                              <IconComponent className="w-4 h-4 text-[#1054A3]" />
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Sobre button */}
              <Link
                id="mobile-nav-sobre-btn"
                to="/sobre"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-between py-2 text-sm font-bold text-[#1054A3] uppercase tracking-wider border-b border-slate-100 hover:text-[#1054A3]/80 transition-colors"
              >
                Sobre o Município
              </Link>
            </div>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-[#DEE2E6] bg-slate-50 text-center">
              <p className="text-[10px] font-bold text-[#5C677D] uppercase tracking-widest leading-none">
                Administração Municipal de Cacuaco
              </p>
              <p className="text-[8px] text-[#5C677D]/70 mt-1 uppercase tracking-wider">
                © 2026 Todos os direitos reservados
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
