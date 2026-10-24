import React, { useState, useRef, useEffect } from 'react';
import { 
  X, User, Mail, Lock, Eye, EyeOff, Camera, Upload, 
  Trash2, ShieldCheck, Building2, Save, LogOut, CheckCircle2 
} from 'lucide-react';
import { AdminUserSession } from '../../pages/admin/AdminPage';
import { updateStoredUser } from '../../data/municipalStore';
import { apiData } from '../../services/apiData';
import { comprimirArquivoParaDataUrl } from '../../utils/imageOptimizer';
import { getNivelBadge } from '../../utils/rbac';

interface AdminPerfilModalProps {
  isOpen: boolean;
  onClose: () => void;
  userSession: AdminUserSession;
  onUpdateSession: (updated: Partial<AdminUserSession>) => void;
  onShowFeedback: (msg: string) => void;
  onLogout: () => void;
}

export const AdminPerfilModal: React.FC<AdminPerfilModalProps> = ({
  isOpen,
  onClose,
  userSession,
  onUpdateSession,
  onShowFeedback,
  onLogout
}) => {
  const [email, setEmail] = useState(userSession.email || '');
  const [senha, setSenha] = useState(userSession.senha || '');
  const [foto, setFoto] = useState<string>(userSession.foto || '');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setEmail(userSession.email || '');
      setSenha(userSession.senha || '');
      setFoto(userSession.foto || '');
      setErro(null);
      setShowPassword(false);
    }
  }, [isOpen, userSession]);

  if (!isOpen) return null;

  const handleFotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErro('Por favor selecione um ficheiro de imagem válido (JPG, PNG, WebP).');
      return;
    }

    try {
      setErro(null);
      // Comprime a foto de perfil para 360x360 WebP otimizado
      const compressed = await comprimirArquivoParaDataUrl(file, 360, 360, 0.85);
      setFoto(compressed.dataUrl);
    } catch (err) {
      console.error('Erro ao processar fotografia:', err);
      setErro('Não foi possível processar a imagem. Tente uma fotografia menor.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveFoto = () => {
    setFoto('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErro('Por favor insira um e-mail institucional válido.');
      return;
    }

    const cleanSenha = senha.trim();
    if (!cleanSenha) {
      setErro('A palavra-passe não pode estar vazia.');
      return;
    }

    setIsSaving(true);
    try {
      const updates = {
        email: cleanEmail,
        senha: cleanSenha,
        foto: foto || undefined
      };

      // 1. Atualizar no armazenamento local e Firestore
      updateStoredUser(userSession.id, updates);
      await apiData.updateUser(userSession.id, updates);

      // 2. Atualizar estado da sessão ativa
      const newSession: AdminUserSession = {
        ...userSession,
        email: cleanEmail,
        senha: cleanSenha,
        foto: foto || undefined
      };
      onUpdateSession(newSession);

      try {
        localStorage.setItem('cacuaco_active_user_session', JSON.stringify(newSession));
        window.dispatchEvent(new Event('cacuaco_session_changed'));
      } catch (err) {
        console.warn('Erro ao atualizar cacuaco_active_user_session:', err);
      }

      onShowFeedback('Perfil institucional e credenciais atualizados com sucesso!');
      onClose();
    } catch (err: any) {
      console.error('Erro ao atualizar perfil:', err);
      setErro(`Erro ao guardar alterações: ${err?.message || 'Falha de comunicação'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div 
        className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-auto border border-slate-200 animate-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="perfil-modal-title"
      >
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 bg-white shrink-0 sticky top-0 z-10">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1054A3] block">
              Administração Municipal de Cacuaco
            </span>
            <h3 id="perfil-modal-title" className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Meu Perfil Institucional
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            title="Fechar Perfil"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário com scroll */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {erro && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
              {erro}
            </div>
          )}

          {/* Secção de Fotografia de Perfil */}
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
            <div className="relative group shrink-0">
              {foto ? (
                <img 
                  src={foto} 
                  alt={userSession.nome} 
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-white shadow-md ring-2 ring-[#1054A3]/20"
                />
              ) : (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-blue-50 border-4 border-white shadow-md ring-2 ring-[#1054A3]/20 flex items-center justify-center text-slate-400">
                  <User className="w-12 h-12 text-[#1054A3]/60" />
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-1 right-1 p-2 bg-[#1054A3] hover:bg-blue-700 text-white rounded-full shadow-md transition-transform hover:scale-105 cursor-pointer ring-2 ring-white"
                title="Carregar ou alterar fotografia de perfil"
                aria-label="Carregar foto"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div>
                <h4 className="text-sm font-bold text-slate-900 leading-tight">Fotografia de Perfil</h4>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Esta foto será exibida no seu cabeçalho e na lista de utilizadores visível para a Administração.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <input 
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFotoFileChange}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:border-[#1054A3] hover:text-[#1054A3] text-slate-700 font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{foto ? 'Substituir Foto' : 'Carregar Foto'}</span>
                </button>

                {foto && (
                  <button
                    type="button"
                    onClick={handleRemoveFoto}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Campos do Formulário */}
          <div className="space-y-3.5">
            {/* Nome Completo (Não editável - sem texto de bloqueio conforme pedido) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Nome Completo
              </label>
              <div className="relative">
                <input 
                  type="text" 
                  value={userSession.nome} 
                  disabled 
                  readOnly 
                  className="w-full text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-not-allowed select-none"
                />
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-3" />
              </div>
            </div>

            {/* Cargo Oficial (Não editável - sem texto de bloqueio conforme pedido) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Cargo Oficial
              </label>
              <div className="relative">
                <input 
                  type="text" 
                  value={userSession.cargo} 
                  disabled 
                  readOnly 
                  className="w-full text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-not-allowed select-none"
                />
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-3" />
              </div>
            </div>

            {/* E-mail Institucional (Editável) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  E-mail Institucional
                </label>
                <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Editável
                </span>
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="utilizador@cacuaco.gov.ao"
                  className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-3.5 py-2.5 focus:bg-white focus:border-[#1054A3] focus:ring-2 focus:ring-[#1054A3]/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Palavra-passe / Senha (Editável) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Palavra-passe / Senha
                </label>
                <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Editável
                </span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                  placeholder="Insira a sua nova palavra-passe..."
                  className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-10 py-2.5 focus:bg-white focus:border-[#1054A3] focus:ring-2 focus:ring-[#1054A3]/20 focus:outline-none transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  title={showPassword ? "Ocultar palavra-passe" : "Ver palavra-passe"}
                  aria-label={showPassword ? "Ocultar" : "Ver"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Badges Informativos do Perfil */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                Dados Institucionais do Perfil
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1054A3] text-xs font-bold border border-blue-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1054A3] shrink-0" />
                  <span>
                    {getNivelBadge(userSession.nivel, userSession.direcaoId, userSession.instituicoesIds, userSession.instituicaoDesignada, userSession.cargo) || userSession.badge || 'Utilizador Municipal'}
                  </span>
                </span>
                {userSession.ambito && userSession.nivel !== 'admin_geral' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 text-xs font-semibold border border-amber-200">
                    <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>{userSession.ambito}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Rodapé de Ações */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Terminar Sessão Atual"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span>Terminar Sessão</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-[#1054A3] hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'A guardar...' : 'Guardar Alterações'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
