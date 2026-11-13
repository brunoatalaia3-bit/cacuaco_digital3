import React, { useState, useMemo } from 'react';
import { 
  Building2, GraduationCap, HeartPulse, Truck, Store, 
  FileText, Search, ArrowLeft, Phone, Mail, MapPin, 
  Download, Layers, Shield, Wrench, Sprout, Scale, Users2,
  ChevronRight, ExternalLink
} from 'lucide-react';
import { DIRECOES_MUNICIPAIS_DATA, DirecaoCompletaData, DocumentoDirecaoItem } from '../../data/direcoesData';
import { getStoredSchools, getStoredHealthFacilities, getStoredInstituicoes, getStoredComunicadosInstitucionais } from '../../data/municipalStore';
import { 
  descarregarPdfUnificado, 
  converterComunicadoParaPdfOptions, 
  extrairAnexosComunicado,
  PdfDocumentOptions
} from '../../utils/pdfDocumentGenerator';

interface AdminDirecoesExecutivasProps {
  onNavigateToTab?: (tab: string, subTab?: string) => void;
  onShowFeedback?: (msg: string) => void;
}

// Organização dos 4 grandes âmbitos municipais por Sigla de Direção
const AMBITOS_MUNICIPAIS = [
  {
    id: 'social_humano',
    titulo: 'Âmbito Social, Saúde & Capital Humano',
    descricao: 'Educação, saúde pública, assistência comunitária e juventude de Cacuaco.',
    direcaoSiglas: ['DME', 'DMS', 'DMASCTJD']
  },
  {
    id: 'infraestrutura_ambiente',
    titulo: 'Âmbito de Território, Obras & Gestão Ambiental',
    descricao: 'Infraestruturas públicas, ordenamento urbano, saneamento e sustentabilidade.',
    direcaoSiglas: ['DMITAHSEU', 'DMEA']
  },
  {
    id: 'economia_producao',
    titulo: 'Âmbito de Fomento Económico, Mercados & Pescas',
    descricao: 'Desenvolvimento comercial, redes de mercados, cooperativas agrícolas e cais de pesca.',
    direcaoSiglas: ['DMPDEI', 'DMAPP']
  },
  {
    id: 'mobilidade_regulacao',
    titulo: 'Âmbito de Mobilidade, Fiscalização & Apoio Institucional',
    descricao: 'Trânsito e transportes, segurança e postura urbana, contencioso e regulação.',
    direcaoSiglas: ['DMTTM', 'DMF']
  }
];

