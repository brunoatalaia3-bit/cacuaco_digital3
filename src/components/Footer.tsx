import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Mail, 
  Phone, 
  Clock, 
  MapPin, 
  Facebook, 
  Instagram, 
  Youtube, 
  ExternalLink, 
  Shield 
} from 'lucide-react';
import { CacuacoLogo } from './CacuacoLogo';
import { getContactosData, ContactosData } from '../data/municipalStore';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const [contactos, setContactos] = useState<ContactosData>(getContactosData());

  useEffect(() => {
    const handleDataChanged = () => {
      const updated = getContactosData();
      setContactos(updated);
    };

    window.addEventListener('municipal_data_changed', handleDataChanged);
    window.addEventListener('storage', handleDataChanged);
    return () => {
      window.removeEventListener('municipal_data_changed', handleDataChanged);
      window.removeEventListener('storage', handleDataChanged);
    };
  }, []);

  return (
    <footer className="bg-[#1054A3] text-white border-t-4 border-[#F5A623] pt-12 pb-6 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        
        {/* Col 1: Logo & Mission */}
        <div className="space-y-4">
          <CacuacoLogo showText={true} light={true} />
          <p className="text-xs text-blue-200/80 leading-relaxed max-w-sm">
            O portal oficial que aproxima os cidadãos dos serviços da Administração Municipal de Cacuaco. Informação transparente, rápida e ao serviço de todos.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <a href={contactos.facebookUrl || "https://facebook.com/administracaocacuaco"} target="_blank" rel="noopener noreferrer" className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors text-white" aria-label="Facebook">
              <Facebook className="w-4 h-4" />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors text-white" aria-label="Instagram">
              <Instagram className="w-4 h-4" />
            </a>
            <a href={contactos.youtubeUrl || "https://youtube.com/@cacuaco_tv"} target="_blank" rel="noopener noreferrer" className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors text-white" aria-label="YouTube">
              <Youtube className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Col 2: Quick Links */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200 mb-4 border-l-2 border-[#F5A623] pl-2">Links Rápidos</h3>
          <ul className="space-y-2 text-xs text-blue-100/90 font-medium">
            <li>
              <Link to="/" className="hover:text-white hover:underline flex items-center gap-1">Página Inicial</Link>
            </li>
            <li>
              <Link to="/sobre" className="hover:text-white hover:underline flex items-center gap-1">Sobre o Município</Link>
            </li>
            <li>
              <Link to="/administracao?tab=direcao" className="hover:text-white hover:underline flex items-center gap-1">Órgãos de Direção</Link>
            </li>
            <li>
              <Link to="/administracao?tab=desconcentrados" className="hover:text-white hover:underline flex items-center gap-1">Direções Municipais</Link>
            </li>
            <li>
              <Link to="/contactos" className="hover:text-white hover:underline flex items-center gap-1">Contactos & Atendimento</Link>
            </li>
            <li>
              <Link to="/contactos?tab=cmpc" className="hover:text-[#F5A623] hover:underline flex items-center gap-1 text-[#F5A623] font-bold">CMPC - Proteção Civil</Link>
            </li>
          </ul>
        </div>

        {/* Col 3: Contacts */}
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200 border-l-2 border-[#F5A623] pl-2">
              {contactos.tituloContactosOficiais || 'Contactos Oficiais'}
            </h3>
          </div>

          <ul className="space-y-3 text-xs text-blue-100/90 font-medium">
            <li className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
              <span>{contactos.telefone1 || '+244 923 456 781 (Geral)'}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
              <span className="break-all">{contactos.emailOficial || 'contacto@administracaocacuaco.gov.ao'}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
              <div>
                <p>{contactos.horario || 'Segunda a Sexta: 08h00 às 15h00'}</p>
                <p className="text-[10px] text-blue-200/65">{contactos.horarioFimDeSemana || 'Sábados e Domingos: Fechado'}</p>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
              <span>{contactos.endereco || 'Rua Direita de Cacuaco, Edifício Sede da Administração Municipal, Cacuaco, Luanda'}</span>
            </li>
          </ul>
        </div>

        {/* Col 4: Location Map Placeholder */}
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200 border-l-2 border-[#F5A623] pl-2">
              {contactos.tituloSedeAdministracao || 'Sede da Administração'}
            </h3>
          </div>

          <div className="relative h-28 w-full bg-[#0A3261] rounded-md overflow-hidden border border-white/10 flex flex-col justify-between p-3">
            {/* Visual Abstract Map Layout using styled DIVs */}
            <div className="absolute inset-0 opacity-20 pointer-events-none">
              <div className="absolute top-1/4 left-0 right-0 h-1 bg-white"></div>
              <div className="absolute top-2/3 left-0 right-0 h-1.5 bg-white"></div>
              <div className="absolute top-0 bottom-0 left-1/3 w-1 bg-white"></div>
              <div className="absolute top-0 bottom-0 left-2/3 w-1 bg-white"></div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-white"></div>
            </div>
            
            <div className="z-10 flex items-center gap-1.5 bg-[#1054A3]/90 self-start px-2 py-1 rounded text-[10px] font-bold border border-white/5">
              <MapPin className="w-3 h-3 text-[#F5A623]" />
              <span>{contactos.mapaLocalizacao || 'Cacuaco Sede, Luanda'}</span>
            </div>

            <a 
              href={contactos.mapaGoogleUrl || 'https://maps.google.com/?q=Administracao+Municipal+de+Cacuaco,+Luanda'} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="z-10 text-[10px] text-white hover:text-[#F5A623] font-bold flex items-center gap-1 justify-center py-1 bg-white/5 hover:bg-white/15 rounded border border-white/10 transition-all text-center"
            >
              <span>Ver no Mapa Google</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
          <p className="text-[10px] text-blue-200/60 mt-2 italic text-right">
            {contactos.sloganRodape || 'Cacuaco - Município Real e Histórico'}
          </p>
        </div>

      </div>

      {/* Underbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-white/10 text-center flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] text-blue-200/70">
        <div>
          © {currentYear} Administração Municipal de Cacuaco. Todos os direitos reservados.
        </div>
        <div className="flex items-center gap-4 font-medium">
          <Link 
            to="/contactos?tab=cmpc" 
            className="hover:text-white hover:underline flex items-center gap-1.5 text-[10px] uppercase bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 transition-colors" 
            title="CMPC – Comissão Municipal de Proteção Civil"
          >
            <Shield className="w-3.5 h-3.5 text-red-400" /> CMPC – PROTEÇÃO CIVIL
          </Link>
          <span className="opacity-40">|</span>
          <Link 
            to="/admin" 
            className="hover:text-white opacity-60 hover:opacity-100 transition-opacity text-[11px] flex items-center gap-1" 
            title="Acesso Reservado ao Painel Administrativo"
          >
            Área Reservada
          </Link>
        </div>
      </div>
    </footer>
  );
};
