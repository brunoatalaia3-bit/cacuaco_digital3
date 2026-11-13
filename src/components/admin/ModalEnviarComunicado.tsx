import React, { useState } from 'react';
import { 
  X, Send, FileText, Upload, CheckCircle2, AlertTriangle, Building2, 
  User, Mail, Phone, FileDown, Paperclip, HelpCircle 
} from 'lucide-react';
import { ComunicadoInstitucional } from '../../types';
import { addComunicadoInstitucional } from '../../data/municipalStore';
import { getDirecaoGovernanteDaInstituicao } from '../../utils/rbac';

interface ModalEnviarComunicadoProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (comunicado: ComunicadoInstitucional) => void;
  userNome?: string;
  userCargo?: string;
  userEmail?: string;
  userInstituicaoDesignada?: string;
  defaultDirecaoId?: string;
}

const DIRECOES_MUNICIPAIS = [
  { id: 'admin_geral', nome: 'Administração Municipal (Gabinete do Administrador Geral)' },
  { id: 'educacao', nome: 'Direção Municipal da Educação' },
  { id: 'saude', nome: 'Direção Municipal da Saúde' },
  { id: 'promocao', nome: 'Direção Municipal de Desenvolvimento Económico e Promoção' },
  { id: 'transportes', nome: 'Direção Municipal dos Transportes, Tráfego e Mobilidade' },
  { id: 'obras', nome: 'Direção Municipal de Obras e Serviços Urbanos' },
  { id: 'ambiente', nome: 'Direção Municipal do Ambiente e Saneamento' },
  { id: 'fiscalizacao', nome: 'Direção Municipal de Fiscalização e Controlo' },
  { id: 'registos', nome: 'Direção Municipal dos Registos e Balcão Único' }
];

const TIPOS_COMUNICADO = [
  'Relatório Periódico',
  'Ofício de Solicitação',
  'Comunicação Técnica',
  'Balanço de Efetividade',
  'Prestação de Contas',
  'Outro'
] as const;