export const AdminDirecoesExecutivas: React.FC<AdminDirecoesExecutivasProps> = ({
  onNavigateToTab,
  onShowFeedback
}) => {
  const [selectedDirecaoId, setSelectedDirecaoId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSubView, setActiveSubView] = useState<'unidades' | 'documentos'>('unidades');
  const [filterTipo, setFilterTipo] = useState<string>('todos');

  // Dados centrais
  const schools = useMemo(() => getStoredSchools(), []);
  const healthFacilities = useMemo(() => getStoredHealthFacilities(), []);
  const institutions = useMemo(() => getStoredInstituicoes(), []);
  const comunicados = useMemo(() => getStoredComunicadosInstitucionais(), []);

  // Direção selecionada
  const selectedDirecao = useMemo(() => {
    if (!selectedDirecaoId) return null;
    return DIRECOES_MUNICIPAIS_DATA.find(d => d.id === selectedDirecaoId || d.sigla === selectedDirecaoId) || null;
  }, [selectedDirecaoId]);

  // Documentos consolidados da Direção selecionada
  const documentosDirecao = useMemo(() => {
    if (!selectedDirecao) return [];
    const baseDocs = selectedDirecao.documentos || [];
    
    // Adicionar também comunicados/ofícios oficiais que tenham como destino ou origem esta direção
    const relatedComunicados = comunicados.filter(c => 
      c.direcaoDestinoId === selectedDirecao.id || 
      c.direcaoOrigemId === selectedDirecao.id ||
      (c.remetenteNome && c.remetenteNome.toLowerCase().includes(selectedDirecao.nome.toLowerCase()))
    );

    const mappedComs: DocumentoDirecaoItem[] = relatedComunicados.map(c => ({
      id: `com-${c.id}`,
      titulo: c.assunto,
      categoria: (c.tipoComunicado?.includes('Relatório') ? 'Relatório' : c.tipoComunicado?.includes('Despacho') ? 'Despacho' : 'Ofício') as any,
      autor: c.remetenteNome || selectedDirecao.director,
      dataEmissao: c.dataEnvio || '2026-10-15',
      estado: 'Publicado',
      versao: '1.0',
      visibilidade: 'interno',
      caminhoFicheiro: c.documentoPdf?.nome || 'documento_oficial.pdf'
    }));

    return [...baseDocs, ...mappedComs];
  }, [selectedDirecao, comunicados]);

  // Download oficial unificado (Ficha Oficial com Insígnia + Anexo se existir)
  const handleDownloadDoc = async (doc: DocumentoDirecaoItem) => {
    const cleanTitle = doc.titulo.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
    const fileName = `${doc.categoria}_${cleanTitle}.pdf`;

    if (doc.id.startsWith('com-')) {
      const comId = doc.id.replace(/^com-/, '');
      const com = comunicados.find(c => c.id === comId);
      if (com) {
        const opts = converterComunicadoParaPdfOptions(com, selectedDirecao?.nome || 'Direção Municipal');
        const anexos = extrairAnexosComunicado(com);
        await descarregarPdfUnificado(opts, anexos, fileName);
        if (onShowFeedback) {
          onShowFeedback(`Documento oficial "${doc.titulo}" descarregado.`);
        }
        return;
      }
    }

    const opts: PdfDocumentOptions = {
      titulo: `FICHA OFICIAL DE ${(doc.categoria || 'DOCUMENTO').toUpperCase()}`,
      subtitulo: selectedDirecao ? `${selectedDirecao.nome} (${selectedDirecao.sigla})` : 'Direção Municipal de Cacuaco',
      numeroProtocolo: `DOC-${doc.id.toUpperCase()}`,
      cidadaoNome: doc.autor || selectedDirecao?.director || 'Direção Municipal',
      cidadaoTelefone: selectedDirecao?.directorTelefone || '+244 923 000 000',
      cidadaoEmail: selectedDirecao?.directorEmail,
      distrito: 'Cacuaco',
      bairro: selectedDirecao?.localizacao || 'Vila Sede',
      assunto: doc.titulo,
      mensagem: `Documento oficial (${doc.categoria}) emitido no âmbito da ${selectedDirecao?.nome || 'Administração Municipal de Cacuaco'}. Ficheiro de referência: ${doc.caminhoFicheiro || fileName}. Versão: ${doc.versao || '1.0'}.`,
      dataSubmissao: doc.dataEmissao || new Date().toLocaleDateString('pt-PT'),
      setorResponsavel: selectedDirecao?.nome || 'Administração Municipal de Cacuaco',
      status: doc.estado || 'Publicado'
    };

    await descarregarPdfUnificado(opts, [], fileName);
    if (onShowFeedback) {
      onShowFeedback(`Documento oficial "${doc.titulo}" descarregado.`);
    }
  };

  // Filtragem de Direções na lista geral
  const direcoesFiltradas = useMemo(() => {
    return DIRECOES_MUNICIPAIS_DATA.filter(d => 
      d.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.director.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.sigla.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.localizacao.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  // Se uma direção estiver selecionada, renderiza o ambiente aprofundado dela
  if (selectedDirecao) {
    const isEducacao = selectedDirecao.sigla === 'DME' || selectedDirecao.id === 'dme';
    const isSaude = selectedDirecao.sigla === 'DMS' || selectedDirecao.id === 'dms';

    return (
      <div className="space-y-5 animate-in fade-in duration-150">
        
        {/* Barra Superior de Retorno & Cabeçalho da Direção */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <button
              onClick={() => setSelectedDirecaoId(null)}
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-[#1054A3] transition-colors cursor-pointer self-start"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar ao Quadro de Direções</span>
            </button>

            <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200 self-start sm:self-auto">
              Supervisão do Administrador Municipal • Consulta Oficial
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#1054A3] text-white flex items-center justify-center font-black text-xs shrink-0">
                  {selectedDirecao.sigla}
                </span>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                  {selectedDirecao.nome}
                </h1>
              </div>
              <p className="text-xs text-slate-600 max-w-2xl leading-relaxed mt-1">
                {selectedDirecao.descricaoPublica || selectedDirecao.descricaoInterna}
              </p>
            </div>

            {/* Ficha do Diretor Titular */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 min-w-[260px] space-y-1.5 shrink-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Diretor Municipal Titular
              </span>
              <p className="text-xs font-bold text-slate-900">{selectedDirecao.director}</p>
              <p className="text-[11px] text-[#1054A3] font-semibold">{selectedDirecao.directorCargo}</p>
              
              <div className="pt-1.5 border-t border-slate-200/80 space-y-1 text-[11px] text-slate-600">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{selectedDirecao.localizacao}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{selectedDirecao.directorTelefone}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="font-mono text-slate-700">{selectedDirecao.directorEmail}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Abas Internas da Direção: 1. Unidades / Escolas / Hospitais | 2. Documentos & Relatórios */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <button
              onClick={() => setActiveSubView('unidades')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSubView === 'unidades'
                  ? 'bg-[#1054A3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>
                {isEducacao ? `Escolas & Rede de Ensino (${schools.length})` :
                 isSaude ? `Hospitais & Centros de Saúde (${healthFacilities.length})` :
                 selectedDirecao.sigla === 'DMPDEI' ? 'Mercados & Atividade Comercial' :
                 selectedDirecao.sigla === 'DMTTM' ? 'Rotas & Frotas de Mobilidade' :
                 selectedDirecao.sigla === 'DMITAHSEU' ? 'Obras & Infraestruturas Públicas' :
                 selectedDirecao.sigla === 'DMF' ? 'Zonas & Postos de Fiscalização' :
                 selectedDirecao.sigla === 'DMEA' ? 'Setores de Saneamento & Resíduos' :
                 selectedDirecao.sigla === 'DMAPP' ? 'Polos Agrícolas & Pesca' :
                 'Unidades & Estrutura Operacional'}
              </span>
            </button>

            <button
              onClick={() => setActiveSubView('documentos')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSubView === 'documentos'
                  ? 'bg-[#1054A3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Documentos & Relatórios Oficiais ({documentosDirecao.length})</span>
            </button>
          </div>
        </div>

        {/* SUB-VIEW 1: UNIDADES / ESCOLAS / HOSPITAIS DA DIREÇÃO */}
        {activeSubView === 'unidades' && (
          <div className="space-y-4">
            
            {/* CASO: EDUCAÇÃO (Lista exaustiva das Escolas de Cacuaco) */}
            {isEducacao && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Rede Escolar de Cacuaco ({schools.length} Instituições Registadas)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Relação de escolas públicas, comparticipadas e privadas sob jurisdição da DME.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={filterTipo}
                      onChange={(e) => setFilterTipo(e.target.value)}
                      className="text-xs px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-700 font-medium focus:outline-none focus:border-[#1054A3]"
                    >
                      <option value="todos">Todos os Tipos de Gestão</option>
                      <option value="publica">Pública</option>
                      <option value="comparticipada">Comparticipada</option>
                      <option value="privada">Privada</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {schools
                    .filter(s => filterTipo === 'todos' || s.tipo_gestao === filterTipo)
                    .map(school => (
                      <div key={school.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                              {school.nome}
                            </p>
                            <p className="text-[10px] text-slate-500 capitalize mt-0.5">
                              {school.tipo_gestao} • Ensino {school.nivel_ensino || 'Regular'}
                            </p>
                          </div>
                          <GraduationCap className="w-4 h-4 text-[#1054A3] shrink-0" />
                        </div>

                        <div className="p-2 bg-slate-50 rounded-lg text-[11px] space-y-1 text-slate-600">
                          <p className="truncate">
                            <strong className="text-slate-800">Localização:</strong> {school.localizacao?.distrito || school.localizacao?.bairro || 'Cacuaco'}
                          </p>
                          <p className="truncate">
                            <strong className="text-slate-800">Capacidade:</strong> {school.estatisticas?.alunos_qtd ? `${school.estatisticas.alunos_qtd} alunos` : 'N/D'} • {school.estatisticas?.salas_qtd ? `${school.estatisticas.salas_qtd} salas` : 'N/D'}
                          </p>
                          {school.contactos?.telefone && (
                            <p className="truncate">
                              <strong className="text-slate-800">Contacto:</strong> {school.contactos.telefone}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* CASO: SAÚDE (Lista de Hospitais e Centros) */}
            {isSaude && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Rede Sanitária Municipal ({healthFacilities.length} Unidades)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Hospitais, centros materno-infantis e postos de saúde sob acompanhamento da DMS.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {healthFacilities.map(health => (
                    <div key={health.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                            {health.name}
                          </p>
                          <p className="text-[10px] text-slate-500 capitalize mt-0.5">
                            {health.type || 'Unidade Hospitalar'} • {health.location?.district || health.location?.neighborhood || 'Cacuaco'}
                          </p>
                        </div>
                        <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
                      </div>

                      <div className="p-2 bg-slate-50 rounded-lg text-[11px] space-y-1 text-slate-600">
                        <p className="truncate">
                          <strong className="text-slate-800">Responsável:</strong> {health.directorNome || 'Direção Clínica Local'}
                        </p>
                        <p className="truncate">
                          <strong className="text-slate-800">Capacidade:</strong> {health.statistics?.bedsCount || 25} Camas Hospitalares
                        </p>
                        <p className="truncate">
                          <strong className="text-slate-800">Atendimento:</strong> {health.contacts?.hours || 'Permanente 24h'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CASO: OUTRAS DIREÇÕES (Infraestruturas, Economia, Transportes, etc.) */}
            {!isEducacao && !isSaude && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Estrutura & Unidades Operacionais
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Polos, projetos e setores de intervenção da {selectedDirecao.nome}.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(selectedDirecao.unidadesGenericas && selectedDirecao.unidadesGenericas.length > 0) ? (
                    selectedDirecao.unidadesGenericas.map(inst => (
                      <div key={inst.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2 shadow-2xs">
                        <p className="text-xs font-bold text-slate-900">{inst.nome}</p>
                        <p className="text-[11px] text-slate-600">{inst.categoria} • {inst.distrito}</p>
                        <div className="p-2 bg-slate-50 rounded-lg text-[11px] text-slate-600">
                          <p><strong>Responsável:</strong> {inst.responsavel || inst.director?.nome || 'Gabinete Municipal'}</p>
                          <p><strong>Detalhes:</strong> {inst.detalhes || inst.capacidadeOuTamanho || 'Operacional'}</p>
                        </div>
                      </div>
                    ))
                  ) : (selectedDirecao.projetos && selectedDirecao.projetos.length > 0) ? (
                    selectedDirecao.projetos.map(proj => (
                      <div key={proj.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2 shadow-2xs">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 leading-snug">{proj.nome}</p>
                          <span className="text-[10px] font-bold text-slate-600 px-1.5 py-0.5 bg-slate-100 rounded">
                            {proj.percentualExecucao}%
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">{proj.descricao}</p>
                        <div className="p-2 bg-slate-50 rounded-lg text-[11px] text-slate-600 space-y-0.5">
                          <p><strong>Responsável:</strong> {proj.responsavel}</p>
                          <p><strong>Estado:</strong> {proj.estado}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full bg-white border border-slate-200 rounded-xl p-6 text-center text-slate-500">
                      <p className="text-xs font-medium">As unidades e projetos desta direção são geridos diretamente pelo Gabinete Central.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-VIEW 2: DOCUMENTOS & RELATÓRIOS OFICIAIS DA DIREÇÃO */}
        {activeSubView === 'documentos' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#1054A3]" />
                  <span>Documentos & Relatórios Oficiais da {selectedDirecao.nome}</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Arquivo de relatórios de governação, ofícios, despachos e pareceres técnicos desta Direção.
                </p>
              </div>

              {onNavigateToTab && (
                <button
                  onClick={() => onNavigateToTab('servicos', 'comunicados_direcao')}
                  className="text-xs font-bold text-[#1054A3] hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                >
                  <span>Ver Todos os Protocolos</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {documentosDirecao.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Nenhum documento registado atualmente para esta Direção.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {documentosDirecao.map((doc, idx) => (
                  <div 
                    key={doc.id || idx}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 rounded-xl px-2.5 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200">
                          {doc.categoria}
                        </span>
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {doc.titulo}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Emitido por: {doc.autor} • Data: {doc.dataEmissao} • Versão {doc.versao}
                      </p>
                    </div>

                    <button
                      onClick={() => handleDownloadDoc(doc)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-[#1054A3] hover:text-white text-slate-700 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descarregar PDF</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // LISTA GERAL DE DIREÇÕES ORGANIZADAS POR ÂMBITO
  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      
      {/* Cabeçalho da Aba */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#1054A3]" />
            <span>Direções Municipais de Cacuaco</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Organização setorial por âmbitos de governação, titulares e respetivas instituições tuteladas.
          </p>
        </div>

        <div className="relative sm:w-72">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar por Direção ou Diretor..."
            className="w-full text-xs pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#1054A3] focus:bg-white"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* Âmbitos Municipais Estruturados */}
      <div className="space-y-6">
        {AMBITOS_MUNICIPAIS.map(ambito => {
          const direcoesDesteAmbito = direcoesFiltradas.filter(d => ambito.direcaoSiglas.includes(d.sigla));
          if (direcoesDesteAmbito.length === 0 && searchQuery) return null;

          return (
            <div key={ambito.id} className="space-y-3">
              <div className="border-b border-slate-200 pb-1.5">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  {ambito.titulo}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {ambito.descricao}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {direcoesDesteAmbito.map(d => {
                  let subtexto = 'Órgão de execução municipal';
                  if (d.sigla === 'DME') subtexto = `${schools.length} Escolas Registadas`;
                  else if (d.sigla === 'DMS') subtexto = `${healthFacilities.length} Hospitais e Centros`;
                  else if (d.sigla === 'DMPDEI') subtexto = 'Mercados Municipais & Comércio';
                  else if (d.sigla === 'DMTTM') subtexto = 'Rotas e Frota Municipal';
                  else if (d.sigla === 'DMITAHSEU') subtexto = 'Obras & Requalificação Urbana';

                  return (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSelectedDirecaoId(d.id);
                        setActiveSubView('unidades');
                      }}
                      className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 hover:border-[#1054A3] transition-all cursor-pointer shadow-2xs flex flex-col justify-between group"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-[#1054A3] text-white flex items-center justify-center font-black text-xs shrink-0 group-hover:bg-[#0D4485]">
                              {d.sigla}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 leading-snug line-clamp-1 group-hover:text-[#1054A3] transition-colors">
                                {d.nome}
                              </p>
                              <span className="text-[10px] text-slate-500 block truncate">
                                {subtexto}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Titular */}
                        <div className="p-2.5 bg-slate-50 rounded-lg space-y-0.5 text-[11px]">
                          <span className="text-[9px] font-bold text-slate-400 uppercase block">
                            Diretor Municipal
                          </span>
                          <p className="font-bold text-slate-900 truncate">{d.director}</p>
                          <p className="text-[10px] text-[#1054A3] font-semibold truncate">{d.directorCargo}</p>
                        </div>

                        {/* Colocação */}
                        <div className="text-[11px] text-slate-600 flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{d.localizacao}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#1054A3] group-hover:underline">
                        <span>Aceder à Direção</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
