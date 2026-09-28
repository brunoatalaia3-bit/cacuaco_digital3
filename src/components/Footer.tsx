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
  Shield, 
  Edit3, 
  X, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  Sparkles,
  Settings
} from 'lucide-react';
import { CacuacoLogo } from './CacuacoLogo';
import { getContactosData, saveContactosData, ContactosData } from '../data/municipalStore';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const [contactos, setContactos] = useState<ContactosData>(getContactosData());
  
  // Modal de edição rápida para o Gestor de Conteúdo
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [formState, setFormState] = useState<ContactosData>(contactos);
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);

  // Verificação de sessão para garantir que APENAS o Gestor de Conteúdo pode editar o rodapé
  const [currentUserSession, setCurrentUserSession] = useState<any>(() => {
    try {
      const stored = localStorage.getItem('cacuaco_active_user_session');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleSessionChange = () => {
      try {
        const stored = localStorage.getItem('cacuaco_active_user_session');
        setCurrentUserSession(stored ? JSON.parse(stored) : null);
      } catch {
        setCurrentUserSession(null);
      }
    };

    window.addEventListener('cacuaco_session_changed', handleSessionChange);
    window.addEventListener('storage', handleSessionChange);
    return () => {
      window.removeEventListener('cacuaco_session_changed', handleSessionChange);
      window.removeEventListener('storage', handleSessionChange);
    };
  }, []);

  const canEditFooter = !!currentUserSession && (
    currentUserSession.nivel === 'gestor_conteudo' ||
    currentUserSession.role === 'gestor_conteudo' ||
    (currentUserSession.email && currentUserSession.email.toLowerCase().includes('conteudo'))
  );

  useEffect(() => {
    const handleDataChanged = () => {
      const updated = getContactosData();
      setContactos(updated);
      setFormState(updated);
    };

    window.addEventListener('municipal_data_changed', handleDataChanged);
    window.addEventListener('storage', handleDataChanged);
    return () => {
      window.removeEventListener('municipal_data_changed', handleDataChanged);
      window.removeEventListener('storage', handleDataChanged);
    };
  }, []);

  const handleOpenEdit = () => {
    if (!canEditFooter) return;
    setFormState(getContactosData());
    setIsEditModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    saveContactosData(formState);
    setContactos(formState);
    setIsEditModalOpen(false);
    setSaveSuccessToast(true);
    setTimeout(() => setSaveSuccessToast(false), 4000);
  };

  const handleResetToDefault = () => {
    const defaultData: Partial<ContactosData> = {
      telefone1: "+244 923 456 781 (Geral)",
      emailOficial: "contacto@administracaocacuaco.gov.ao",
      horario: "Segunda a Sexta: 08h00 às 15h00",
      horarioFimDeSemana: "Sábados e Domingos: Fechado",
      endereco: "Rua Direita de Cacuaco, Edifício Sede da Administração Municipal, Cacuaco, Luanda",
      tituloContactosOficiais: "Contactos Oficiais",
      tituloSedeAdministracao: "Sede da Administração",
      mapaLocalizacao: "Cacuaco Sede, Luanda",
      mapaGoogleUrl: "https://maps.google.com/?q=Administracao+Municipal+de+Cacuaco,+Luanda",
      sloganRodape: "Cacuaco - Município Real e Histórico"
    };
    setFormState(prev => ({ ...prev, ...defaultData }));
  };

  return (
    <>
      <footer className="bg-[#1054A3] text-white border-t-4 border-[#F5A623] pt-12 pb-6 relative">
        
        {/* Toast Notificação de Sucesso */}
        {saveSuccessToast && (
          <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-emerald-400 animate-in fade-in slide-in-from-bottom-3 text-xs font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
            <span>Informações do rodapé atualizadas com sucesso pelo Gestor de Conteúdo!</span>
          </div>
        )}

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

          {/* Col 3: Contacts (DINÂMICO E EDITÁVEL PELO GESTOR DE CONTEÚDO) */}
          <div className="relative group/contacts">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200 border-l-2 border-[#F5A623] pl-2">
                {contactos.tituloContactosOficiais || 'Contactos Oficiais'}
              </h3>
              
              {/* Botão de Edição Rápida EXCLUSIVO para o Gestor de Conteúdo */}
              {canEditFooter && (
                <button 
                  onClick={handleOpenEdit}
                  className="opacity-90 group-hover/contacts:opacity-100 transition-opacity flex items-center gap-1 text-[10px] bg-amber-400 text-slate-950 font-bold px-2 py-0.5 rounded shadow-sm hover:bg-amber-300 cursor-pointer"
                  title="Editar informações do rodapé (Exclusivo Gestor de Conteúdo)"
                >
                  <Edit3 className="w-3 h-3 text-slate-950" />
                  <span>Editar</span>
                </button>
              )}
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

          {/* Col 4: Location Map Placeholder (DINÂMICO E EDITÁVEL PELO GESTOR DE CONTEÚDO) */}
          <div className="relative group/map">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200 border-l-2 border-[#F5A623] pl-2">
                {contactos.tituloSedeAdministracao || 'Sede da Administração'}
              </h3>
              {canEditFooter && (
                <button 
                  onClick={handleOpenEdit}
                  className="opacity-0 group-hover/map:opacity-100 transition-opacity text-[10px] bg-white/10 hover:bg-white/20 text-white font-bold px-1.5 py-0.5 rounded cursor-pointer"
                  title="Editar mapa e sede (Exclusivo Gestor de Conteúdo)"
                >
                  <Edit3 className="w-2.5 h-2.5 inline mr-1" />
                  Ajustar
                </button>
              )}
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
                Ver no Mapa Google <ExternalLink className="w-2.5 h-2.5" />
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

      {/* ========================================================================= */}
      {/* MODAL DE EDIÇÃO DIRETA DO GESTOR DE CONTEÚDO */}
      {/* ========================================================================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#1054A3] to-[#0A3261] text-white p-4 sm:p-5 flex items-center justify-between border-b-2 border-amber-400">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-400 text-slate-950 rounded-xl font-bold">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm sm:text-base">
                      Editar Informações do Rodapé do Site
                    </h3>
                    <span className="bg-amber-400 text-slate-950 text-[9px] font-black uppercase px-1.5 py-0.5 rounded">
                      Gestor de Conteúdo
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-200">
                    Altere os contactos oficiais, horários, endereço da sede e localização exibidos no site.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-blue-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveModal} className="p-4 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              
              {/* BLOCO 1: CONTACTOS OFICIAIS */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-[11px] font-extrabold uppercase text-[#1054A3] flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    1. Contactos Oficiais
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">Visível na Coluna 3</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Título da Seção
                    </label>
                    <input 
                      type="text"
                      value={formState.tituloContactosOficiais || 'Contactos Oficiais'}
                      onChange={(e) => setFormState({ ...formState, tituloContactosOficiais: e.target.value })}
                      placeholder="Contactos Oficiais"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Telefone Principal (com indicação Geral)
                    </label>
                    <input 
                      type="text"
                      value={formState.telefone1}
                      onChange={(e) => setFormState({ ...formState, telefone1: e.target.value })}
                      placeholder="+244 923 456 781 (Geral)"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none font-semibold text-slate-900"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Email Geral Oficial
                  </label>
                  <input 
                    type="email"
                    value={formState.emailOficial}
                    onChange={(e) => setFormState({ ...formState, emailOficial: e.target.value })}
                    placeholder="contacto@administracaocacuaco.gov.ao"
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none font-semibold text-slate-900"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Horário Dias Úteis (Segunda a Sexta)
                    </label>
                    <input 
                      type="text"
                      value={formState.horario}
                      onChange={(e) => setFormState({ ...formState, horario: e.target.value })}
                      placeholder="Segunda a Sexta: 08h00 às 15h00"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Horário Fim de Semana (Sábados e Domingos)
                    </label>
                    <input 
                      type="text"
                      value={formState.horarioFimDeSemana || 'Sábados e Domingos: Fechado'}
                      onChange={(e) => setFormState({ ...formState, horarioFimDeSemana: e.target.value })}
                      placeholder="Sábados e Domingos: Fechado"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Morada / Endereço da Sede
                  </label>
                  <textarea 
                    rows={2}
                    value={formState.endereco}
                    onChange={(e) => setFormState({ ...formState, endereco: e.target.value })}
                    placeholder="Rua Direita de Cacuaco, Edifício Sede da Administração Municipal, Cacuaco, Luanda"
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none resize-none"
                    required
                  />
                </div>
              </div>

              {/* BLOCO 2: SEDE DA ADMINISTRAÇÃO E MAPA */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-[11px] font-extrabold uppercase text-[#1054A3] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    2. Sede da Administração & Mapa
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">Visível na Coluna 4</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Título da Seção de Sede
                    </label>
                    <input 
                      type="text"
                      value={formState.tituloSedeAdministracao || 'Sede da Administração'}
                      onChange={(e) => setFormState({ ...formState, tituloSedeAdministracao: e.target.value })}
                      placeholder="Sede da Administração"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Etiqueta no Mini-Mapa (Pin)
                    </label>
                    <input 
                      type="text"
                      value={formState.mapaLocalizacao || 'Cacuaco Sede, Luanda'}
                      onChange={(e) => setFormState({ ...formState, mapaLocalizacao: e.target.value })}
                      placeholder="Cacuaco Sede, Luanda"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Link de Destino no Google Maps
                  </label>
                  <input 
                    type="url"
                    value={formState.mapaGoogleUrl || 'https://maps.google.com/?q=Administracao+Municipal+de+Cacuaco,+Luanda'}
                    onChange={(e) => setFormState({ ...formState, mapaGoogleUrl: e.target.value })}
                    placeholder="https://maps.google.com/..."
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none text-blue-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Frase / Slogan de Rodapé
                  </label>
                  <input 
                    type="text"
                    value={formState.sloganRodape || 'Cacuaco - Município Real e Histórico'}
                    onChange={(e) => setFormState({ ...formState, sloganRodape: e.target.value })}
                    placeholder="Cacuaco - Município Real e Histórico"
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:outline-none italic"
                  />
                </div>
              </div>

              {/* Botões do Rodapé do Modal */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleResetToDefault}
                    className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restaurar Valores Padrão</span>
                  </button>
                  <Link
                    to="/admin"
                    onClick={() => setIsEditModalOpen(false)}
                    className="text-xs text-[#1054A3] hover:underline font-bold"
                  >
                    Painel Administrativo Completo →
                  </Link>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar Alterações</span>
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>
      )}
    </>
  );
};