export const ModalEnviarComunicado: React.FC<ModalEnviarComunicadoProps> = ({
  isOpen,
  onClose,
  onSuccess,
  userNome = 'Gestor Institucional',
  userCargo = 'Director da Instituição',
  userEmail = 'gestor@cacuaco.gov.ao',
  userInstituicaoDesignada = '',
  defaultDirecaoId = 'educacao'
}) => {
  const [destinatarioId, setDestinatarioId] = useState<string>('tutelar');
  const [instituicaoOrigemNome, setInstituicaoOrigemNome] = useState(
    userInstituicaoDesignada || 'Complexo Escolar Municipal de Cacuaco'
  );
  const [remetenteNome, setRemetenteNome] = useState(userNome);
  const [remetenteCargo, setRemetenteCargo] = useState(userCargo);
  const [remetenteEmail, setRemetenteEmail] = useState(userEmail);
  const [remetenteTelefone, setRemetenteTelefone] = useState('+244 923 000 000');
  const [tipoComunicado, setTipoComunicado] = useState<ComunicadoInstitucional['tipoComunicado']>('Relatório Periódico');
  const [assunto, setAssunto] = useState('');
  const [mensagem, setMensagem] = useState('');

  // Anexo PDF Obrigatório
  const [pdfFile, setPdfFile] = useState<{ nome: string; tamanho: string; dataUrl: string } | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const tutelar = getDirecaoGovernanteDaInstituicao(
    instituicaoOrigemNome || userInstituicaoDesignada || userCargo,
    undefined,
    defaultDirecaoId
  );

  const canaisAutorizados = [
    {
      id: 'tutelar',
      valor: tutelar.id,
      tipo: 'direcao' as const,
      nome: tutelar.nome,
      badge: 'Direção Tutelar',
      grupo: 'Governo Tutelar'
    },
    {
      id: `atendente_setorial_${tutelar.id}`,
      valor: `atendente_setorial_${tutelar.id}`,
      tipo: 'atendente' as const,
      nome: `Atendente Setorial (${tutelar.nome})`,
      badge: 'Atendimento Setorial',
      grupo: 'Atendimento ao Munícipe'
    },
    {
      id: 'atendente_geral',
      valor: 'atendente_geral',
      tipo: 'atendente' as const,
      nome: 'Atendente Geral (Balcão Central)',
      badge: 'Balcão Central',
      grupo: 'Atendimento ao Munícipe'
    },
    {
      id: 'admin_plataforma',
      valor: 'admin_plataforma',
      tipo: 'admin_plataforma' as const,
      nome: 'Administrador da Plataforma Digital',
      badge: 'Plataforma Digital',
      grupo: 'Portal Municipal'
    }
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPdfError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Validação estrita de formato PDF
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setPdfError('Erro: O ficheiro deve estar estritamente no formato PDF (.pdf).');
      return;
    }

    // Limite de 15 MB
    if (file.size > 15 * 1024 * 1024) {
      setPdfError('Erro: O ficheiro PDF não pode exceder 15 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const docId = `oficio-${Date.now()}`;
      const tamanho = file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;
      const pdfObj = {
        id: docId,
        nome: file.name,
        tamanho,
        dataUrl
      };
      setPdfFile(pdfObj);

      try {
        const { salvarAnexoNoStorage } = await import('../../utils/attachmentStorage');
        await salvarAnexoNoStorage({
          id: docId,
          nome: file.name,
          tamanho,
          tamanhoBytes: file.size,
          tipoMime: 'application/pdf',
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT'),
          origem: 'comunicado_institucional'
        });
      } catch (e) {
        console.warn('Aviso ao armazenar anexo PDF:', e);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPdfError(null);

    if (!assunto.trim()) {
      setPdfError('Por favor introduza o assunto/título do comunicado ou relatório.');
      return;
    }

    if (!instituicaoOrigemNome.trim()) {
      setPdfError('Por favor indique o nome da instituição remetente.');
      return;
    }

    // REGRA OBRIGATÓRIA: ANEXO DE FICHEIRO PDF
    if (!pdfFile) {
      setPdfError('Requisito Obrigatório: É mandatório anexar o relatório ou ofício em formato PDF (.pdf).');
      return;
    }

    setIsSubmitting(true);

    try {
      const canalEscolhido = canaisAutorizados.find(c => c.id === destinatarioId) || canaisAutorizados[0];
      const isConteudo = canalEscolhido.tipo === 'admin_plataforma';
      const isAtendente = canalEscolhido.tipo === 'atendente';

      let fluxoFinal: any = 'escola_para_direcao';
      let destTipo: any = 'direcao';
      let dirDestinoId = tutelar.id;

      if (isConteudo) {
        fluxoFinal = 'instituicao_para_portal';
        destTipo = 'admin_plataforma';
        dirDestinoId = 'conteudo';
      } else if (isAtendente) {
        fluxoFinal = 'escola_para_atendente';
        destTipo = 'atendente';
        dirDestinoId = canalEscolhido.id.includes('setorial') ? tutelar.id : 'atendimento';
      }

      const destNome = canalEscolhido.nome;

      const novo = addComunicadoInstitucional({
        instituicaoOrigemNome: instituicaoOrigemNome.trim(),
        direcaoDestinoId: dirDestinoId,
        direcaoDestinoNome: destNome,
        destinatarioNome: destNome,
        fluxo: fluxoFinal,
        canal: isConteudo ? 'sms' : 'oficio_pdf',
        destinatarioTipo: destTipo,
        remetenteNome: remetenteNome.trim(),
        remetenteCargo: remetenteCargo.trim(),
        remetenteEmail: remetenteEmail.trim(),
        remetenteTelefone: remetenteTelefone.trim(),
        tipoComunicado: isConteudo ? 'SMS de Solicitação' : tipoComunicado,
        assunto: assunto.trim(),
        mensagem: mensagem.trim() || undefined,
        documentoPdf: pdfFile,
        smsEntregue: isConteudo,
        smsOperadora: 'Unitel'
      });

      setIsSubmitting(false);
      onSuccess(novo);
      onClose();
    } catch (err: any) {
      console.error(err);
      setIsSubmitting(false);
      setPdfError(err?.message || 'Erro ao enviar comunicado institucional. Tente novamente.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 flex flex-col">
        
        {/* Cabeçalho */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#1054A3] to-[#0c3e78] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Send className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-black">
                Comunicação Institucional
              </h3>
              <p className="text-xs text-blue-100 font-medium">
                Envio direto à Direção Tutelar, Atendente Setorial/Geral ou Administrador da Plataforma Digital
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[78vh]">
          
          {/* Alerta de Diretriz Oficial */}
          <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
            <Building2 className="w-4 h-4 text-[#1054A3] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Canal Oficial de Tramitação Institucional:</strong> As comunicações institucionais de escolas, hospitais e unidades municipais tramitam diretamente para a Direção Tutelar, Atendente competente ou Administrador da Plataforma Digital do Portal, com comprovativo digital.
            </div>
          </div>

          {/* Destinatário & Instituição Remetente */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-700 mb-1">
                Destinatário Autorizado *
              </label>
              <select
                value={destinatarioId}
                onChange={(e) => setDestinatarioId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                required
              >
                {canaisAutorizados.map(canal => (
                  <option key={canal.id} value={canal.id}>
                    {canal.nome} ({canal.badge})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-blue-700 mt-1 font-medium">
                Regra Municipal: Comunicações da instituição autorizadas com a sua Direção Tutelar ({tutelar.sigla}), Atendente Setorial ou Geral, e Administrador da Plataforma Digital.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-slate-700 mb-1">
                Instituição Remetente *
              </label>
              <input
                type="text"
                value={instituicaoOrigemNome}
                onChange={(e) => setInstituicaoOrigemNome(e.target.value)}
                placeholder="Ex: Escola nº 4022, Centro de Saúde Kicolo..."
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                required
              />
            </div>
          </div>

          {/* Dados do Gestor Remetente */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Nome do Gestor *</label>
              <input
                type="text"
                value={remetenteNome}
                onChange={(e) => setRemetenteNome(e.target.value)}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-800 font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Cargo / Função *</label>
              <input
                type="text"
                value={remetenteCargo}
                onChange={(e) => setRemetenteCargo(e.target.value)}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-800 font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Contacto Telefónico</label>
              <input
                type="text"
                value={remetenteTelefone}
                onChange={(e) => setRemetenteTelefone(e.target.value)}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-800 font-semibold"
              />
            </div>
          </div>

          {/* Tipo e Assunto */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-700 mb-1">
                Tipo de Expediente *
              </label>
              <select
                value={tipoComunicado}
                onChange={(e) => setTipoComunicado(e.target.value as any)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-600"
              >
                {TIPOS_COMUNICADO.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-black uppercase text-slate-700 mb-1">
                Assunto / Título do Relatório *
              </label>
              <input
                type="text"
                value={assunto}
                onChange={(e) => setAssunto(e.target.value)}
                placeholder="Ex: Relatório Trimestral de Efetividade e Ocorrências - Março 2026"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                required
              />
            </div>
          </div>

          {/* ANEXO PDF (OBRIGATÓRIO) */}
          <div className={`p-4 rounded-xl border-2 transition-all ${
            pdfFile 
              ? 'border-emerald-300 bg-emerald-50/40' 
              : pdfError 
                ? 'border-rose-300 bg-rose-50/40' 
                : 'border-dashed border-slate-300 bg-slate-50/70 hover:border-blue-400'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-black text-slate-800 uppercase flex items-center gap-2">
                <FileText className="w-4 h-4 text-red-600" />
                <span>Anexo de Ficheiro PDF * (Obrigatório)</span>
              </label>

              {pdfFile ? (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Ficheiro Anexado
                </span>
              ) : (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 animate-pulse">
                  Requisito Obrigatório
                </span>
              )}
            </div>

            <p className="text-[11px] text-slate-500 mb-3">
              Anexe o relatório completo assinado, ofício formal ou balanço em formato digital PDF (Limite máximo: 15 MB).
            </p>

            {pdfFile ? (
              <div className="p-3 bg-white border border-emerald-200 rounded-xl flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{pdfFile.nome}</p>
                    <p className="text-[10px] text-slate-500 font-mono">Tamanho: {pdfFile.tamanho} • Formato PDF</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={pdfFile.dataUrl}
                    download={pdfFile.nome}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Baixar para conferir"
                  >
                    <FileDown className="w-3.5 h-3.5 text-slate-600" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setPdfFile(null)}
                    className="p-1.5 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    title="Remover anexo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label className="w-full py-4 px-4 bg-white border border-slate-300 rounded-xl text-xs font-bold text-[#1054A3] flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-blue-50/50 hover:border-[#1054A3] transition-all group">
                  <div className="w-10 h-10 rounded-full bg-blue-50 group-hover:bg-blue-100 text-[#1054A3] flex items-center justify-center transition-colors">
                    <Upload className="w-5 h-5" />
                  </div>
                  <span className="text-slate-800">Clique para selecionar ou arraste o ficheiro PDF</span>
                  <span className="text-[10px] text-slate-400 font-normal">Apenas ficheiros .PDF (até 15 MB)</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {pdfError && (
              <p className="text-xs text-rose-600 font-bold mt-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{pdfError}</span>
              </p>
            )}
          </div>

          {/* CAIXA DE MENSAGEM / COMENTÁRIO (OPCIONAL) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-black uppercase text-slate-700">
                Caixa de Mensagem / Resumo Executivo
              </label>
              <span className="text-[10px] text-slate-400 font-bold uppercase">(Opcional)</span>
            </div>
            <textarea
              rows={4}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              placeholder="Escreva comentários adicionais, resumo executivo, observações sobre o expediente ou notas de urgência para o Diretor Municipal... (opcional)"
              className="w-full text-xs p-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-600 focus:bg-white resize-none"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Este texto será apresentado diretamente na listagem e na ficha de despacho da Direção Municipal.
            </p>
          </div>

          {/* Rodapé / Botões de Ação */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !pdfFile}
              className="px-5 py-2.5 bg-[#1054A3] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wide rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-all"
            >
              <Send className="w-3.5 h-3.5 text-amber-300" />
              <span>{isSubmitting ? 'A Enviar...' : 'Submeter Comunicado com PDF'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
