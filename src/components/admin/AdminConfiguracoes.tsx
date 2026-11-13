import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, Save, Globe, Phone, Mail, MapPin, Clock, Share2, 
  User, Plus, Trash2, Edit3, ShieldAlert, BookOpen, Building2, CheckCircle2, Image as ImageIcon,
  Eye, ExternalLink, Compass, Landmark, ShieldCheck, MessageSquare, AlertTriangle,
  Upload, Camera, BellRing, Sparkles, RefreshCw, AlertCircle, BarChart3, School, HeartPulse, Store,
  Smartphone, Sliders, Send, Shield, X
} from 'lucide-react';
import { 
  getAdministrationData, 
  saveAdministrationData, 
  getSobreData, 
  saveSobreData, 
  getContactosData,
  saveContactosData,
  getStoredAlerts,
  saveAlertsList,
  getDynamicStatistics,
  AdministrationData, 
  SobreData, 
  ContactosData, 
  GovMemberData, 
  DistritoData,
  ExtendedAlertItem,
  getEditorialSettings,
  saveEditorialSettings,
  EditorialSettings,
  getStoredContentSMS,
  sendContentApprovalSMS
} from '../../data/municipalStore';
import { uploadImagemOtimizada } from '../../utils/imageOptimizer';
import { ImageDropzoneUploader } from '../common/ImageDropzoneUploader';

interface AdminConfiguracoesProps {
  onShowFeedback: (msg: string) => void;
  initialSubTab?: 'geral' | 'direcao' | 'sobre' | 'urgencias' | 'estatisticas' | 'editorial';
  userRole?: string;
}

