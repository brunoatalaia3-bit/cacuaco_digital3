import React, { useState, useEffect } from 'react';
import { 
  FileText, FileDown, Eye, CheckCircle2, Clock, AlertTriangle, Search, 
  Filter, Building2, User, Send, ChevronRight, MessageSquare, Download,
  Check, RefreshCw, X, ShieldCheck
} from 'lucide-react';
import { ComunicadoInstitucional } from '../../types';
import { 
  getStoredComunicadosInstitucionais, 
  despacharComunicadoInstitucional,
  saveStoredComunicadosInstitucionais 
} from '../../data/municipalStore';
import { ModalEnviarComunicado } from './ModalEnviarComunicado';
import { 
  descarregarSomenteFichaOficial,
  descarregarAnexosEnviados,
  converterComunicadoParaPdfOptions,
  obterAnexosEnviadosComunicado
} from '../../utils/pdfDocumentGenerator';

interface AdminComunicadosDirecaoProps {
  direcaoFiltroId?: string; // e.g. 'educacao', 'saude', etc. Se omitido, permite todas
  direcaoNome?: string;
  onShowFeedback?: (msg: string) => void;
  userRole?: string;
  userEmail?: string;
  userNome?: string;
}

export const AdminComunicadosDirecao: React.FC<AdminComunicadosDirecaoProps> = ({
  direcaoFiltroId,
  direcaoNome = 'Direção Municipal',
  onShowFeedback,
  userRole,
  userEmail,
  userNome = 'Diretor Municipal'
}) => {
  const [comunicados, setComunicados] = useState<ComunicadoInstitucional[]>([]);
  const [termoPesquisa, setTermoPesquisa] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'Recebido' | 'Em Análise' | 'Despachado'>('todos');
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');
  
  // Modal de Envio
  const [showModalEnviar, setShowModalEnviar] = useState(false);

  // Modal de Visualização & Despacho
  const [selectedComunicado, setSelectedComunicado] = useState<ComunicadoInstitucional | null>(null);
  const [despachoTexto, setDespachoTexto] = useState('');
  const [despachoStatus, setDespachoStatus] = useState<'Em Análise' | 'Despachado'>('Despachado');

  const loadData = () => {
    const list = getStoredComunicadosInstitucionais();
    setComunicados(list);
  };

  useEffect(() => {
    loadData();
    window.addEventListener('cacuaco_comunicados_changed', loadData);
    return () => window.removeEventListener('cacuaco_comunicados_changed', loadData);
  }, []);

  // Filtragem
  const comunicadosFiltrados = comunicados.filter(item => {
    // Filtro por Direção específica se passado
    if (direcaoFiltroId && direcaoFiltroId !== 'todas' && item.direcaoDestinoId !== direcaoFiltroId) {
      return false;
    }

    if (filtroStatus !== 'todos' && item.status !== filtroStatus) {
      return false;
    }

    if (filtroTipo !== 'todos' && item.tipoComunicado !== filtroTipo) {
      return false;
    }

    if (termoPesquisa.trim()) {
      const q = termoPesquisa.toLowerCase();
      const nOficio = (item.protocolo || item.numeroOficio || '').toLowerCase();
      const matchProtocolo = nOficio.includes(q);
      const matchInst = item.instituicaoOrigemNome.toLowerCase().includes(q);
      const matchAssunto = item.assunto.toLowerCase().includes(q);
      const matchRemetente = item.remetenteNome.toLowerCase().includes(q);
      const matchPdf = item.documentoPdf.nome.toLowerCase().includes(q);
      return matchProtocolo || matchInst || matchAssunto || matchRemetente || matchPdf;
    }

    return true;
  });

  // Estatísticas
  const total = comunicadosFiltrados.length;
  const recebidosQtd = comunicadosFiltrados.filter(c => c.status === 'Recebido').length;
  const emAnaliseQtd = comunicadosFiltrados.filter(c => c.status === 'Em Análise').length;
  const despachadosQtd = comunicadosFiltrados.filter(c => c.status === 'Despachado').length;

  const handleOpenDespachoModal = (c: ComunicadoInstitucional) => {
    setSelectedComunicado(c);
    setDespachoTexto(c.despachoOficial?.despachoTexto || '');
    setDespachoStatus(c.status === 'Recebido' ? 'Em Análise' : (c.status as any));
  };

  const handleSalvarDespacho = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComunicado) return;

    if (!despachoTexto.trim()) {
      alert('Por favor introduza o parecer/despacho oficial da Direção Municipal.');
      return;
    }

    despacharComunicadoInstitucional(
      selectedComunicado.id,
      despachoTexto.trim(),
      userNome,
      despachoStatus,
      userRole || 'Diretor Municipal'
    );

    if (onShowFeedback) {
      onShowFeedback(`Despacho oficial registado com sucesso para o ofício ${selectedComunicado.protocolo || selectedComunicado.numeroOficio}!`);
    }

    setSelectedComunicado(null);
  };

  const handleDownloadFichaOficialComunicado = (item: ComunicadoInstitucional) => {
    const num = item.protocolo || item.numeroOficio || item.id;
    const pdfOpts = converterComunicadoParaPdfOptions(item, direcaoNome);
    const fileName = `Ficha_Oficial_${num.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    descarregarSomenteFichaOficial(pdfOpts, fileName);
    if (onShowFeedback) {
      onShowFeedback(`A descarregar Ficha Oficial ${fileName}...`);
    }
  };

  const handleDownloadPdfAnexoComunicado = async (item: ComunicadoInstitucional) => {
    const anexos = obterAnexosEnviadosComunicado(item);
    if (anexos.length === 0 && item.documentoPdf) {
      anexos.push(item.documentoPdf);
    }
    if (anexos.length === 0) {
      onShowFeedback?.('Nenhum documento anexo disponível neste comunicado.');
      return;
    }

    const res = await descarregarAnexosEnviados(anexos);
    if (res.baixados > 0) {
      onShowFeedback?.(`A descarregar documento anexado: ${res.nomes.join(', ')}...`);
    } else {
      onShowFeedback?.(`Aviso: o documento "${anexos[0]?.nome || 'anexo'}" não possui conteúdo disponível nesta sessão.`);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Banner / Cabeçalho Superior da Aba */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-red-100 text-red-700 rounded-xl shadow-xs shrink-0">
              <FileDown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-900">
                  Comunicados e Relatórios das Instituições
                </h2>
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  {direcaoNome}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Visualização, consulta e download obrigatório de relatórios e ofícios em formato PDF enviados pelos Gestores Institucionais.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowModalEnviar(true)}
              className="px-4 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer transition-all shrink-0"
            >
              <Send className="w-4 h-4 text-amber-400" />
              <span>Submeter Novo Comunicado</span>
            </button>

            <button
              onClick={loadData}
              className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              title="Atualizar lista"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Métricas Rápidas */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-100">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">Total Recebidos</span>
            <span className="text-xl font-black text-slate-900">{total}</span>
          </div>

          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 block">Aguardando Análise</span>
            <span className="text-xl font-black text-amber-800">{recebidosQtd}</span>
          </div>

          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 block">Em Análise Técnica</span>
            <span className="text-xl font-black text-blue-800">{emAnaliseQtd}</span>
          </div>

          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 block">Despachados Oficialmente</span>
            <span className="text-xl font-black text-emerald-800">{despachadosQtd}</span>
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Pesquisa */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <input
            type="text"
            value={termoPesquisa}
            onChange={(e) => setTermoPesquisa(e.target.value)}
            placeholder="Pesquisar por protocolo, escola, gestor, assunto..."
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Filtro de Status */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {(['todos', 'Recebido', 'Em Análise', 'Despachado'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFiltroStatus(st)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  filtroStatus === st 
                    ? 'bg-white text-slate-900 shadow-xs' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'todos' ? 'Todos' : st}
              </button>
            ))}
          </div>

          {/* Filtro de Tipo de Expediente */}
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="text-xs p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-pointer"
          >
            <option value="todos">Todos os Tipos de Documento</option>
            <option value="Relatório Periódico">Relatórios Periódicos</option>
            <option value="Ofício de Solicitação">Ofícios de Solicitação</option>
            <option value="Comunicação Técnica">Comunicações Técnicas</option>
            <option value="Balanço de Efetividade">Balanços de Efetividade</option>
            <option value="Prestação de Contas">Prestações de Contas</option>
            <option value="Outro">Outros</option>
          </select>
        </div>
      </div>

      {/* Lista / Tabela de Comunicados Recebidos */}
      {comunicadosFiltrados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
            Nenhum comunicado encontrado
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Não existem relatórios ou ofícios recebidos correspondentes aos filtros aplicados para a Direção Municipal.
          </p>
          <button
            onClick={() => { setTermoPesquisa(''); setFiltroStatus('todos'); setFiltroTipo('todos'); }}
            className="mt-4 px-4 py-2 bg-blue-50 text-[#1054A3] text-xs font-bold rounded-xl hover:bg-blue-100 transition-colors cursor-pointer"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {comunicadosFiltrados.map((item) => (
            <div 
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-blue-300 transition-all space-y-3"
            >
              {/* Linha 1: Metadados, Protocolo, Status e Data */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-black text-blue-950 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                    {item.protocolo || item.numeroOficio}
                  </span>
                  
                  <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                    {item.tipoComunicado}
                  </span>

                  <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg flex items-center gap-1 ${
                    item.status === 'Despachado' 
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                      : item.status === 'Em Análise'
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}>
                    {item.status === 'Despachado' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    <span>{item.status}</span>
                  </span>
                </div>

                <div className="text-right text-[11px] text-slate-500 font-medium">
                  Enviado em <span className="font-bold text-slate-700">{item.dataEnvio}</span>{item.horaEnvio && <> às <span className="font-bold text-slate-700">{item.horaEnvio}</span></>}
                </div>
              </div>

              {/* Linha 2: Remetente e Assunto */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                {/* Remetente */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#1054A3] shrink-0" />
                    <span className="text-xs font-black text-slate-900 truncate">
                      {item.instituicaoOrigemNome}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 pl-6 flex items-center gap-1.5">
                    <User className="w-3 h-3 text-slate-400" />
                    <span>{item.remetenteNome} • <strong className="font-medium text-slate-500">{item.remetenteCargo}</strong></span>
                  </div>
                  {item.remetenteTelefone && (
                    <div className="text-[10px] text-slate-500 pl-6 font-mono">
                      Tel: {item.remetenteTelefone}
                    </div>
                  )}
                </div>

                {/* Assunto & Mensagem */}
                <div className="md:col-span-2 space-y-1.5">
                  <h4 className="text-xs font-black text-slate-900 leading-snug">
                    {item.assunto}
                  </h4>
                  
                  {item.mensagem ? (
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                      <MessageSquare className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <div className="italic text-slate-600">
                        "{item.mensagem}"
                      </div>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">Sem comentário adicional anexado.</span>
                  )}
                </div>
              </div>

              {/* Linha 3: Anexo PDF (DESTAQUE E DOWNLOAD OBRIGATÓRIO) & Ações */}
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 p-3 rounded-xl">
                
                {/* Bloco de Ficheiro PDF */}
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0 border border-red-200">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900 truncate">
                        {item.documentoPdf.nome}
                      </span>
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 uppercase font-mono">
                        PDF • {item.documentoPdf.tamanho}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Documento oficial digital com validade administrativa municipal
                    </p>
                  </div>
                </div>

                {/* Botões de Ação: Ficha Oficial, Download PDF Anexo e Despacho */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleDownloadFichaOficialComunicado(item)}
                    className="px-3.5 py-2 bg-[#1054A3] hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Descarregar Ficha Oficial timbrada em PDF"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Ficha Oficial</span>
                  </button>

                  {item.documentoPdf && (
                    <button
                      type="button"
                      onClick={() => handleDownloadPdfAnexoComunicado(item)}
                      className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                      title={`Descarregar ${item.documentoPdf.nome}`}
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Baixar PDF</span>
                    </button>
                  )}

                  {/* Botão de Análise / Despacho */}
                  <button
                    onClick={() => handleOpenDespachoModal(item)}
                    className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#1054A3]" />
                    <span>{item.despachoOficial ? 'Ver Despacho' : 'Emitir Despacho'}</span>
                  </button>
                </div>
              </div>

              {/* Despacho Oficial Registado (se houver) */}
              {item.despachoOficial && (
                <div className="mt-2 p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between text-emerald-900 font-bold">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Despacho Oficial da Direção Municipal</span>
                    </span>
                    <span className="text-[10px] text-emerald-700 font-mono">
                      {item.despachoOficial.dataDespacho || item.despachoOficial.data}
                    </span>
                  </div>
                  <p className="text-slate-800 italic pl-5">
                    "{item.despachoOficial.despachoTexto || item.despachoOficial.texto}"
                  </p>
                  <p className="text-[10px] text-emerald-800 pl-5 font-medium">
                    Despachado por: <strong>{item.despachoOficial.despachadoPor || item.despachoOficial.responsavel}</strong>{item.despachoOficial.cargoDespachante ? ` (${item.despachoOficial.cargoDespachante})` : ''}
                  </p>
                </div>
              )}

            </div>
          ))}
        </div>
      )}

      {/* Modal de Enviar Comunicado (Instituição -> Direção) */}
      <ModalEnviarComunicado
        isOpen={showModalEnviar}
        onClose={() => setShowModalEnviar(false)}
        defaultDirecaoId={direcaoFiltroId || 'educacao'}
        userNome={userNome}
        userEmail={userEmail}
        onSuccess={(comunicado) => {
          loadData();
          if (onShowFeedback) {
            onShowFeedback(`Comunicado ${comunicado.protocolo || comunicado.numeroOficio} enviado com sucesso à ${comunicado.direcaoDestinoNome}!`);
          }
        }}
      />

      {/* Modal de Visualização & Despacho Oficial da Direção */}
      {selectedComunicado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            
            <div className="px-6 py-4 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-black uppercase">
                    Despacho Administrativo Municipal
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Protocolo: {selectedComunicado.protocolo || selectedComunicado.numeroOficio} • {selectedComunicado.instituicaoOrigemNome}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedComunicado(null)}
                className="p-1 text-white/70 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarDespacho} className="p-6 space-y-4">
              
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500 uppercase">Assunto:</span>
                  <span className="font-black text-slate-900">{selectedComunicado.assunto}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500 uppercase">Remetente:</span>
                  <span className="text-slate-800">{selectedComunicado.remetenteNome} ({selectedComunicado.remetenteCargo})</span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200">
                  <span className="font-bold text-slate-500 uppercase">Ficheiro PDF Anexo:</span>
                  <a
                    href={selectedComunicado.documentoPdf.dataUrl}
                    download={selectedComunicado.documentoPdf.nome}
                    className="inline-flex items-center gap-1 font-bold text-red-600 hover:underline"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{selectedComunicado.documentoPdf.nome} ({selectedComunicado.documentoPdf.tamanho})</span>
                  </a>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-slate-700 mb-1">
                  Estado do Trâmite na Direção *
                </label>
                <select
                  value={despachoStatus}
                  onChange={(e) => setDespachoStatus(e.target.value as any)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                >
                  <option value="Em Análise">Em Análise Técnica / Triagem</option>
                  <option value="Despachado">Despachado Oficialmente (Favorável/Concluído)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-slate-700 mb-1">
                  Parecer / Despacho do Diretor Municipal *
                </label>
                <textarea
                  rows={5}
                  value={despachoTexto}
                  onChange={(e) => setDespachoTexto(e.target.value)}
                  placeholder="Insira o parecer oficial, notas de deferimento, orientações de cumprimento ou encaminhamento para a instituição remetente..."
                  className="w-full text-xs p-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:bg-white resize-none"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedComunicado(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-black uppercase rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Check className="w-4 h-4 text-amber-300" />
                  <span>Gravar Despacho Oficial</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
