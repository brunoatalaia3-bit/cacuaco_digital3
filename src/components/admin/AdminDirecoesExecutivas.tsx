import React, { useState, useMemo, useEffect } from 'react';
import {
  Building2, GraduationCap, HeartPulse,
  FileText, Search, ArrowLeft, Phone, Mail, MapPin,
  Download, Layers, ChevronRight, ExternalLink,
  UserCheck, Users, X, Clock, ShieldCheck
} from 'lucide-react';
import {
  DIRECOES_MUNICIPAIS_DATA,
  DocumentoDirecaoItem,
  ESCOLAS_DETALHADAS_DATA,
  UNIDADES_SAUDE_DETALHADAS_DATA
} from '../../data/direcoesData';
import {
  Escola,
  getStoredSchools,
  getStoredHealthFacilities,
  getStoredComunicadosInstitucionais,
  getStoredUsers
} from '../../data/municipalStore';
import {
  DirecaoEntidade,
  getStoredDirecaoEntidades,
  DIRECAO_CONFIGS,
  getDefaultDirectorPhoto
} from '../../data/direcoesEntidadesData';
import { HealthFacility, UserAccountItem } from '../../types';
import { resolveDirecaoConfigKey } from '../../utils/rbac';
import {
  descarregarSomenteFichaOficial,
  descarregarAnexosEnviados,
  converterComunicadoParaPdfOptions,
  obterAnexosEnviadosComunicado,
  PdfDocumentOptions
} from '../../utils/pdfDocumentGenerator';

interface AdminDirecoesExecutivasProps {
  onNavigateToTab?: (tab: string, subTab?: string) => void;
  onShowFeedback?: (msg: string) => void;
}

interface LiderancaResolvida {
  nome: string;
  cargo: string;
  proprietario?: string;
  coordenadorConta?: UserAccountItem;
  foto?: string;
}

interface UnidadeDetalheModalData {
  titulo: string;
  subtitulo: string;
  status: string;
  tipoSetor: 'educacao' | 'saude' | 'outro';
  lideranca: LiderancaResolvida;
  distrito: string;
  bairro: string;
  rua?: string;
  telefone?: string;
  email?: string;
  horario?: string;
  metricas: { rotulo: string; valor: string | number }[];
  itens?: string[];
  itensTitulo?: string;
  infraestruturas?: string[];
  observacao?: string;
}

const GENERIC_LEADER_PLACEHOLDERS = new Set([
  'director da instituição',
  'diretor da instituição',
  'director da escola',
  'diretor clínico',
  'director clínico',
  'direção clínica local',
  'gabinete municipal',
  'coordenador',
  'a designar',
  'responsável'
]);

const isPlaceholderLeader = (val?: string): boolean => {
  if (!val) return true;
  return GENERIC_LEADER_PLACEHOLDERS.has(val.toLowerCase().trim());
};