export const AdminConfiguracoes: React.FC<AdminConfiguracoesProps> = ({ 
  onShowFeedback, 
  initialSubTab,
  userRole 
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'geral' | 'direcao' | 'sobre' | 'urgencias' | 'estatisticas' | 'editorial'>(
    initialSubTab || (userRole === 'admin_plataforma' || userRole === 'gestor_conteudo' ? 'editorial' : 'geral')
  );

  const [editorialSettings, setEditorialSettings] = useState<EditorialSettings>(() => getEditorialSettings());
  const [newCategoriaInput, setNewCategoriaInput] = useState('');
  const [smsTestSuccess, setSmsTestSuccess] = useState(false);

  const handleSaveEditorialSettings = (e: React.FormEvent) => {
    e.preventDefault();
    saveEditorialSettings(editorialSettings);
    onShowFeedback('Configurações de Política Editorial e Alertas SMS guardadas com sucesso pelo Administrador da Plataforma Digital!');
  };

  const handleAddCategoria = () => {
    if (!newCategoriaInput.trim()) return;
    if (editorialSettings.categoriasAtivas.includes(newCategoriaInput.trim())) {
      alert('Esta categoria já existe na lista.');
      return;
    }
    const updated = {
      ...editorialSettings,
      categoriasAtivas: [...editorialSettings.categoriasAtivas, newCategoriaInput.trim()]
    };
    setEditorialSettings(updated);
    saveEditorialSettings(updated);
    setNewCategoriaInput('');
    onShowFeedback(`Categoria "${newCategoriaInput.trim()}" adicionada às pautas do Portal!`);
  };

  const handleRemoveCategoria = (cat: string) => {
    if (editorialSettings.categoriasAtivas.length <= 1) {
      alert('Deve manter pelo menos uma categoria ativa no portal.');
      return;
    }
    const updated = {
      ...editorialSettings,
      categoriasAtivas: editorialSettings.categoriasAtivas.filter(c => c !== cat)
    };
    setEditorialSettings(updated);
    saveEditorialSettings(updated);
    onShowFeedback(`Categoria "${cat}" removida.`);
  };

  const handleSendTestSms = () => {
    sendContentApprovalSMS({
      pautaId: 'test-sms-' + Date.now(),
      tipo: 'solicitacao',
      remetenteNome: 'Operador de Teste Municipal',
      remetenteCargo: 'Técnico de Redação',
      remetenteDirecao: 'Direção Municipal da Educação',
      remetenteTelefone: '+244 923 000 000',
      destinatario: 'Administrador da Plataforma Digital',
      tituloPauta: 'Teste de Linha SMS de Submissão',
      mensagemSms: `[SMS de Teste] O canal de notificações SMS para o Administrador da Plataforma Digital (${editorialSettings.telefoneSmsGestor}) está 100% ativo e operacional no Portal de Cacuaco.`,
      status: 'pendente'
    });
    setSmsTestSuccess(true);
    setTimeout(() => setSmsTestSuccess(false), 5000);
    onShowFeedback(`SMS de teste enviado com sucesso para ${editorialSettings.telefoneSmsGestor}! Verifique na Central de Notificações.`);
  };

  const [dynamicStats, setDynamicStats] = useState(() => getDynamicStatistics());

  const handleRefreshStats = () => {
    const updated = getDynamicStatistics();
    setDynamicStats(updated);
    window.dispatchEvent(new Event('municipal_statistics_changed'));
    onShowFeedback('Estatísticas municipais recalculadas e sincronizadas com sucesso em todo o portal!');
  };

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Image upload refs
  const principalFileInputRef = useRef<HTMLInputElement>(null);
  const adjuntoFileInputRef = useRef<HTMLInputElement>(null);

  // Upload otimizado de imagens com gravação imediata
  const handlePrincipalFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadImagemOtimizada(file, 'avatar', 500, 500);
      const updatedOrg: AdministrationData = {
        ...adminOrg,
        administradorPrincipal: {
          ...adminOrg.administradorPrincipal,
          photo: res.url
        }
      };
      setAdminOrg(updatedOrg);
      saveAdministrationData(updatedOrg);
      onShowFeedback(`Fotografia do Administrador atualizada e otimizada (${res.reducaoPercentual}% menor). Já visível no portal público!`);
    } catch (err) {
      console.error(err);
      onShowFeedback('Erro ao carregar a imagem. Tente novamente.');
    }
  };

  const handleAdjuntoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadImagemOtimizada(file, 'geral', 800, 1000);
      setAdjuntoPhoto(res.url);
      onShowFeedback(`Fotografia do Administrador Adjunto otimizada em WebP (${res.reducaoPercentual}% menor).`);
    } catch (err) {
      console.error(err);
      onShowFeedback('Erro ao processar imagem.');
    }
  };

  // --- SUBTAB 1: GERAL & PORTAL & FALE CONNOSCO ---
  const [contactosState, setContactosState] = useState<ContactosData>(getContactosData());
  const [logoUrl, setLogoUrl] = useState('/logo-cacuaco.png');
  const [faviconUrl, setFaviconUrl] = useState('/favicon.ico');
  const [heroImgUrl, setHeroImgUrl] = useState('/cacuaco_sede_banner_1790785538665.jpg');

  // --- SUBTAB 2: ÓRGÃO DE DIREÇÃO DA ADMINISTRAÇÃO ---
  const [adminOrg, setAdminOrg] = useState<AdministrationData>(getAdministrationData());
  const [novoEixoText, setNovoEixoText] = useState('');

  // Modal para Adicionar/Editar Adjunto
  const [showAdjuntoModal, setShowAdjuntoModal] = useState(false);
  const [editingAdjuntoId, setEditingAdjuntoId] = useState<string | null>(null);
  const [adjuntoName, setAdjuntoName] = useState('');
  const [adjuntoRole, setAdjuntoRole] = useState('');
  const [adjuntoBio, setAdjuntoBio] = useState('');
  const [adjuntoPhoto, setAdjuntoPhoto] = useState('');

  // --- SUBTAB 3: PÁGINA "SOBRE O MUNICÍPIO" ---
  const [sobreData, setSobreData] = useState<SobreData>(getSobreData());

  // Modal para Adicionar/Editar Distrito
  const [showDistritoModal, setShowDistritoModal] = useState(false);
  const [editingDistritoId, setEditingDistritoId] = useState<string | null>(null);
  const [distritoName, setDistritoName] = useState('');
  const [distritoDesc, setDistritoDesc] = useState('');
  const [distritoFeaturesText, setDistritoFeaturesText] = useState('');

  // --- SUBTAB 4: ALERTAS DE URGÊNCIA & FAIXA DA PÁGINA INICIAL ---
  const [alertsList, setAlertsList] = useState<ExtendedAlertItem[]>(() => getStoredAlerts(true));
  const [alertTitulo, setAlertTitulo] = useState('');
  const [alertMensagem, setAlertMensagem] = useState('');
  const [alertNivel, setAlertNivel] = useState<'urgente' | 'warning' | 'info'>('urgente');
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);

  useEffect(() => {
    setContactosState(getContactosData());
    setAdminOrg(getAdministrationData());
    setSobreData(getSobreData());
    setAlertsList(getStoredAlerts(true));
  }, []);

  // --- MÉTODOS DE AÇÃO ---
  const handleSaveGeral = (e: React.FormEvent) => {
    e.preventDefault();
    saveContactosData(contactosState);
    onShowFeedback('Contactos, telefones e dados do "Fale Connosco" guardados com sucesso! Visíveis no portal público.');
  };

  const handleSaveDirecao = (e: React.FormEvent) => {
    e.preventDefault();
    saveAdministrationData(adminOrg);
    onShowFeedback('Informações do Órgão de Direção atualizadas com sucesso! As alterações já estão visíveis no site público.');
  };

  const handleSaveSobre = (e: React.FormEvent) => {
    e.preventDefault();
    saveSobreData(sobreData);
    onShowFeedback('Conteúdo da página "Sobre o Município" atualizado com sucesso! As alterações já estão visíveis no site público.');
  };

  // Handlers para Eixos de Governação
  const handleAddEixo = () => {
    if (!novoEixoText.trim()) return;
    setAdminOrg(prev => ({
      ...prev,
      administradorPrincipal: {
        ...prev.administradorPrincipal,
        eixos: [...prev.administradorPrincipal.eixos, novoEixoText.trim()]
      }
    }));
    setNovoEixoText('');
  };

  const handleRemoveEixo = (idx: number) => {
    setAdminOrg(prev => ({
      ...prev,
      administradorPrincipal: {
        ...prev.administradorPrincipal,
        eixos: prev.administradorPrincipal.eixos.filter((_, i) => i !== idx)
      }
    }));
  };

  // Handlers para Adjuntos
  const handleOpenNewAdjunto = () => {
    setEditingAdjuntoId(null);
    setAdjuntoName('');
    setAdjuntoRole('Administrador Municipal-Adjunto');
    setAdjuntoBio('');
    setAdjuntoPhoto('/almeida_inacio.jpg');
    setShowAdjuntoModal(true);
  };

  const handleOpenEditAdjunto = (adj: GovMemberData) => {
    setEditingAdjuntoId(adj.id);
    setAdjuntoName(adj.name);
    setAdjuntoRole(adj.role);
    setAdjuntoBio(adj.bio);
    setAdjuntoPhoto(adj.photo);
    setShowAdjuntoModal(true);
  };

  const handleSaveAdjuntoModal = () => {
    if (!adjuntoName.trim()) {
      alert('Por favor informe o nome do responsável.');
      return;
    }

    let updatedOrg: AdministrationData;
    if (editingAdjuntoId) {
      updatedOrg = {
        ...adminOrg,
        adjuntos: adminOrg.adjuntos.map(a => a.id === editingAdjuntoId ? {
          id: editingAdjuntoId,
          name: adjuntoName.trim(),
          role: adjuntoRole.trim(),
          bio: adjuntoBio.trim(),
          photo: adjuntoPhoto || a.photo
        } : a)
      };
    } else {
      const newAdj: GovMemberData = {
        id: 'adj-' + Date.now(),
        name: adjuntoName.trim(),
        role: adjuntoRole.trim(),
        bio: adjuntoBio.trim(),
        photo: adjuntoPhoto || '/alcresia_cavala.jpg'
      };
      updatedOrg = {
        ...adminOrg,
        adjuntos: [...adminOrg.adjuntos, newAdj]
      };
    }

    setAdminOrg(updatedOrg);
    saveAdministrationData(updatedOrg);
    onShowFeedback('Fotografia e dados do Administrador Adjunto atualizados com sucesso no portal público!');
    setShowAdjuntoModal(false);
  };

  const handleDeleteAdjunto = (id: string) => {
    if (window.confirm('Tem a certeza que deseja remover este responsável do Órgão de Direção?')) {
      const updatedOrg: AdministrationData = {
        ...adminOrg,
        adjuntos: adminOrg.adjuntos.filter(a => a.id !== id)
      };
      setAdminOrg(updatedOrg);
      saveAdministrationData(updatedOrg);
      onShowFeedback('Responsável removido do Órgão de Direção.');
    }
  };

  // Handlers para Distritos no Sobre
  const handleOpenNewDistrito = () => {
    setEditingDistritoId(null);
    setDistritoName('');
    setDistritoDesc('');
    setDistritoFeaturesText('');
    setShowDistritoModal(true);
  };

  const handleOpenEditDistrito = (d: DistritoData) => {
    setEditingDistritoId(d.id);
    setDistritoName(d.name);
    setDistritoDesc(d.desc);
    setDistritoFeaturesText(d.features ? d.features.join(', ') : '');
    setShowDistritoModal(true);
  };

  const handleSaveDistritoModal = () => {
    if (!distritoName.trim()) {
      alert('Por favor informe o nome do distrito/comuna.');
      return;
    }

    const featArray = distritoFeaturesText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    if (editingDistritoId) {
      setSobreData(prev => ({
        ...prev,
        distritos: prev.distritos.map(d => d.id === editingDistritoId ? {
          id: editingDistritoId,
          name: distritoName,
          desc: distritoDesc,
          features: featArray
        } : d)
      }));
    } else {
      const newDist: DistritoData = {
        id: 'dist-' + Date.now(),
        name: distritoName,
        desc: distritoDesc,
        features: featArray
      };
      setSobreData(prev => ({
        ...prev,
        distritos: [...prev.distritos, newDist]
      }));
    }
    setShowDistritoModal(false);
  };

  const handleDeleteDistrito = (id: string) => {
    if (window.confirm('Tem a certeza que deseja remover este distrito/comuna da lista?')) {
      setSobreData(prev => ({
        ...prev,
        distritos: prev.distritos.filter(d => d.id !== id)
      }));
    }
  };

  // Handlers para Alertas e Urgências (Faixa da Página Inicial)
  const handleSaveAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitulo.trim() || !alertMensagem.trim()) {
      alert('Por favor preencha o título e a mensagem do aviso de urgência.');
      return;
    }

    const alertType: 'urgente' | 'warning' | 'info' = alertNivel;

    if (editingAlertId) {
      const updated: ExtendedAlertItem[] = alertsList.map(a => a.id === editingAlertId ? {
        ...a,
        title: alertTitulo,
        content: alertMensagem,
        type: alertType,
        status: 'Ativo' as const
      } : a);
      setAlertsList(updated);
      saveAlertsList(updated);
      onShowFeedback('Aviso de urgência atualizado com sucesso!');
    } else {
      const newAlert: ExtendedAlertItem = {
        id: 'alert-' + Date.now(),
        title: alertTitulo,
        content: alertMensagem,
        date: new Date().toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' }),
        type: alertType,
        status: 'Ativo'
      };
      const updated: ExtendedAlertItem[] = [newAlert, ...alertsList];
      setAlertsList(updated);
      saveAlertsList(updated);
      onShowFeedback('Novo aviso de urgência publicado na página inicial!');
    }

    setEditingAlertId(null);
    setAlertTitulo('');
    setAlertMensagem('');
    setAlertNivel('urgente');
  };

  const handleEditAlert = (a: ExtendedAlertItem) => {
    setEditingAlertId(a.id);
    setAlertTitulo(a.title || '');
    setAlertMensagem(a.content || (a as any).description || (a as any).message || '');
    setAlertNivel(a.type === 'urgente' ? 'urgente' : a.type === 'warning' ? 'warning' : 'info');
  };

  const handleToggleAlertStatus = (id: string) => {
    const updated: ExtendedAlertItem[] = alertsList.map(a => {
      if (a.id === id) {
        const newStatus: 'Ativo' | 'Expirado' = a.status === 'Ativo' ? 'Expirado' : 'Ativo';
        return { ...a, status: newStatus };
      }
      return a;
    });
    setAlertsList(updated);
    saveAlertsList(updated);
    onShowFeedback('Estado do aviso de urgência alterado.');
  };

  const handleDeleteAlert = (id: string) => {
    if (window.confirm('Tem a certeza que deseja eliminar este alerta de urgência?')) {
      const updated = alertsList.filter(a => a.id !== id);
      setAlertsList(updated);
      saveAlertsList(updated);
      onShowFeedback('Alerta de urgência removido.');
    }
  };

  const handleGlobalSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (activeSubTab === 'direcao') {
      saveAdministrationData(adminOrg);
      onShowFeedback('Informações do Órgão de Direção guardadas com sucesso!');
    } else if (activeSubTab === 'geral') {
      saveContactosData(contactosState);
      onShowFeedback('Contactos e dados institucionais guardados com sucesso!');
    } else if (activeSubTab === 'sobre') {
      saveSobreData(sobreData);
      onShowFeedback('Conteúdo da página "Sobre" guardado com sucesso!');
    } else if (activeSubTab === 'urgencias') {
      saveAlertsList(alertsList);
      onShowFeedback('Alertas guardados com sucesso!');
    } else if (activeSubTab === 'estatisticas') {
      handleRefreshStats();
      onShowFeedback('Dados estatísticos atualizados com sucesso!');
    } else if (activeSubTab === 'editorial') {
      saveEditorialSettings(editorialSettings);
      onShowFeedback('Política editorial guardada com sucesso!');
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      
      {/* Header com Título, Botão Guardar e Abas de Navegação */}
      <div className="bg-white p-4 sm:p-5 border border-slate-200 rounded-xl shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
            Gestão de Conteúdos & Institucional
          </h3>
          <button
            type="button"
            onClick={handleGlobalSave}
            className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Guardar</span>
          </button>
        </div>

        {/* Abas Padronizadas: Neutras, tom plano (bg-slate-100), destaque ativo escuro */}
        <div className="flex flex-wrap gap-1.5 sm:gap-2 border-t border-slate-100 pt-3">
          {[
            { id: 'direcao', label: 'Órgão de Direção' },
            { id: 'geral', label: 'Contactos' },
            { id: 'sobre', label: 'Sobre' },
            { id: 'urgencias', label: 'Alertas' },
            { id: 'estatisticas', label: 'Dados' },
            { id: 'editorial', label: 'Política Editorial' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeSubTab === tab.id
                  ? 'bg-slate-900 text-white shadow-xs font-semibold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: IDENTIDADE E CONTACTOS GERAIS DO PORTAL (FALE CONNOSCO) */}
      {/* ========================================================================= */}
      {activeSubTab === 'geral' && (
        <form onSubmit={handleSaveGeral} className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* LEFT COLUMN: EDIT FORM */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* SEÇÃO 1: DADOS INSTITUCIONAIS */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <h4 className="text-xs font-extrabold uppercase text-[#1054A3] border-b border-slate-100 pb-2 flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  <span>Identidade Institucional & Logótipo</span>
                </h4>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Nome do Portal / Administração</label>
                    <input 
                      type="text" 
                      value={contactosState.nomePortal}
                      onChange={(e) => setContactosState({...contactosState, nomePortal: e.target.value})}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Caminho do Logótipo (.PNG)</label>
                      <input 
                        type="text" 
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Hero Banner URL</label>
                      <input 
                        type="text" 
                        value={heroImgUrl}
                        onChange={(e) => setHeroImgUrl(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SEÇÃO 2: TELEFONES E CONTACTOS DA SECRETARIA GERAL E FALE CONNOSCO */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <h4 className="text-xs font-extrabold uppercase text-[#1054A3] border-b border-slate-100 pb-2 flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  <span>Telefones Directos & Contactos de Emergência</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Telefone 1 (Secretaria Geral)</label>
                    <input 
                      type="text" 
                      value={contactosState.telefone1}
                      onChange={(e) => setContactosState({...contactosState, telefone1: e.target.value})}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Telefone 2 (Atendimento / Apoio)</label>
                    <input 
                      type="text" 
                      value={contactosState.telefone2}
                      onChange={(e) => setContactosState({...contactosState, telefone2: e.target.value})}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-red-600 uppercase mb-1">Telefone de Urgências / Proteção Civil / Bombeiros (24h)</label>
                  <input 
                    type="text" 
                    value={contactosState.telefoneUrgencias}
                    onChange={(e) => setContactosState({...contactosState, telefoneUrgencias: e.target.value})}
                    className="w-full text-xs p-2.5 bg-red-50 border border-red-200 rounded-lg focus:bg-white focus:border-red-600 focus:outline-none font-bold text-red-700"
                  />
                </div>
              </div>

              {/* SEÇÃO 3: CORREIO ELECTRÓNICO */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <h4 className="text-xs font-extrabold uppercase text-[#1054A3] border-b border-slate-100 pb-2 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>Endereços de Correio Electrónico</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Email Oficial Institucional</label>
                    <input 
                      type="email" 
                      value={contactosState.emailOficial}
                      onChange={(e) => setContactosState({...contactosState, emailOficial: e.target.value})}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Email Balcão / Atendimento</label>
                    <input 
                      type="email" 
                      value={contactosState.emailAtendimento}
                      onChange={(e) => setContactosState({...contactosState, emailAtendimento: e.target.value})}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Email para Denúncias e Reclamações</label>
                  <input 
                    type="email" 
                    value={contactosState.emailDenuncias}
                    onChange={(e) => setContactosState({...contactosState, emailDenuncias: e.target.value})}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium text-blue-900"
                  />
                </div>
              </div>

              {/* SEÇÃO 4: ENDEREÇO E HORÁRIOS */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <h4 className="text-xs font-extrabold uppercase text-[#1054A3] border-b border-slate-100 pb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>Sede Administrativa & Horários</span>
                </h4>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Endereço da Sede Administrativa (Exibido no Rodapé e Contactos)</label>
                  <textarea 
                    rows={2}
                    value={contactosState.endereco}
                    onChange={(e) => setContactosState({...contactosState, endereco: e.target.value})}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Horário de Atendimento Normal (Segunda a Sexta)</label>
                    <input 
                      type="text" 
                      value={contactosState.horario}
                      onChange={(e) => setContactosState({...contactosState, horario: e.target.value})}
                      placeholder="Segunda a Sexta: 08h00 às 15h00"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Horário Fins de Semana / Feriados</label>
                    <input 
                      type="text" 
                      value={contactosState.horarioFimDeSemana || 'Sábados e Domingos: Fechado'}
                      onChange={(e) => setContactosState({...contactosState, horarioFimDeSemana: e.target.value})}
                      placeholder="Sábados e Domingos: Fechado"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Horário de Urgências / Piquete (24h)</label>
                  <input 
                    type="text" 
                    value={contactosState.horarioUrgencias}
                    onChange={(e) => setContactosState({...contactosState, horarioUrgencias: e.target.value})}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                  />
                </div>
              </div>

              {/* SEÇÃO 5: ELEMENTOS DO RODAPÉ (SEDE & LOCALIZAÇÃO GOOGLE MAPS) */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <h4 className="text-xs font-extrabold uppercase text-[#1054A3] border-b border-slate-100 pb-2 flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-amber-500" />
                  <span>Rodapé do Site: Mini-Mapa da Sede & Slogan</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Título da Coluna de Contactos</label>
                    <input 
                      type="text" 
                      value={contactosState.tituloContactosOficiais || 'Contactos Oficiais'}
                      onChange={(e) => setContactosState({...contactosState, tituloContactosOficiais: e.target.value})}
                      placeholder="Contactos Oficiais"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Título da Coluna da Sede</label>
                    <input 
                      type="text" 
                      value={contactosState.tituloSedeAdministracao || 'Sede da Administração'}
                      onChange={(e) => setContactosState({...contactosState, tituloSedeAdministracao: e.target.value})}
                      placeholder="Sede da Administração"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Etiqueta do Mini-Mapa (Pin da Sede)</label>
                    <input 
                      type="text" 
                      value={contactosState.mapaLocalizacao || 'Cacuaco Sede, Luanda'}
                      onChange={(e) => setContactosState({...contactosState, mapaLocalizacao: e.target.value})}
                      placeholder="Cacuaco Sede, Luanda"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Slogan / Frase do Rodapé</label>
                    <input 
                      type="text" 
                      value={contactosState.sloganRodape || 'Cacuaco - Município Real e Histórico'}
                      onChange={(e) => setContactosState({...contactosState, sloganRodape: e.target.value})}
                      placeholder="Cacuaco - Município Real e Histórico"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium italic"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] font-bold text-slate-600 uppercase">Link de Destino no Google Maps</label>
                    {contactosState.mapaGoogleUrl && (
                      <a 
                        href={contactosState.mapaGoogleUrl} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-[10px] text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                      >
                        Testar Link <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                  <input 
                    type="url" 
                    value={contactosState.mapaGoogleUrl || 'https://maps.google.com/?q=Administracao+Municipal+de+Cacuaco,+Luanda'}
                    onChange={(e) => setContactosState({...contactosState, mapaGoogleUrl: e.target.value})}
                    placeholder="https://maps.google.com/?q=..."
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-mono text-blue-700"
                  />
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: LIVE VISUAL PREVIEW CARD */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white shadow-xl sticky top-4 space-y-4">
                
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs uppercase tracking-wider">
                    <Eye className="w-4 h-4 animate-pulse" />
                    <span>Pré-visualização em Tempo Real</span>
                  </div>
                  <span className="bg-amber-400/20 text-amber-300 text-[10px] font-mono px-2 py-0.5 rounded border border-amber-400/30 font-bold">
                    Rodapé do Site
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                  Abaixo está exatamente como as informações configuradas aparecerão no rodapé de todas as páginas do portal:
                </p>

                {/* EXACT FOOTER CARD PREVIEW (matching screenshot) */}
                <div className="bg-[#1054A3] text-white rounded-xl p-4 sm:p-5 border-t-2 border-[#F5A623] shadow-2xl space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Coluna 1: Contactos Oficiais */}
                    <div className="space-y-3">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-blue-200 border-l-2 border-[#F5A623] pl-2">
                        {contactosState.tituloContactosOficiais || 'Contactos Oficiais'}
                      </h5>
                      <ul className="space-y-2 text-[11px] text-blue-100 font-medium">
                        <li className="flex items-start gap-2">
                          <Phone className="w-3.5 h-3.5 text-[#F5A623] shrink-0 mt-0.5" />
                          <span>{contactosState.telefone1}</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Mail className="w-3.5 h-3.5 text-[#F5A623] shrink-0 mt-0.5" />
                          <span className="break-all">{contactosState.emailOficial}</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#F5A623] shrink-0 mt-0.5" />
                          <div>
                            <p>{contactosState.horario}</p>
                            <p className="text-[10px] text-blue-200/65">{contactosState.horarioFimDeSemana || 'Sábados e Domingos: Fechado'}</p>
                          </div>
                        </li>
                        <li className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#F5A623] shrink-0 mt-0.5" />
                          <span className="text-[10px] leading-snug">{contactosState.endereco}</span>
                        </li>
                      </ul>
                    </div>

                    {/* Coluna 2: Sede da Administração com Mini-Mapa */}
                    <div className="space-y-2">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-blue-200 border-l-2 border-[#F5A623] pl-2">
                        {contactosState.tituloSedeAdministracao || 'Sede da Administração'}
                      </h5>
                      <div className="relative h-24 w-full bg-[#0A3261] rounded-md overflow-hidden border border-white/10 flex flex-col justify-between p-2.5">
                        <div className="z-10 flex items-center gap-1.5 bg-[#1054A3]/90 self-start px-2 py-0.5 rounded text-[9px] font-bold border border-white/5">
                          <MapPin className="w-2.5 h-2.5 text-[#F5A623]" />
                          <span>{contactosState.mapaLocalizacao || 'Cacuaco Sede, Luanda'}</span>
                        </div>
                        <div className="z-10 text-[9px] text-white font-bold flex items-center gap-1 justify-center py-1 bg-white/10 rounded border border-white/10">
                          Ver no Mapa Google <ExternalLink className="w-2.5 h-2.5" />
                        </div>
                      </div>
                      <p className="text-[9px] text-blue-200/60 italic text-right">
                        {contactosState.sloganRodape || 'Cacuaco - Município Real e Histórico'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Simulated Public Contact Card */}
                <div className="bg-white text-slate-900 rounded-xl p-4 space-y-3 shadow-lg border border-slate-200">
                  <div className="border-b border-slate-100 pb-1.5 flex items-center justify-between">
                    <h5 className="font-sans font-bold text-xs text-[#1054A3] uppercase tracking-wide">
                      Secretaria Geral / Fale Connosco
                    </h5>
                    <span className="text-[9px] bg-blue-50 text-[#1054A3] font-bold px-1.5 py-0.5 rounded">Sede Oficial</span>
                  </div>

                  <ul className="space-y-2 text-xs text-slate-600 font-semibold leading-relaxed">
                    <li className="flex gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#1054A3] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-slate-900 font-bold text-[10px]">Telefones Directos</p>
                        <p className="text-[10px] text-slate-700">{contactosState.telefone1} (Secretaria Geral)</p>
                      </div>
                    </li>
                    <li className="flex gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#1054A3] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-slate-900 font-bold text-[10px]">Correio Electrónico</p>
                        <p className="text-[10px] text-slate-700 break-all">{contactosState.emailOficial}</p>
                      </div>
                    </li>
                  </ul>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <a 
                    href="/" 
                    target="_blank" 
                    rel="noreferrer"
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center"
                  >
                    <span>Ver no Portal Público</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

              </div>
            </div>

          </div>

          <div className="flex justify-end pt-4 border-t border-slate-200">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Save className="w-4 h-4 text-amber-400" />
              <span>Guardar Contactos do Portal</span>
            </button>
          </div>
        </form>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: ÓRGÃO DE DIREÇÃO DA ADMINISTRAÇÃO MUNICIPAL */}
      {/* ========================================================================= */}
      {activeSubTab === 'direcao' && (
        <form onSubmit={handleSaveDirecao} className="space-y-4">
          
          {/* TITULAR DO EXECUTIVO */}
          <div className="bg-white p-4 sm:p-5 border border-slate-200 rounded-xl space-y-4">
            <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wide">
              Titular do Executivo
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nome</label>
                <input 
                  type="text" 
                  value={adminOrg.administradorPrincipal.name}
                  onChange={(e) => setAdminOrg(prev => ({
                    ...prev,
                    administradorPrincipal: {
                      ...prev.administradorPrincipal,
                      name: e.target.value
                    }
                  }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-400 focus:outline-none text-slate-900 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Cargo</label>
                <input 
                  type="text" 
                  value={adminOrg.administradorPrincipal.role}
                  onChange={(e) => setAdminOrg(prev => ({
                    ...prev,
                    administradorPrincipal: {
                      ...prev.administradorPrincipal,
                      role: e.target.value
                    }
                  }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-400 focus:outline-none text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bio</label>
              <textarea 
                rows={3}
                value={adminOrg.administradorPrincipal.bio}
                onChange={(e) => setAdminOrg(prev => ({
                  ...prev,
                  administradorPrincipal: {
                    ...prev.administradorPrincipal,
                    bio: e.target.value
                  }
                }))}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-400 focus:outline-none text-slate-800 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Foto</label>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                  {adminOrg.administradorPrincipal.photo ? (
                    <img 
                      src={adminOrg.administradorPrincipal.photo} 
                      alt={adminOrg.administradorPrincipal.name} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-slate-400" />
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <input 
                    type="file" 
                    ref={principalFileInputRef} 
                    onChange={handlePrincipalFileSelect} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <button
                    type="button"
                    onClick={() => principalFileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-lg border border-slate-200 cursor-pointer transition-colors"
                  >
                    Alterar Imagem
                  </button>
                  <span className="text-xs text-slate-400 font-mono">(600×600)</span>

                  {adminOrg.administradorPrincipal.photo !== '/fernando_francisco_joao.jpg' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminOrg(prev => ({
                          ...prev,
                          administradorPrincipal: {
                            ...prev.administradorPrincipal,
                            photo: '/fernando_francisco_joao.jpg'
                          }
                        }));
                        onShowFeedback('Fotografia oficial restaurada.');
                      }}
                      className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer ml-1"
                    >
                      Restaurar Foto Oficial
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* MENSAGEM OFICIAL DE BOAS-VINDAS */}
          <div className="bg-white p-4 sm:p-5 border border-slate-200 rounded-xl space-y-2.5">
            <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wide">
              Mensagem Oficial de Boas-Vindas
            </h4>
            <textarea 
              rows={4}
              value={
                adminOrg.administradorPrincipal.welcomeMsg1 + 
                (adminOrg.administradorPrincipal.welcomeMsg2 ? '\n\n' + adminOrg.administradorPrincipal.welcomeMsg2 : '')
              }
              onChange={(e) => {
                const val = e.target.value;
                setAdminOrg(prev => ({
                  ...prev,
                  administradorPrincipal: {
                    ...prev.administradorPrincipal,
                    welcomeMsg1: val,
                    welcomeMsg2: ''
                  }
                }));
              }}
              placeholder="Mensagem oficial de boas-vindas aos munícipes..."
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-400 focus:outline-none text-slate-800 leading-relaxed"
            />
          </div>

          {/* EIXOS DE GOVERNAÇÃO ESTRATÉGICA */}
          <div className="bg-white p-4 sm:p-5 border border-slate-200 rounded-xl space-y-3">
            <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wide">
              Eixos de Governação Estratégica
            </h4>

            <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg">
              {adminOrg.administradorPrincipal.eixos.map((eixo, idx) => (
                <div key={idx} className="flex items-center justify-between py-2.5 px-3 text-xs text-slate-800">
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <span className="text-slate-400 font-bold">•</span>
                    <span className="truncate">{eixo}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveEixo(idx)}
                    className="text-xs text-slate-500 hover:text-red-600 px-2 py-0.5 rounded hover:bg-slate-100 cursor-pointer transition-colors shrink-0"
                  >
                    Eliminar
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="text-slate-400 text-sm font-bold pl-1">+</span>
              <input 
                type="text" 
                value={novoEixoText}
                onChange={(e) => setNovoEixoText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddEixo();
                  }
                }}
                placeholder="Novo Eixo..."
                className="flex-1 text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddEixo}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs rounded-lg cursor-pointer transition-colors shrink-0"
              >
                + Adicionar
              </button>
            </div>
          </div>

          {/* ADMINISTRADORES ADJUNTOS */}
          <div className="bg-white p-4 sm:p-5 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wide">
                Administradores Adjuntos
              </h4>
              <button
                type="button"
                onClick={handleOpenNewAdjunto}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs rounded-lg cursor-pointer transition-colors"
              >
                + Adjunto
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {adminOrg.adjuntos.map((adj) => (
                <div key={adj.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                      {adj.photo ? (
                        <img src={adj.photo} alt={adj.name} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400 font-bold">•</span>
                        <h5 className="font-semibold text-xs text-slate-900 truncate">
                          {adj.name}
                        </h5>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate pl-3">
                        {adj.role}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenEditAdjunto(adj)}
                      className="px-2.5 py-1 text-xs text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer transition-colors"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAdjunto(adj.id)}
                      className="px-2 py-1 text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer transition-colors"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar Alterações da Administração</span>
            </button>
          </div>
        </form>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: CONTEÚDOS DA PÁGINA "SOBRE O MUNICÍPIO" */}
      {/* ========================================================================= */}
      {activeSubTab === 'sobre' && (
        <form onSubmit={handleSaveSobre} className="space-y-6">
          
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="text-xs font-extrabold uppercase text-[#1054A3] flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                <span>Textos e Apresentação Principal da Página "Sobre"</span>
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Título Principal</label>
                <input 
                  type="text" 
                  value={sobreData.titulo}
                  onChange={(e) => setSobreData(prev => ({ ...prev, titulo: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Subtítulo do Cabeçalho</label>
                <input 
                  type="text" 
                  value={sobreData.subtitulo}
                  onChange={(e) => setSobreData(prev => ({ ...prev, subtitulo: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h5 className="text-xs font-bold text-[#1054A3] uppercase">Resumo Histórico & Geográfico</h5>
              
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Parágrafo Histórico 1</label>
                <textarea 
                  rows={2}
                  value={sobreData.historiaParagraph1}
                  onChange={(e) => setSobreData(prev => ({ ...prev, historiaParagraph1: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Parágrafo Histórico 2 (Economia e Orla Marítima)</label>
                <textarea 
                  rows={2}
                  value={sobreData.historiaParagraph2}
                  onChange={(e) => setSobreData(prev => ({ ...prev, historiaParagraph2: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Parágrafo Histórico 3 (Expansão e Futuro)</label>
                <textarea 
                  rows={2}
                  value={sobreData.historiaParagraph3}
                  onChange={(e) => setSobreData(prev => ({ ...prev, historiaParagraph3: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Citação em Destaque</label>
                <input 
                  type="text" 
                  value={sobreData.citacao}
                  onChange={(e) => setSobreData(prev => ({ ...prev, citacao: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none italic font-semibold text-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Localização Resumida</label>
                  <input 
                    type="text" 
                    value={sobreData.localizacao}
                    onChange={(e) => setSobreData(prev => ({ ...prev, localizacao: e.target.value }))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Recursos Principais</label>
                  <input 
                    type="text" 
                    value={sobreData.recursos}
                    onChange={(e) => setSobreData(prev => ({ ...prev, recursos: e.target.value }))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Divisão Administrativa</label>
                  <input 
                    type="text" 
                    value={sobreData.divisao}
                    onChange={(e) => setSobreData(prev => ({ ...prev, divisao: e.target.value }))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Declaração de Valores Fundamentais</label>
                <textarea 
                  rows={2}
                  value={sobreData.valores}
                  onChange={(e) => setSobreData(prev => ({ ...prev, valores: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>
            </div>
          </div>

          {/* GESTÃO DOS DISTRITOS URBANOS */}
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h4 className="text-xs font-extrabold uppercase text-[#1054A3]">
                  Distritos Urbanos e Comunidades do Cacuaco
                </h4>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Adicione ou modifique a descrição dos distritos urbanos exibidos no catálogo geográfico.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenNewDistrito}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-blue-700 text-white font-bold text-xs rounded-lg uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Adicionar Distrito</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sobreData.distritos.map((d) => (
                <div key={d.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <h5 className="font-bold text-sm text-[#1054A3]">{d.name}</h5>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      {d.desc}
                    </p>
                    {d.features && d.features.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {d.features.map((f, fIdx) => (
                          <span key={fIdx} className="text-[9px] font-bold uppercase bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end items-center gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => handleOpenEditDistrito(d)}
                      className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[10px] font-bold rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3 text-[#1054A3]" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDistrito(d.id)}
                      className="px-2.5 py-1 bg-white border border-red-200 hover:bg-red-50 text-red-600 text-[10px] font-bold rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Save className="w-4 h-4 text-amber-400" />
              <span>Guardar Alterações da Página "Sobre"</span>
            </button>
          </div>
        </form>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: URGÊNCIAS E ALERTAS DA PÁGINA INICIAL */}
      {/* ========================================================================= */}
      {activeSubTab === 'urgencias' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          
          {/* Formulário de Alerta */}
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                <div>
                  <h4 className="text-xs font-extrabold uppercase text-slate-900">
                    {editingAlertId ? 'Editar Alerta / Aviso de Urgência' : 'Publicar Novo Alerta de Urgência'}
                  </h4>
                  <p className="text-[10px] text-slate-500">
                    Os avisos ativos surgem com destaque no topo e na página inicial do portal municipal.
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-red-700 bg-red-50 font-bold px-2 py-0.5 rounded border border-red-200">
                Página Inicial & Topo
              </span>
            </div>

            <form onSubmit={handleSaveAlert} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Título do Alerta / Aviso</label>
                  <input 
                    type="text" 
                    value={alertTitulo}
                    onChange={(e) => setAlertTitulo(e.target.value)}
                    placeholder="Ex: Condicionamento de Trânsito na Estrada de Catete / Alerta de Chuvas Fortes"
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-red-600 focus:outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Nível de Prioridade</label>
                  <select
                    value={alertNivel}
                    onChange={(e) => setAlertNivel(e.target.value as 'urgente' | 'warning' | 'info')}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-red-600 focus:outline-none font-semibold"
                  >
                    <option value="urgente">Alerta Crítico / Urgente (Destaque Vermelho)</option>
                    <option value="warning">Aviso de Atenção (Destaque Âmbar)</option>
                    <option value="info">Comunicado Informativo (Destaque Azul)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Mensagem e Orientações aos Munícipes</label>
                <textarea 
                  rows={3}
                  value={alertMensagem}
                  onChange={(e) => setAlertMensagem(e.target.value)}
                  placeholder="Descreva as instruções de segurança, desvios recomendados e contactos de emergência..."
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-red-600 focus:outline-none leading-relaxed font-medium"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                {editingAlertId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAlertId(null);
                      setAlertTitulo('');
                      setAlertMensagem('');
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Cancelar Edição
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Save className="w-4 h-4 text-amber-300" />
                  <span>{editingAlertId ? 'Atualizar Aviso de Urgência' : 'Gravar e Publicar Aviso'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Lista de Alertas Cadastrados */}
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="text-xs font-extrabold uppercase text-slate-900 flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[#1054A3]" />
                <span>Histórico de Avisos de Urgência ({alertsList.length})</span>
              </h4>
              <span className="text-[10px] text-slate-500">
                Ative ou desative avisos instantaneamente
              </span>
            </div>

            <div className="space-y-3">
              {alertsList.length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs">
                  Nenhum aviso de urgência registado de momento.
                </div>
              ) : (
                alertsList.map((al) => (
                  <div 
                    key={al.id} 
                    className={`p-4 rounded-xl border transition-all ${
                      al.status === 'Ativo' 
                        ? 'bg-red-50/40 border-red-200' 
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            al.type === 'urgente' 
                              ? 'bg-red-600 text-white' 
                              : al.type === 'warning'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {al.type === 'urgente' ? 'Urgência Máxima' : al.type === 'warning' ? 'Atenção' : 'Informativo'}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            al.status === 'Ativo' 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : 'bg-slate-200 text-slate-600'
                          }`}>
                            {al.status || 'Ativo'}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {al.date}
                          </span>
                        </div>
                        <h5 className="font-bold text-sm text-slate-900 pt-1">{al.title}</h5>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                          {al.content || (al as any).description || (al as any).message}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleAlertStatus(al.id)}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border cursor-pointer ${
                            al.status === 'Ativo'
                              ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {al.status === 'Ativo' ? 'Desativar' : 'Ativar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditAlert(al)}
                          className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[10px] font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3 text-[#1054A3]" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAlert(al.id)}
                          className="px-2.5 py-1 bg-white border border-red-200 hover:bg-red-50 text-red-600 text-[10px] font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 5: O CACUACO EM NÚMEROS (ESTATÍSTICAS DINÂMICAS DO MUNICÍPIO) */}
      {/* ========================================================================= */}
      {activeSubTab === 'estatisticas' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white border border-[#DEE2E6] rounded-xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-[#1054A3] uppercase tracking-wide">
                  Indicadores Oficiais "O Cacuaco em Números"
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                Estes dados são calculados automaticamente e em tempo real a partir das entidades e serviços registados no portal (Escolas, Hospitais, Mercados, Estabelecimentos Comerciais e Protocolos).
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefreshStats}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Recalcular & Sincronizar Agora</span>
            </button>
          </div>

          {/* Grid de Estatísticas em Tempo Real */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {dynamicStats.map((stat, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4 hover:border-blue-300 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1054A3] flex items-center justify-center font-bold shrink-0 border border-blue-100">
                  <BarChart3 className="w-6 h-6 text-[#1054A3]" />
                </div>
                <div>
                  <span className="text-2xl font-black text-[#1054A3] tracking-tight block">
                    {stat.count}
                  </span>
                  <span className="text-xs font-bold text-slate-700 block mt-0.5">
                    {stat.label}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Sincronizado em tempo real
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Informação sobre os Fontes de Dados */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-xs text-slate-600 space-y-3">
            <h4 className="font-bold text-[#1054A3] uppercase text-[11px] tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Origem dos Cálculos Dinâmicos
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                <strong className="text-slate-800 block">Unidades de Saúde e Hospitais</strong>
                <p className="text-slate-500 text-[11px]">
                  Contabiliza todos os hospitais municipais, centros de saúde, maternidades e postos médicos registados na Direção Municipal de Saúde.
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                <strong className="text-slate-800 block">Escolas e Complexos Escolares</strong>
                <p className="text-slate-500 text-[11px]">
                  Agrega as instituições de ensino do I, II Ciclo, complexos escolares e institutos médios registados na Direção Municipal da Educação.
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                <strong className="text-slate-800 block">Mercados e Unidades Comerciais</strong>
                <p className="text-slate-500 text-[11px]">
                  Reflete os mercados municipais, armazéns, lojas e estabelecimentos cadastrados na Direção de Desenvolvimento Económico.
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                <strong className="text-slate-800 block">Serviços e Protocolos Ativos</strong>
                <p className="text-slate-500 text-[11px]">
                  Calcula os canais de atendimento, serviços eletrónicos e processos ativos gerados pelos munícipes no portal.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 6: POLÍTICA EDITORIAL & ALERTAS SMS (MANDATO DE CONTEÚDO) */}
      {/* ========================================================================= */}
      {activeSubTab === 'editorial' && (
        <form onSubmit={handleSaveEditorialSettings} className="space-y-6">
          {/* HEADER DO MANDATO */}
          <div className="bg-gradient-to-r from-[#1054A3] via-[#154689] to-indigo-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="bg-amber-400 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                    Gabinete de Imprensa & Comunicação
                  </span>
                  <span className="text-xs text-blue-200 font-medium">Nível 7 — Mandante Geral de Conteúdo</span>
                </div>
                <h3 className="text-xl font-black tracking-tight flex items-center gap-2">
                  <span>Política Editorial, Moderação & Notificações SMS</span>
                </h3>
                <p className="text-xs text-blue-100/90 leading-relaxed">
                  O Administrador da Plataforma Digital é a autoridade máxima de curadoria do portal. Nenhum operador ou gestor de direção publica diretamente sem a sua prévia aprovação oficial.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Configurações Editoriais</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* COLUNA ESQUERDA: REGRAS E SMS */}
            <div className="lg:col-span-7 space-y-6">
              {/* BLOCO 1: REGRA DE APROVAÇÃO OBRIGATÓRIA */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                      Regra de Aprovação Prévia Obrigatória
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Moderação Ativa
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editorialSettings.aprovacaoObrigatoria}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, aprovacaoObrigatoria: e.target.checked }))}
                      className="mt-1 w-4 h-4 text-[#1054A3] rounded border-slate-300 focus:ring-blue-500"
                    />
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-slate-900">
                        Exigir aprovação do Administrador da Plataforma Digital para publicações de Operadores e Direções
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Quando ativo, todo conteúdo enviado por operadores ou gestores setoriais é retido em fila de espera (status "Em Revisão") e só entra em vigor no portal público após o clique em "Aprovar & Publicar" do Administrador da Plataforma Digital.
                      </p>
                    </div>
                  </label>
                </div>

                {/* DADOS DO MANDANTE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      Responsável / Assinatura Editorial
                    </label>
                    <input
                      type="text"
                      value={editorialSettings.nomeMandanteConteudo}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, nomeMandanteConteudo: e.target.value }))}
                      placeholder="Ex: Diretor da Comunicação Social e Imprensa"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      Cargo / Título Oficial
                    </label>
                    <input
                      type="text"
                      value={editorialSettings.cargoMandante}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, cargoMandante: e.target.value }))}
                      placeholder="Ex: Administrador da Plataforma Digital"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* BLOCO 2: CANAIS DE NOTIFICAÇÃO SMS */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-[#1054A3]" />
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                      Notificações por SMS & Alertas de Submissão
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#1054A3] border border-blue-200">
                    Canal SMS Integrado
                  </span>
                </div>

                <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-4 space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editorialSettings.notificarSmsSubmissao}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, notificarSmsSubmissao: e.target.checked }))}
                      className="mt-1 w-4 h-4 text-[#1054A3] rounded border-slate-300 focus:ring-blue-500"
                    />
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-slate-900">
                        Receber SMS / Notificação direta ao haver nova solicitação de publicação
                      </p>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Sempre que um operador ou gestor de direção enviar uma pauta ou matéria, o sistema emite um SMS/alerta para o número oficial do Administrador da Plataforma Digital com o resumo do pedido.
                      </p>
                    </div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      Telemóvel do Administrador da Plataforma Digital (SMS)
                    </label>
                    <input
                      type="text"
                      value={editorialSettings.telefoneSmsGestor}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, telefoneSmsGestor: e.target.value }))}
                      placeholder="+244 923 884 102"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-bold"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Número em Angola para alertas SMS da Redação.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      E-mail Oficial da Redação / Gabinete de Imprensa
                    </label>
                    <input
                      type="email"
                      value={editorialSettings.emailRedacao}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, emailRedacao: e.target.value }))}
                      placeholder="imprensa@cacuaco.gov.ao"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Canal institucional para recebimento formal de propostas.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500">
                    Deseja validar o funcionamento do canal de mensagens?
                  </span>
                  <button
                    type="button"
                    onClick={handleSendTestSms}
                    className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg border border-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[#1054A3]" />
                    <span>Disparar SMS de Teste ao Administrador</span>
                  </button>
                </div>

                {smsTestSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>SMS de teste registado e transmitido com sucesso para a central de notificações!</span>
                  </div>
                )}
              </div>
            </div>

            {/* COLUNA DIREITA: CATEGORIAS E PRAZOS */}
            <div className="lg:col-span-5 space-y-6">
              {/* BLOCO 3: CATEGORIAS EDITORIAIS DO PORTAL */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-[#1054A3]" />
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                      Categorias Oficiais de Publicação
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {editorialSettings.categoriasAtivas.length} Ativas
                  </span>
                </div>

                <p className="text-[11px] text-slate-500">
                  Defina as categorias temáticas disponíveis para enquadrar as notícias e propostas submetidas pelas direções.
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {editorialSettings.categoriasAtivas.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-all"
                    >
                      <span>{cat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCategoria(cat)}
                        className="text-slate-400 hover:text-red-600 ml-1 cursor-pointer inline-flex items-center"
                        title="Remover categoria"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="text"
                    value={newCategoriaInput}
                    onChange={(e) => setNewCategoriaInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCategoria(); } }}
                    placeholder="Nova Categoria..."
                    className="flex-1 text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCategoria}
                    className="px-3 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar</span>
                  </button>
                </div>
              </div>

              {/* BLOCO 4: PRAZOS DE EXIBIÇÃO E MENSAGENS PADRÃO */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Clock className="w-5 h-5 text-amber-500" />
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                    Prazo Padrão de Permanência das Notícias
                  </h4>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Tempo de Destaque no Portal Antes de Arquivamento
                  </label>
                  <select
                    value={editorialSettings.prazoExibicaoPadraoHoras}
                    onChange={(e) => setEditorialSettings(prev => ({ ...prev, prazoExibicaoPadraoHoras: Number(e.target.value) }))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-bold"
                  >
                    <option value={24}>24 Horas (1 Dia) — Pauta Urgente</option>
                    <option value={48}>48 Horas (2 Dias)</option>
                    <option value={72}>72 Horas (3 Dias)</option>
                    <option value={168}>7 Dias (1 Semana) — Padrão Recomendado</option>
                    <option value={360}>15 Dias</option>
                    <option value={720}>30 Dias (1 Mês)</option>
                    <option value={1440}>60 Dias (2 Meses) — Grande Reportagem</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Após este período, a notícia passa automaticamente a estado de arquivo histórico, abrindo vaga na cota de 20 notícias ativas do portal.
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      SMS Padrão ao Aprovar Publicação
                    </label>
                    <textarea
                      rows={2}
                      value={editorialSettings.mensagemPadraoAprovacao}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, mensagemPadraoAprovacao: e.target.value }))}
                      className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      SMS Padrão ao Devolver com Parecer
                    </label>
                    <textarea
                      rows={2}
                      value={editorialSettings.mensagemPadraoRejeicao}
                      onChange={(e) => setEditorialSettings(prev => ({ ...prev, mensagemPadraoRejeicao: e.target.value }))}
                      className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
      {showAdjuntoModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-100 bg-white shrink-0 sticky top-0 z-10">
              <h4 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
                {editingAdjuntoId ? 'Editar Administrador-Adjunto' : 'Adicionar Novo Administrador-Adjunto'}
              </h4>
              <button 
                onClick={() => setShowAdjuntoModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Nome Completo</label>
                <input 
                  type="text" 
                  value={adjuntoName}
                  onChange={(e) => setAdjuntoName(e.target.value)}
                  placeholder="Ex: Dr. Domingos Francisco"
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Cargo Oficial / Pelouro</label>
                <input 
                  type="text" 
                  value={adjuntoRole}
                  onChange={(e) => setAdjuntoRole(e.target.value)}
                  placeholder="Ex: Administrador Municipal-Adjunto para a Área Económica"
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <ImageDropzoneUploader
                  label="Fotografia do Administrador Adjunto"
                  preset="avatar"
                  value={adjuntoPhoto}
                  aspectRatio="square"
                  onChange={(caminho, previewUrl, stats) => {
                    setAdjuntoPhoto(previewUrl || caminho);
                    if (stats) {
                      onShowFeedback(`Fotografia otimizada em WebP (${stats.reducaoPercentual}% menor)!`);
                    }
                  }}
                  onRemove={() => setAdjuntoPhoto('')}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Biografia Resumida & Pelouro</label>
                <textarea 
                  rows={3}
                  value={adjuntoBio}
                  onChange={(e) => setAdjuntoBio(e.target.value)}
                  placeholder="Descreva as responsabilidades e supervisão de área..."
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50 shrink-0 sticky bottom-0 z-10">
              <button
                onClick={() => setShowAdjuntoModal(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveAdjuntoModal}
                className="px-4 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs"
              >
                Guardar Responsável
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA ADICIONAR / EDITAR DISTRITO */}
      {showDistritoModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-100 bg-white shrink-0 sticky top-0 z-10">
              <h4 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
                {editingDistritoId ? 'Editar Distrito Urbano' : 'Adicionar Novo Distrito Urbano'}
              </h4>
              <button 
                onClick={() => setShowDistritoModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Nome do Distrito / Comuna</label>
                <input 
                  type="text" 
                  value={distritoName}
                  onChange={(e) => setDistritoName(e.target.value)}
                  placeholder="Ex: Distrito Urbano dos Mulenvos de Baixo"
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Descrição e Especificidades Territoriais</label>
                <textarea 
                  rows={3}
                  value={distritoDesc}
                  onChange={(e) => setDistritoDesc(e.target.value)}
                  placeholder="Descreva as vocações económicas, habitacionais e históricas..."
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Pontos de Destaque / Etiquetas (Separados por Vírgula)</label>
                <input 
                  type="text" 
                  value={distritoFeaturesText}
                  onChange={(e) => setDistritoFeaturesText(e.target.value)}
                  placeholder="Ex: Zona Industrial, Novas Escolas, Comércio Local"
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50 shrink-0 sticky bottom-0 z-10">
              <button
                onClick={() => setShowDistritoModal(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveDistritoModal}
                className="px-4 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs"
              >
                Guardar Distrito
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