const findLinkedCoordinatorUser = (
  users: UserAccountItem[],
  entityId?: string,
  entityName?: string
): UserAccountItem | undefined => {
  const idLow = (entityId || '').toLowerCase().trim();
  const nameLow = (entityName || '').toLowerCase().trim();
  if (!idLow && !nameLow) return undefined;

  return users.find(u => {
    if (u.status === 'Desativada' || u.status === 'Bloqueada' || u.status === 'Revogada') return false;
    const isCoordRole =
      u.nivel === 'coordenador_instituicao' ||
      (u.nivel as string) === 'gestor_instituicao' ||
      (u.nivel as string) === 'operador_institucional';
    if (!isCoordRole) return false;

    const idsMatch = Array.isArray(u.instituicoesIds) && u.instituicoesIds.some(uid => {
      const uidLow = (uid || '').toLowerCase().trim();
      return Boolean(uidLow && idLow && (uidLow === idLow || idLow.includes(uidLow) || uidLow.includes(idLow)));
    });
    if (idsMatch) return true;

    const desigLow = (u.instituicaoDesignada || '').toLowerCase().trim();
    if (desigLow && nameLow) {
      if (desigLow === nameLow || nameLow.includes(desigLow) || desigLow.includes(nameLow)) {
        return true;
      }
      // Correspondência por palavras-chave significativas (mínimo 4 caracteres)
      const tokens = desigLow.split(/[\s\-—()]+/).filter(t => t.length >= 4 && !['escola', 'colegio', 'colégio', 'instituto', 'centro', 'hospital', 'cacuaco', 'primaria', 'primária'].includes(t));
      if (tokens.length > 0 && tokens.some(tok => nameLow.includes(tok))) {
        return true;
      }
    }
    return false;
  });
};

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
  const [unitSearchQuery, setUnitSearchQuery] = useState('');
  const [activeSubView, setActiveSubView] = useState<'unidades' | 'documentos'>('unidades');
  const [filterTipo, setFilterTipo] = useState<string>('todos');
  const [selectedUnidadeDetalhe, setSelectedUnidadeDetalhe] = useState<UnidadeDetalheModalData | null>(null);

  // Dados centrais sincronizados com armazenamento e eventos em tempo real
  const [schools, setSchools] = useState<Escola[]>(() => getStoredSchools());
  const [healthFacilities, setHealthFacilities] = useState<HealthFacility[]>(() => getStoredHealthFacilities());
  const [comunicados, setComunicados] = useState(() => getStoredComunicadosInstitucionais());
  const [users, setUsers] = useState<UserAccountItem[]>(() => getStoredUsers());
  const [entidadesRefreshTick, setEntidadesRefreshTick] = useState(0);

  useEffect(() => {
    const refreshSchools = () => setSchools(getStoredSchools());
    const refreshHealth = () => setHealthFacilities(getStoredHealthFacilities());
    const refreshComunicados = () => setComunicados(getStoredComunicadosInstitucionais());
    const refreshUsers = () => setUsers(getStoredUsers());
    const refreshEntidades = () => setEntidadesRefreshTick(t => t + 1);

    const refreshInst = () => {
      setSchools(getStoredSchools());
      setHealthFacilities(getStoredHealthFacilities());
      setEntidadesRefreshTick(t => t + 1);
    };

    window.addEventListener('municipal_schools_changed', refreshSchools);
    window.addEventListener('municipal_health_changed', refreshHealth);
    window.addEventListener('municipal_instituicoes_changed', refreshInst);
    window.addEventListener('direcoes_entidades_changed', refreshEntidades);
    window.addEventListener('cacuaco_comunicados_changed', refreshComunicados);
    window.addEventListener('cacuaco_users_changed', refreshUsers);

    return () => {
      window.removeEventListener('municipal_schools_changed', refreshSchools);
      window.removeEventListener('municipal_health_changed', refreshHealth);
      window.removeEventListener('municipal_instituicoes_changed', refreshInst);
      window.removeEventListener('direcoes_entidades_changed', refreshEntidades);
      window.removeEventListener('cacuaco_comunicados_changed', refreshComunicados);
      window.removeEventListener('cacuaco_users_changed', refreshUsers);
    };
  }, []);

  // Resolutor unificado de liderança (Diretor, Dono / Promotor ou Coordenador)
  const resolveSchoolLideranca = (school: Escola): LiderancaResolvida => {
    const coordConta = findLinkedCoordinatorUser(users, school.id, school.nome);
    const det = ESCOLAS_DETALHADAS_DATA.find(
      d => d.id === school.id || d.nome.toLowerCase().trim() === school.nome.toLowerCase().trim()
    );

    const candidatosNome = [
      school.director?.nome,
      school.responsavelNome,
      school.coordenadores?.[0]?.nome,
      det?.diretor?.nome,
      coordConta?.nome
    ];
    const nome = candidatosNome.find(n => !isPlaceholderLeader(n)) || coordConta?.nome || 'Diretor a Designar';

    const rawCargo =
      (!isPlaceholderLeader(school.director?.nome) && school.director?.cargo) ||
      school.responsavelCargo ||
      school.coordenadores?.[0]?.cargo ||
      det?.diretor?.cargo ||
      (school.tipo_gestao === 'privada' ? 'Dono / Diretor Geral' : 'Director Geral');

    const foto =
      school.director?.fotoUrl ||
      school.director?.foto ||
      school.fotoUrl ||
      school.coordenadores?.[0]?.foto ||
      det?.diretor?.foto;

    return {
      nome,
      cargo: rawCargo,
      proprietario: school.proprietarioNome,
      coordenadorConta: coordConta,
      foto
    };
  };

  const resolveHealthLideranca = (health: HealthFacility): LiderancaResolvida => {
    const coordConta = findLinkedCoordinatorUser(users, health.id, health.name);
    const det = UNIDADES_SAUDE_DETALHADAS_DATA.find(
      d => d.id === health.id || d.nome.toLowerCase().trim() === health.name.toLowerCase().trim()
    );

    const candidatosNome = [
      health.directorNome,
      det?.responsavel?.nome,
      coordConta?.nome
    ];
    const nome = candidatosNome.find(n => !isPlaceholderLeader(n)) || coordConta?.nome || 'Direção Clínica Local';

    const cargo =
      (!isPlaceholderLeader(health.directorNome) && health.directorCargo) ||
      det?.responsavel?.cargo ||
      (health.type === 'privada' ? 'Dono / Director Clínico' : 'Director Clínico');

    return {
      nome,
      cargo,
      proprietario: health.proprietarioNome,
      coordenadorConta: coordConta,
      foto: health.foto_director_url
    };
  };

  const resolveEntidadeLideranca = (ent: DirecaoEntidade): LiderancaResolvida => {
    const coordConta = findLinkedCoordinatorUser(users, ent.id, ent.nome);
    const candidatosNome = [
      ent.director?.nome,
      ent.responsavelNome,
      coordConta?.nome
    ];
    const nome = candidatosNome.find(n => !isPlaceholderLeader(n)) || coordConta?.nome || 'Responsável a Designar';

    const cargo =
      ent.director?.cargo ||
      ent.responsavelCargo ||
      (ent.tipoGestao === 'privada' ? 'Dono / Responsável' : 'Responsável / Coordenador');

    return {
      nome,
      cargo,
      proprietario: ent.proprietarioNome,
      coordenadorConta: coordConta,
      foto: ent.director?.fotoUrl || ent.director?.foto || ent.responsavelFoto
    };
  };

  // Direção selecionada
  const selectedDirecao = useMemo(() => {
    if (!selectedDirecaoId) return null;
    return DIRECOES_MUNICIPAIS_DATA.find(d => d.id === selectedDirecaoId || d.sigla === selectedDirecaoId) || null;
  }, [selectedDirecaoId]);

  // Documentos consolidados da Direção selecionada
  const documentosDirecao = useMemo(() => {
    if (!selectedDirecao) return [];
    const baseDocs = selectedDirecao.documentos || [];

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

  // Download exclusivo da Ficha Oficial (sem fundir anexos enviados)
  const handleDownloadDoc = async (doc: DocumentoDirecaoItem) => {
    const cleanTitle = doc.titulo.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
    const fileName = `Ficha_Oficial_${doc.categoria}_${cleanTitle}.pdf`;

    if (doc.id.startsWith('com-')) {
      const comId = doc.id.replace(/^com-/, '');
      const com = comunicados.find(c => c.id === comId);
      if (com) {
        const opts = converterComunicadoParaPdfOptions(com, selectedDirecao?.nome || 'Direção Municipal');
        descarregarSomenteFichaOficial(opts, fileName);
        if (onShowFeedback) {
          onShowFeedback(`Ficha Oficial "${doc.titulo}" descarregada.`);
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

    descarregarSomenteFichaOficial(opts, fileName);
    if (onShowFeedback) {
      onShowFeedback(`Ficha Oficial "${doc.titulo}" descarregada.`);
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
    const qUnit = unitSearchQuery.toLowerCase().trim();

    const dirCfgKey = resolveDirecaoConfigKey(selectedDirecao.id);
    const entidadesDirecao = !isEducacao && !isSaude && dirCfgKey && DIRECAO_CONFIGS[dirCfgKey]
      ? getStoredDirecaoEntidades(dirCfgKey)
      : [];

    const filteredSchools = schools.filter(s => {
      if (filterTipo !== 'todos' && s.tipo_gestao !== filterTipo) return false;
      if (!qUnit) return true;
      const lider = resolveSchoolLideranca(s);
      const hay = [
        s.nome,
        s.localizacao?.distrito,
        s.localizacao?.bairro,
        lider.nome,
        lider.cargo,
        lider.proprietario,
        lider.coordenadorConta?.nome
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(qUnit);
    });

    const filteredHealth = healthFacilities.filter(h => {
      if (!qUnit) return true;
      const lider = resolveHealthLideranca(h);
      const hay = [
        h.name,
        h.category,
        h.location?.district,
        h.location?.neighborhood,
        lider.nome,
        lider.cargo,
        lider.proprietario,
        lider.coordenadorConta?.nome
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(qUnit);
    });

    const filteredEntidades = entidadesDirecao.filter(ent => {
      if (!qUnit) return true;
      const lider = resolveEntidadeLideranca(ent);
      const hay = [
        ent.nome,
        ent.categoriaLabel,
        ent.distrito,
        ent.bairro,
        lider.nome,
        lider.cargo,
        lider.proprietario,
        lider.coordenadorConta?.nome
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(qUnit);
    });

    return (
      <div className="space-y-5 animate-in fade-in duration-150">

        {/* Barra Superior de Retorno & Cabeçalho da Direção */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <button
              onClick={() => {
                setSelectedDirecaoId(null);
                setUnitSearchQuery('');
              }}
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

          {/* Abas Internas da Direção */}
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
                 entidadesDirecao.length > 0 ? `Instituições & Unidades (${entidadesDirecao.length})` :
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

            {/* CASO: EDUCAÇÃO */}
            {isEducacao && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Rede Escolar de Cacuaco ({schools.length} Instituições Registadas)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Relação de escolas públicas, comparticipadas e privadas sob jurisdição da DME com respetivo Diretor, Dono ou Coordenador.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <input
                        type="text"
                        value={unitSearchQuery}
                        onChange={(e) => setUnitSearchQuery(e.target.value)}
                        placeholder="Pesquisar escola, diretor ou dono..."
                        className="text-xs pl-7 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#1054A3] w-56"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
                    </div>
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
                  {filteredSchools.map(school => {
                    const lider = resolveSchoolLideranca(school);
                    const hasDistinctCoord =
                      lider.coordenadorConta &&
                      !lider.nome.toLowerCase().includes(lider.coordenadorConta.nome.toLowerCase());
                    const hasDistinctProp =
                      lider.proprietario &&
                      lider.proprietario.toLowerCase() !== lider.nome.toLowerCase();

                    return (
                      <div
                        key={school.id}
                        onClick={() => setSelectedUnidadeDetalhe({
                          titulo: school.nome,
                          subtitulo: `${school.tipo_gestao} • Ensino ${school.nivel_ensino || 'Regular'}`,
                          status: school.status || 'Ativa',
                          tipoSetor: 'educacao',
                          lideranca: lider,
                          distrito: school.localizacao?.distrito || 'Cacuaco',
                          bairro: school.localizacao?.bairro || 'Vila Sede',
                          rua: school.localizacao?.rua,
                          telefone: school.contactos?.telefone,
                          email: school.contactos?.email,
                          horario: school.contactos?.horario_atendimento,
                          metricas: [
                            { rotulo: 'Alunos Inscritos', valor: school.estatisticas?.alunos_qtd || 'N/D' },
                            { rotulo: 'Salas de Aula', valor: school.estatisticas?.salas_qtd || 'N/D' },
                            { rotulo: 'Funcionários', valor: school.estatisticas?.funcionarios_qtd || 'N/D' }
                          ],
                          itens: school.cursos,
                          itensTitulo: 'Oferta Formativa / Cursos',
                          infraestruturas: school.infraestruturas
                        })}
                        className="bg-white border border-slate-200 hover:border-[#1054A3] rounded-xl p-3.5 space-y-2.5 shadow-2xs transition-all cursor-pointer group flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 leading-tight truncate group-hover:text-[#1054A3] transition-colors">
                                {school.nome}
                              </p>
                              <p className="text-[10px] text-slate-500 capitalize mt-0.5">
                                {school.tipo_gestao} • Ensino {school.nivel_ensino || 'Regular'}
                              </p>
                            </div>
                            <GraduationCap className="w-4 h-4 text-[#1054A3] shrink-0" />
                          </div>

                          <div className="p-2.5 bg-slate-50 rounded-lg text-[11px] space-y-1 text-slate-600">
                            <p className="truncate">
                              <strong className="text-slate-800">Diretor / Responsável:</strong> {lider.nome}
                              {lider.cargo ? <span className="text-slate-500"> ({lider.cargo})</span> : null}
                            </p>
                            {hasDistinctProp && (
                              <p className="truncate">
                                <strong className="text-slate-800">Dono / Promotor:</strong> {lider.proprietario}
                              </p>
                            )}
                            {hasDistinctCoord && (
                              <p className="truncate">
                                <strong className="text-slate-800">Coordenador:</strong> {lider.coordenadorConta!.nome}
                              </p>
                            )}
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

                        <div className="pt-1 flex items-center justify-end text-[11px] font-bold text-[#1054A3] group-hover:underline">
                          <span>Consultar Ficha da Instituição</span>
                          <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CASO: SAÚDE */}
            {isSaude && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Rede Sanitária Municipal ({healthFacilities.length} Unidades)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Hospitais, centros materno-infantis e postos de saúde sob acompanhamento da DMS com respetivo Diretor, Dono ou Coordenador.
                    </p>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={unitSearchQuery}
                      onChange={(e) => setUnitSearchQuery(e.target.value)}
                      placeholder="Pesquisar unidade, diretor ou dono..."
                      className="text-xs pl-7 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#1054A3] w-56"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredHealth.map(health => {
                    const lider = resolveHealthLideranca(health);
                    const hasDistinctCoord =
                      lider.coordenadorConta &&
                      !lider.nome.toLowerCase().includes(lider.coordenadorConta.nome.toLowerCase());
                    const hasDistinctProp =
                      lider.proprietario &&
                      lider.proprietario.toLowerCase() !== lider.nome.toLowerCase();

                    return (
                      <div
                        key={health.id}
                        onClick={() => setSelectedUnidadeDetalhe({
                          titulo: health.name,
                          subtitulo: `${health.category || 'Unidade Hospitalar'} • ${health.type}`,
                          status: health.statusText || 'Em Funcionamento',
                          tipoSetor: 'saude',
                          lideranca: lider,
                          distrito: health.location?.district || 'Cacuaco',
                          bairro: health.location?.neighborhood || 'Vila Sede',
                          rua: health.location?.street,
                          telefone: health.contacts?.phone,
                          email: health.contacts?.email,
                          horario: health.contacts?.hours,
                          metricas: [
                            { rotulo: 'Camas Hospitalares', valor: health.statistics?.bedsCount || 25 },
                            { rotulo: 'Consultas / Dia', valor: health.statistics?.dailyConsultations || 'N/D' },
                            { rotulo: 'Corpo Clínico', valor: (health.statistics?.doctorsCount || 0) + (health.statistics?.nursesCount || 0) }
                          ],
                          itens: health.services,
                          itensTitulo: 'Serviços Clínicos Disponíveis',
                          infraestruturas: health.infrastructures
                        })}
                        className="bg-white border border-slate-200 hover:border-[#1054A3] rounded-xl p-3.5 space-y-2.5 shadow-2xs transition-all cursor-pointer group flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 leading-tight truncate group-hover:text-[#1054A3] transition-colors">
                                {health.name}
                              </p>
                              <p className="text-[10px] text-slate-500 capitalize mt-0.5">
                                {health.type || 'Unidade Hospitalar'} • {health.location?.district || health.location?.neighborhood || 'Cacuaco'}
                              </p>
                            </div>
                            <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
                          </div>

                          <div className="p-2.5 bg-slate-50 rounded-lg text-[11px] space-y-1 text-slate-600">
                            <p className="truncate">
                              <strong className="text-slate-800">Diretor / Responsável:</strong> {lider.nome}
                              {lider.cargo ? <span className="text-slate-500"> ({lider.cargo})</span> : null}
                            </p>
                            {hasDistinctProp && (
                              <p className="truncate">
                                <strong className="text-slate-800">Dono / Promotor:</strong> {lider.proprietario}
                              </p>
                            )}
                            {hasDistinctCoord && (
                              <p className="truncate">
                                <strong className="text-slate-800">Coordenador:</strong> {lider.coordenadorConta!.nome}
                              </p>
                            )}
                            <p className="truncate">
                              <strong className="text-slate-800">Capacidade:</strong> {health.statistics?.bedsCount || 25} Camas Hospitalares
                            </p>
                            <p className="truncate">
                              <strong className="text-slate-800">Atendimento:</strong> {health.contacts?.hours || 'Permanente 24h'}
                            </p>
                          </div>
                        </div>

                        <div className="pt-1 flex items-center justify-end text-[11px] font-bold text-[#1054A3] group-hover:underline">
                          <span>Consultar Ficha da Instituição</span>
                          <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CASO: OUTRAS DIREÇÕES */}
            {!isEducacao && !isSaude && (() => {
              return (
                <div className="space-y-3" data-tick={entidadesRefreshTick}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                        Estrutura, Instituições & Unidades Operacionais
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Instituições cadastradas, polos e setores de intervenção da {selectedDirecao.nome} com respetivo Diretor, Dono ou Coordenador.
                      </p>
                    </div>

                    {entidadesDirecao.length > 0 && (
                      <div className="relative">
                        <input
                          type="text"
                          value={unitSearchQuery}
                          onChange={(e) => setUnitSearchQuery(e.target.value)}
                          placeholder="Pesquisar instituição ou responsável..."
                          className="text-xs pl-7 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#1054A3] w-56"
                        />
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredEntidades.length > 0 ? (
                      filteredEntidades.map(ent => {
                        const lider = resolveEntidadeLideranca(ent);
                        const hasDistinctCoord =
                          lider.coordenadorConta &&
                          !lider.nome.toLowerCase().includes(lider.coordenadorConta.nome.toLowerCase());
                        const hasDistinctProp =
                          lider.proprietario &&
                          lider.proprietario.toLowerCase() !== lider.nome.toLowerCase();

                        return (
                          <div
                            key={ent.id}
                            onClick={() => setSelectedUnidadeDetalhe({
                              titulo: ent.nome,
                              subtitulo: `${ent.categoriaLabel} • ${ent.tipoGestao}`,
                              status: ent.status,
                              tipoSetor: 'outro',
                              lideranca: lider,
                              distrito: ent.distrito,
                              bairro: ent.bairro,
                              rua: ent.rua,
                              telefone: ent.telefone,
                              email: ent.email,
                              horario: ent.horario,
                              metricas: [
                                { rotulo: ent.indicadorPrincipal.rotulo, valor: ent.indicadorPrincipal.valor },
                                ...(ent.indicadorSecundario ? [{ rotulo: ent.indicadorSecundario.rotulo, valor: ent.indicadorSecundario.valor }] : [])
                              ],
                              itens: ent.servicos,
                              itensTitulo: 'Serviços & Atividades',
                              infraestruturas: ent.infraestruturas,
                              observacao: ent.detalhesTexto
                            })}
                            className="bg-white border border-slate-200 hover:border-[#1054A3] rounded-xl p-3.5 space-y-2 shadow-2xs transition-all cursor-pointer group flex flex-col justify-between"
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-bold text-slate-900 group-hover:text-[#1054A3] transition-colors">{ent.nome}</p>
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-[#1054A3] shrink-0">
                                  {ent.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600">{ent.categoriaLabel} • {ent.distrito}</p>
                              <div className="p-2.5 bg-slate-50 rounded-lg text-[11px] text-slate-600 space-y-1">
                                <p className="truncate">
                                  <strong className="text-slate-800">Diretor / Responsável:</strong> {lider.nome}
                                  {lider.cargo ? <span className="text-slate-500"> ({lider.cargo})</span> : null}
                                </p>
                                {hasDistinctProp && (
                                  <p className="truncate">
                                    <strong className="text-slate-800">Dono / Promotor:</strong> {lider.proprietario}
                                  </p>
                                )}
                                {hasDistinctCoord && (
                                  <p className="truncate">
                                    <strong className="text-slate-800">Coordenador:</strong> {lider.coordenadorConta!.nome}
                                  </p>
                                )}
                                <p className="truncate">
                                  <strong className="text-slate-800">{ent.indicadorPrincipal.rotulo}:</strong> {ent.indicadorPrincipal.valor}
                                </p>
                              </div>
                            </div>

                            <div className="pt-1 flex items-center justify-end text-[11px] font-bold text-[#1054A3] group-hover:underline">
                              <span>Consultar Ficha da Instituição</span>
                              <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                            </div>
                          </div>
                        );
                      })
                    ) : (selectedDirecao.unidadesGenericas && selectedDirecao.unidadesGenericas.length > 0) ? (
                      selectedDirecao.unidadesGenericas.map(inst => {
                        const coordConta = findLinkedCoordinatorUser(users, inst.id, inst.nome);
                        const respNome = inst.responsavel || coordConta?.nome || 'Gabinete Municipal';
                        return (
                          <div
                            key={inst.id}
                            onClick={() => setSelectedUnidadeDetalhe({
                              titulo: inst.nome,
                              subtitulo: `${inst.categoria} • ${inst.distrito}`,
                              status: inst.estado || 'Operacional',
                              tipoSetor: 'outro',
                              lideranca: {
                                nome: respNome,
                                cargo: 'Responsável / Coordenador',
                                coordenadorConta: coordConta
                              },
                              distrito: inst.distrito,
                              bairro: inst.localizacaoTexto || 'Cacuaco',
                              telefone: inst.contacto,
                              metricas: [
                                { rotulo: 'Capacidade / Escala', valor: inst.capacidadeOuTamanho || 'Operacional' }
                              ],
                              observacao: inst.detalhes
                            })}
                            className="bg-white border border-slate-200 hover:border-[#1054A3] rounded-xl p-3.5 space-y-2 shadow-2xs cursor-pointer group"
                          >
                            <p className="text-xs font-bold text-slate-900 group-hover:text-[#1054A3]">{inst.nome}</p>
                            <p className="text-[11px] text-slate-600">{inst.categoria} • {inst.distrito}</p>
                            <div className="p-2.5 bg-slate-50 rounded-lg text-[11px] text-slate-600 space-y-1">
                              <p className="truncate"><strong>Responsável / Coordenador:</strong> {respNome}</p>
                              {coordConta && coordConta.nome.toLowerCase() !== respNome.toLowerCase() && (
                                <p className="truncate"><strong>Coordenador:</strong> {coordConta.nome}</p>
                              )}
                              <p className="truncate"><strong>Detalhes:</strong> {inst.detalhes || inst.capacidadeOuTamanho || 'Operacional'}</p>
                            </div>
                          </div>
                        );
                      })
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
              );
            })()}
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

                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                      {doc.id.startsWith('com-') && (() => {
                        const com = comunicados.find(c => c.id === doc.id.replace(/^com-/, ''));
                        const anexos = com ? obterAnexosEnviadosComunicado(com) : [];
                        if (anexos.length === 0) return null;
                        return (
                          <button
                            onClick={async () => {
                              const ok = await descarregarAnexosEnviados(anexos);
                              if (onShowFeedback) {
                                onShowFeedback(
                                  ok
                                    ? `A descarregar ${anexos.length > 1 ? `${anexos.length} anexos enviados` : `documento enviado (${anexos[0].nome})`}.`
                                    : 'Nenhum ficheiro anexo disponível para descarregar.'
                                );
                              }
                            }}
                            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-800 border border-amber-200 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{anexos.length > 1 ? `Docs. Anexos (${anexos.length})` : 'Doc. Anexo'}</span>
                          </button>
                        );
                      })()}
                      <button
                        onClick={() => handleDownloadDoc(doc)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-[#1054A3] hover:text-white text-slate-700 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Ficha Oficial (PDF)</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODAL OFICIAL DE CONSULTA DA INSTITUIÇÃO (DIRETOR, DONO E COORDENADOR) */}
        {selectedUnidadeDetalhe && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xl max-w-2xl w-full space-y-5 animate-in zoom-in-95 my-8">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1054A3] flex items-center justify-center shrink-0">
                    {selectedUnidadeDetalhe.tipoSetor === 'educacao' ? (
                      <GraduationCap className="w-5 h-5" />
                    ) : selectedUnidadeDetalhe.tipoSetor === 'saude' ? (
                      <HeartPulse className="w-5 h-5 text-rose-600" />
                    ) : (
                      <Building2 className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                      {selectedUnidadeDetalhe.titulo}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 capitalize">
                        {selectedUnidadeDetalhe.subtitulo}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {selectedUnidadeDetalhe.status}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUnidadeDetalhe(null)}
                  className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Bloco de Liderança: Diretor, Dono / Promotor e Coordenador */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1054A3] flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Direção, Propriedade e Coordenação da Instituição</span>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src={selectedUnidadeDetalhe.lideranca.foto || getDefaultDirectorPhoto(0)}
                    alt={selectedUnidadeDetalhe.lideranca.nome}
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#1054A3] shrink-0 bg-white"
                    onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {selectedUnidadeDetalhe.lideranca.nome}
                    </p>
                    <p className="text-[11px] font-semibold text-[#1054A3] truncate">
                      {selectedUnidadeDetalhe.lideranca.cargo}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80 text-xs">
                  {selectedUnidadeDetalhe.lideranca.proprietario && (
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">
                        Dono / Entidade Proprietária
                      </span>
                      <p className="font-bold text-slate-800 mt-0.5 truncate">
                        {selectedUnidadeDetalhe.lideranca.proprietario}
                      </p>
                    </div>
                  )}

                  <div className={`bg-white p-2.5 rounded-lg border border-slate-200/80 ${selectedUnidadeDetalhe.lideranca.proprietario ? '' : 'sm:col-span-2'}`}>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Coordenador Designado no Portal
                    </span>
                    {selectedUnidadeDetalhe.lideranca.coordenadorConta ? (
                      <div className="mt-0.5 space-y-0.5">
                        <p className="font-bold text-slate-800 truncate">
                          {selectedUnidadeDetalhe.lideranca.coordenadorConta.nome}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {selectedUnidadeDetalhe.lideranca.coordenadorConta.cargo} • {selectedUnidadeDetalhe.lideranca.coordenadorConta.email}
                        </p>
                      </div>
                    ) : (
                      <p className="font-semibold text-slate-700 mt-0.5">
                        {selectedUnidadeDetalhe.lideranca.nome} ({selectedUnidadeDetalhe.lideranca.cargo})
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Métricas */}
              {selectedUnidadeDetalhe.metricas.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {selectedUnidadeDetalhe.metricas.map((m, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">{m.rotulo}</span>
                      <span className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 block truncate">{m.valor}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Localização e Contactos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#1054A3]" />
                    <span>Localização Física</span>
                  </span>
                  <p className="font-semibold text-slate-800">
                    {selectedUnidadeDetalhe.distrito} — {selectedUnidadeDetalhe.bairro}
                  </p>
                  {selectedUnidadeDetalhe.rua && (
                    <p className="text-[11px] text-slate-600">{selectedUnidadeDetalhe.rua}</p>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#1054A3]" />
                    <span>Contactos & Horário</span>
                  </span>
                  <p className="text-slate-700 font-medium">{selectedUnidadeDetalhe.telefone || 'N/D'}</p>
                  {selectedUnidadeDetalhe.email && (
                    <p className="text-[11px] text-slate-600 font-mono truncate">{selectedUnidadeDetalhe.email}</p>
                  )}
                  {selectedUnidadeDetalhe.horario && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{selectedUnidadeDetalhe.horario}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Oferta Formativa / Serviços */}
              {selectedUnidadeDetalhe.itens && selectedUnidadeDetalhe.itens.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">
                    {selectedUnidadeDetalhe.itensTitulo || 'Serviços / Atividades'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedUnidadeDetalhe.itens.map((it, idx) => (
                      <span key={idx} className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                        {it}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedUnidadeDetalhe.observacao && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-700">
                  {selectedUnidadeDetalhe.observacao}
                </div>
              )}

              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl flex items-center justify-between gap-2 text-[11px] text-[#1054A3]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Consulta oficial da supervisão municipal ({selectedDirecao.sigla}).</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedUnidadeDetalhe(null)}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold rounded-lg cursor-pointer text-xs"
                >
                  Fechar
                </button>
              </div>
            </div>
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
                  const dirCfgKey = resolveDirecaoConfigKey(d.id);
                  const entidadesCount = dirCfgKey && DIRECAO_CONFIGS[dirCfgKey]
                    ? getStoredDirecaoEntidades(dirCfgKey).length
                    : 0;

                  let subtexto = entidadesCount > 0
                    ? `${entidadesCount} Instituições Registadas`
                    : 'Órgão de execução municipal';
                  if (d.sigla === 'DME') subtexto = `${schools.length} Escolas Registadas`;
                  else if (d.sigla === 'DMS') subtexto = `${healthFacilities.length} Hospitais e Centros`;

                  return (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSelectedDirecaoId(d.id);
                        setActiveSubView('unidades');
                        setUnitSearchQuery('');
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
