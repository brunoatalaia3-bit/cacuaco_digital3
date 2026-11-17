import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  GraduationCap, 
  Search, 
  MapPin, 
  Users, 
  BookOpen, 
  PhoneCall, 
  X, 
  CheckCircle2, 
  ArrowRight,
  Image,
  Camera,
  Plus,
  FileText,
  Clock,
  Copy,
  Check,
  Paperclip,
  Upload,
  Trash2,
  FileDown,
  AlertCircle
} from 'lucide-react';
import { Escola, getStoredSchools, saveSchoolsList, addProtocolo, CitizenProtocol, sincronizarInstituicoesComFirestore, normalizeEscola } from '../data/municipalStore';
import { descarregarPdfSeguro, descarregarSomenteFichaOficial, converterProtocoloParaPdfOptions } from '../utils/pdfDocumentGenerator';
import { CursoSelectorField, isNivelComCursos } from './CursoSelectorField';
import { fsSubscreverInstituicoes } from '../services/firestoreService';
import { FotoUploadField } from './common/FotoUploadField';
import { scrollToInvalidFormField } from '../utils/formValidation';
import { otimizarDataUrlImagem } from '../utils/imageOptimizer';
import { getDefaultDirectorPhoto, getDefaultDirecaoPhotos } from '../data/direcoesEntidadesData';
import { usePagination } from '../hooks/usePagination';
import { PaginationControls } from './common/PaginationControls';
export type { Escola };

// Lista inicial de escolas do município de Cacuaco
const ESCOLAS_INICIAIS: Escola[] = [
  {
    id: 'escola-itttic',
    nome: 'Instituto Técnico de Telecomunicação e Tecnologia de Informação de Cacuaco (ITTTIC)',
    tipo_gestao: 'publica',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde', 'Pós-Laboral'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Avenida das Telecomunicações e Tecnologia, Cacuaco'
    },
    coordenadores: [
      { 
        cargo: 'Director Geral', 
        nome: 'Custódio Martins', 
        estado: 'Em Exercício de Funções',
        foto: '/IMG-20260703-WA0032.jpg'
      }
    ],
    cursos: [
      'Técnico de Telecomunicações',
      'Técnico de Informática e Sistemas',
      'Técnico de Eletrónica e Telecomunicações'
    ],
    infraestruturas: [
      'Salas de Aula com Boa Iluminação',
      'Laboratório de Informática e Redes',
      'Rampa de Acessibilidade na Infraestrutura',
      'Oficina Técnica de Eletrónica',
      'Biblioteca Escolar e Sala de Estudo'
    ],
    estatisticas: {
      alunos_qtd: 850,
      funcionarios_qtd: 38,
      salas_qtd: 16
    },
    contactos: {
      telefone: '+244 923 889 001',
      email: 'custodio.martins@itttic.edu.ao',
      horario_atendimento: '07:30 - 20:30 (Segunda a Sexta-feira)'
    },
    imagens: [
      '/IMG-20260703-WA0032.jpg',
      '/escola_visita_1783077261303.jpg',
      '/escola_moderna_1783077275597.jpg'
    ]
  },
  {
    id: 'escola-dombosco',
    nome: 'Escola Comparticipada Dom Bosco — Cacuaco',
    tipo_gestao: 'comparticipada',
    nivel_ensino: 'secundario',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Bairro Kicolo',
      rua: 'Rua das Missões Dom Bosco, Cacuaco'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário — I Ciclo (7ª à 9ª Classe)',
      'Formação Humana e Apoio Pré-Vocacional'
    ],
    infraestruturas: [
      '18 Salas de Aula Mistas Climatizadas',
      'Oficina Polivalente de Artes e Ofícios',
      'Quadra Polidesportiva Comunitária',
      'Refeitório e Centro de Apoio Social'
    ],
    estatisticas: {
      alunos_qtd: 1420,
      funcionarios_qtd: 42,
      salas_qtd: 18
    },
    contactos: {
      telefone: '+244 923 881 204',
      email: 'dombosco.cacuaco@comparticipadas.edu.ao',
      horario_atendimento: '07:30 - 17:30 (Segunda a Sexta-feira)'
    }
  },
  {
    id: 'escola-santoantonio',
    nome: 'Escola Comparticipada Santo António dos Mulenvos',
    tipo_gestao: 'comparticipada',
    nivel_ensino: 'primario',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Mulenvos',
      bairro: 'Mulenvos Centro',
      rua: 'Estrada Principal dos Mulenvos'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Primário Geral (1ª à 6ª Classe)',
      'Programa Múltiplo de Alfabetização de Adultos'
    ],
    infraestruturas: [
      '12 Salas de Aula Operacionais',
      'Biblioteca Escolar Infanto-Juvenil',
      'Parque Infantil e Campo de Jogos'
    ],
    estatisticas: {
      alunos_qtd: 890,
      funcionarios_qtd: 26,
      salas_qtd: 12
    },
    contactos: {
      telefone: '+244 912 770 341',
      email: 'santoantonio.funda@comparticipadas.edu.ao',
      horario_atendimento: '07:30 - 16:30 (Segunda a Sexta-feira)'
    }
  },
  {
    id: 'escola-sacrinor',
    nome: 'Colégio Sacrinor',
    tipo_gestao: 'privada',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Estrada de Cacuaco',
      rua: 'Estrada de Cacuaco, Próximo ao Desvio'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário (I Ciclo)',
      'Ensino Médio — Ciências Físicas e Biológicas',
      'Ensino Médio — Ciências Económico-Jurídicas'
    ],
    infraestruturas: [
      'Salas de Aula Climatizadas',
      'Biblioteca de Apoio Escolar',
      'Laboratório de Ciências Básicas',
      'Pátio Desportivo de Recreio'
    ],
    estatisticas: {
      alunos_qtd: 650,
      funcionarios_qtd: 24,
      salas_qtd: 12
    },
    contactos: {
      telefone: '+244 923 512 809',
      email: 'secretaria.sacrinor@gmail.com',
      horario_atendimento: 'Seg. a Sex. das 07:30 às 17:30 | Sáb. das 07:30 às 12:30'
    }
  },
  {
    id: 'escola-impc',
    nome: 'Instituto Médio Politécnico de Cacuaco (IMPC)',
    tipo_gestao: 'publica',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde', 'Pós-Laboral'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Rua Principal do IMPC'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Curso Técnico de Informática de Gestão',
      'Curso Técnico de Construção Civil',
      'Curso Técnico de Instalações Elétricas',
      'Curso Técnico de Contabilidade e Gestão'
    ],
    infraestruturas: [
      '24 Salas de Aula Amplas',
      '3 Laboratórios de Informática Equipados',
      'Oficina de Práticas de Eletricidade',
      'Oficina de Construção e Topografia',
      'Biblioteca Científica Dr. António Agostinho Neto',
      'Anfiteatro Multiusos para 200 Pessoas'
    ],
    estatisticas: {
      alunos_qtd: 1980,
      funcionarios_qtd: 64,
      salas_qtd: 24
    },
    contactos: {
      telefone: '+244 923 456 901',
      email: 'impcacuaco@edu.cacuaco.gov.ao',
      horario_atendimento: '07:30 - 21:00 (Período Diurno e Pós-Laboral)'
    }
  },
  {
    id: 'escola-henriques',
    nome: 'Colégio Henriques — Unidade Cacuaco',
    tipo_gestao: 'privada',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'CEDENC',
      rua: 'Instalações do Centro de Desenvolvimento e Negócios de Cacuaco (CEDENC)'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário (I Ciclo)',
      'Ensino Médio — Ciências Económico-Jurídicas',
      'Ensino Médio — Ciências Físicas e Biológicas'
    ],
    infraestruturas: [
      'Salas de Aula Climatizadas',
      'Sala de Vídeo e Multimédia',
      'Área de Convenções Integrada no CEDENC'
    ],
    estatisticas: {
      alunos_qtd: 420,
      funcionarios_qtd: 18,
      salas_qtd: 8
    },
    contactos: {
      telefone: '+244 912 300 112',
      email: 'unidade.cacuaco@colegiohenriques.ao',
      horario_atendimento: 'Seg. a Sex. das 07:00 às 18:30 | Sáb. das 07:00 às 12:00'
    }
  },
  {
    id: 'escola-cakoyi',
    nome: 'Colégio Cakoyi',
    tipo_gestao: 'privada',
    nivel_ensino: 'secundario',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Mulenvos de Baixo',
      bairro: 'Bairro Paraíso',
      rua: 'Zona Residencial do Bairro Paraíso, Mulenvos'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário — I Ciclo (7ª à 9ª Classe)'
    ],
    infraestruturas: [
      'Salas de Aula Ativas para Ensino Regular',
      'Gabinete de Apoio e Orientação Pedagógica',
      'Pátio de Recreação ao Ar Livre'
    ],
    estatisticas: {
      alunos_qtd: 380,
      funcionarios_qtd: 14,
      salas_qtd: 6
    },
    contactos: {
      telefone: '+244 931 445 092',
      email: 'colegiocakoyi@gmail.com',
      horario_atendimento: 'Segunda a Sexta-feira, das 08:00 às 17:30'
    }
  },
  {
    id: 'escola-euclasio',
    nome: 'Instituto Técnico Privado de Saúde Euclásio',
    tipo_gestao: 'privada',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde', 'Pós-Laboral'],
    localizacao: {
      distrito: 'Kicolo',
      bairro: 'Kicolo Centro',
      rua: 'Estrada de Cacuaco, Km 14'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Técnico de Enfermagem Geral',
      'Técnico de Análises Clínicas',
      'Técnico de Farmácia'
    ],
    infraestruturas: [
      'Salas de Aula Climatizadas',
      'Laboratório de Especialidades de Enfermagem',
      'Laboratório de Biologia e Farmácia',
      'Biblioteca Científica e Técnica'
    ],
    estatisticas: {
      alunos_qtd: 740,
      funcionarios_qtd: 29,
      salas_qtd: 10
    },
    contactos: {
      telefone: '+244 945 220 334',
      email: 'euclasio.saude@cacuaco.edu.ao',
      horario_atendimento: 'Segunda a Sexta-feira, das 07:30 às 17:30'
    }
  }
];

export const SchoolsExplorer: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [escolas, setEscolas] = useState<Escola[]>(() => getStoredSchools());

  useEffect(() => {
    const syncSchools = () => setEscolas(getStoredSchools());
    
    window.addEventListener('municipal_schools_changed', syncSchools);
    window.addEventListener('municipal_instituicoes_changed', syncSchools);
    return () => {
      window.removeEventListener('municipal_schools_changed', syncSchools);
      window.removeEventListener('municipal_instituicoes_changed', syncSchools);
    };
  }, []);

  const [termoPesquisa, setTermoPesquisa] = useState('');
  const [tipoAtivo, setTipoAtivo] = useState<'todos' | 'publica' | 'comparticipada' | 'privada'>('todos');
  const [nivelAtivo, setNivelAtivo] = useState<'todos' | 'primario' | 'secundario' | 'medio'>('todos');
  const [escolaSelecionada, setEscolaSelecionada] = useState<Escola | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<'loc' | 'mat' | 'dir' | 'cur' | 'inf' | 'est'>('loc');
  const handledInstParamRef = useRef<string | null>(null);

  useEffect(() => {
    const instIdParam = searchParams.get('instId');
    const qParam = searchParams.get('q');
    const key = `${instIdParam || ''}|${qParam || ''}`;
    if ((!instIdParam && !qParam) || handledInstParamRef.current === key) return;
    handledInstParamRef.current = key;

    if (qParam) {
      setTermoPesquisa(qParam);
    }
    if (instIdParam) {
      const found = escolas.find(e => e.id === instIdParam) ||
        (qParam ? escolas.find(e => e.nome.toLowerCase() === qParam.toLowerCase()) : undefined);
      if (found) {
        setEscolaSelecionada(found);
        setAbaAtiva('loc');
      }
    }
  }, [searchParams, escolas]);
  
  // Estado do requerimento de licenciamento & protocolo
  const [exibirModalAdicionar, setExibirModalAdicionar] = useState(false);
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);
  const [protocoloCopiado, setProtocoloCopiado] = useState(false);
  const schoolFormRef = useRef<HTMLFormElement | null>(null);
  const [formErro, setFormErro] = useState<string | null>(null);
  const [invalidFieldKey, setInvalidFieldKey] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Campos do formulário da Instituição Escolar
  const [novoNomeEscola, setNovoNomeEscola] = useState('');
  const [novoTipoEscola, setNovoTipoEscola] = useState<'publica' | 'comparticipada' | 'privada'>('publica');
  const [novoNivelEscola, setNovoNivelEscola] = useState<'primario' | 'secundario' | 'medio' | 'superior'>('primario');
  const [novoDistrito, setNovoDistrito] = useState('Cacuaco Sede');
  const [novoBairro, setNovoBairro] = useState('');
  const [novaRua, setNovaRua] = useState('');
  const [novosCursos, setNovosCursos] = useState('');
  const [novasInfraestruturas, setNovasInfraestruturas] = useState('');
  const [novosAlunosQtd, setNovosAlunosQtd] = useState(500);
  const [novosFuncionariosQtd, setNovosFuncionariosQtd] = useState(15);
  const [novasSalasQtd, setNovasSalasQtd] = useState(10);
  const [novoTelefone, setNovoTelefone] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novoHorario, setNovoHorario] = useState('07:30 - 17:30 (Segunda a Sexta)');

  // Campos do Promotor / Requerente / Director
  const [promotorNome, setPromotorNome] = useState('');
  const [directorCargo, setDirectorCargo] = useState('Director / Coordenador');
  const [directorFoto, setDirectorFoto] = useState('');
  const [promotorTelefone, setPromotorTelefone] = useState('');
  const [promotorDoc, setPromotorDoc] = useState('');
  const [promotorEmail, setPromotorEmail] = useState('');
  const [observacoesRequerimento, setObservacoesRequerimento] = useState('');
  const [fotoFachadaEscola, setFotoFachadaEscola] = useState('');
  const [fotoInfra1, setFotoInfra1] = useState('');
  const [fotoInfra2, setFotoInfra2] = useState('');

  // Anexos PDF (Opcional — suporta um ou mais ficheiros)
  const [pdfAnexos, setPdfAnexos] = useState<Array<{ id: string; nome: string; tamanho: string; dataUrl: string }>>([]);
  const [pdfErro, setPdfErro] = useState<string | null>(null);

  const handleFilePdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPdfErro(null);
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    const novosAnexos: Array<{ id: string; nome: string; tamanho: string; dataUrl: string }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setPdfErro('Apenas ficheiros no formato PDF (.pdf) são aceites.');
        continue;
      }

      if (file.size > 15 * 1024 * 1024) {
        setPdfErro(`O documento "${file.name}" excede o tamanho limite permitido de 15 MB.`);
        continue;
      }

      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (!dataUrl) continue;

      const tamanhoFormatado = file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;
      const anexoId = `escola-anx-${Date.now()}-${i}-${Math.floor(Math.random() * 10000)}`;

      novosAnexos.push({
        id: anexoId,
        nome: file.name,
        tamanho: tamanhoFormatado,
        dataUrl
      });

      try {
        const { salvarAnexoNoStorage } = await import('../utils/attachmentStorage');
        await salvarAnexoNoStorage({
          id: anexoId,
          nome: file.name,
          tamanho: tamanhoFormatado,
          tamanhoBytes: file.size,
          tipoMime: 'application/pdf',
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT'),
          origem: 'escolas_explorer'
        });
      } catch (errStorage) {
        console.warn('Aviso ao armazenar anexo PDF de escola:', errStorage);
      }
    }

    if (novosAnexos.length > 0) {
      setPdfAnexos(prev => [...prev, ...novosAnexos]);
    }
    e.target.value = '';
  };

  // Cálculos das estatísticas em Português - Apenas escolas ativas
  const activeEscolas = escolas.filter(e => e.status !== 'Inativa' && (e as any).status !== 'Inativo' && (e as any).ativo !== false && (e as any).ativo !== 0);
  const totalEscolas = activeEscolas.length;
  const publicasQtd = activeEscolas.filter(e => (e.tipo_gestao || 'publica') === 'publica').length;
  const comparticipadasQtd = activeEscolas.filter(e => e.tipo_gestao === 'comparticipada').length;
  const privadasQtd = activeEscolas.filter(e => e.tipo_gestao === 'privada').length;

  const escolasFiltradas = escolas.filter(escola => {
    if (escola.status === 'Inativa' || (escola as any).status === 'Inativo' || (escola as any).ativo === false || (escola as any).ativo === 0) return false;
    const termo = termoPesquisa.toLowerCase().trim();
    const correspondePesquisa = !termo ||
      (escola.nome || '').toLowerCase().includes(termo) ||
      (escola.localizacao?.bairro || '').toLowerCase().includes(termo) ||
      (escola.localizacao?.distrito || '').toLowerCase().includes(termo) ||
      (escola.localizacao?.rua || '').toLowerCase().includes(termo) ||
      (escola.cursos || []).some(c => (c || '').toLowerCase().includes(termo)) ||
      (escola.coordenadores?.[0]?.nome || '').toLowerCase().includes(termo);
    
    const correspondeTipo = tipoAtivo === 'todos' || escola.tipo_gestao === tipoAtivo;
    const nivelNorm = (escola.nivel_ensino || '').toLowerCase();
    const correspondeNivel = nivelAtivo === 'todos' || 
      (nivelAtivo === 'primario' && (nivelNorm === 'primario' || nivelNorm.includes('primar') || nivelNorm.includes('inici'))) ||
      (nivelAtivo === 'secundario' && (nivelNorm === 'secundario' || nivelNorm.includes('secund') || nivelNorm.includes('ciclo'))) ||
      (nivelAtivo === 'medio' && (nivelNorm === 'medio' || nivelNorm.includes('med') || nivelNorm.includes('tecnic') || nivelNorm.includes('politec')));

    return Boolean(correspondePesquisa && correspondeTipo && correspondeNivel);
  });

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: escolasPaginadas,
    startIndex,
    endIndex
  } = usePagination(escolasFiltradas, { initialPageSize: 8 });

  const handleSubmitRequerimentoEscola = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormErro(null);
    setInvalidFieldKey(undefined);

    const failValidation = (fieldKey: string, message: string) => {
      setInvalidFieldKey(fieldKey);
      setFormErro(message);
      scrollToInvalidFormField(schoolFormRef.current, fieldKey);
    };

    if (!novoNomeEscola.trim()) {
      failValidation('nome', 'Por favor, preencha o Nome da Escola / Colégio.');
      return;
    }

    if (!novoBairro.trim()) {
      failValidation('bairro', 'Por favor, indique o Bairro onde a escola se localiza.');
      return;
    }

    if (!promotorNome.trim()) {
      failValidation('promotorNome', 'Por favor, informe o Nome Completo do Director / Promotor.');
      return;
    }

    if (!promotorDoc.trim()) {
      failValidation('promotorDoc', 'Por favor, informe o Nº do B.I. ou NIF da Entidade.');
      return;
    }

    if (!promotorTelefone.trim()) {
      failValidation('promotorTelefone', 'Por favor, informe o Telefone do Requerente.');
      return;
    }

    setIsSubmitting(true);
    try {
      const [directorFotoOpt, fachadaOpt, infra1Opt, infra2Opt] = await Promise.all([
        directorFoto.trim() ? otimizarDataUrlImagem(directorFoto.trim()) : Promise.resolve(''),
        fotoFachadaEscola.trim() ? otimizarDataUrlImagem(fotoFachadaEscola.trim()) : Promise.resolve(''),
        fotoInfra1.trim() ? otimizarDataUrlImagem(fotoInfra1.trim()) : Promise.resolve(''),
        fotoInfra2.trim() ? otimizarDataUrlImagem(fotoInfra2.trim()) : Promise.resolve('')
      ]);

      const anexosList = pdfAnexos.map(anx => ({
        id: anx.id,
        nomeOriginal: anx.nome,
        tamanhoFormatado: anx.tamanho,
        urlPreview: anx.dataUrl,
        tipoMime: 'application/pdf'
      }));
      const firstAnexo = pdfAnexos[0];
      const imagensInstituicao = [fachadaOpt, infra1Opt, infra2Opt]
        .map(s => s.trim())
        .filter(Boolean);

      const protocolo = addProtocolo({
        servicoId: 'licenciamento-escola',
        servicoNome: 'Requerimento de Licenciamento & Abertura de Instituição Escolar',
        tipo: 'requerimento',
        descricao: `Requerimento para licenciamento de ${novoTipoEscola === 'publica' ? 'Escola Pública' : novoTipoEscola === 'comparticipada' ? 'Escola Comparticipada' : 'Colégio Privado'} (${novoNomeEscola.trim()}) no Distrito Urbano do ${novoDistrito}, Bairro ${novoBairro.trim()}. Nível: ${novoNivelEscola === 'primario' ? 'Ensino Primário' : novoNivelEscola === 'secundario' ? 'Ensino Secundário I Ciclo' : novoNivelEscola === 'superior' ? 'Ensino Superior' : 'Ensino Médio / Técnico'}. Alunos previstos: ${novosAlunosQtd}, Salas: ${novasSalasQtd}.${pdfAnexos.length > 0 ? ' [Documento(s) PDF Anexado(s): ' + pdfAnexos.map(a => a.nome).join(', ') + ']' : ''}`,
        cidadaoNome: promotorNome.trim(),
        cidadaoTelefone: promotorTelefone.trim() || novoTelefone.trim() || '+244 900 000 000',
        cidadaoEmail: promotorEmail.trim() || novoEmail.trim() || undefined,
        bi: promotorDoc.trim() || undefined,
        distrito: novoDistrito,
        bairro: novoBairro.trim() || 'Cacuaco Sede',
        direcaoDestino: 'Direção Municipal da Educação',
        anexos: anexosList,
        dadosCriacaoEntidade: {
          tipoEntidade: 'escola',
          nomeEntidade: novoNomeEscola.trim(),
          tipoGestao: novoTipoEscola,
          categoria: novoNivelEscola === 'primario' ? 'Ensino Primário' : novoNivelEscola === 'secundario' ? 'Ensino Secundário I Ciclo' : novoNivelEscola === 'superior' ? 'Ensino Superior' : 'Ensino Médio / Técnico-Profissional',
          distrito: novoDistrito,
          bairro: novoBairro.trim() || 'Cacuaco Sede',
          rua: novaRua.trim() || 'Rua Principal',
          responsavelNome: promotorNome.trim(),
          responsavelCargo: directorCargo.trim() || 'Director / Coordenador',
          responsavelFoto: directorFotoOpt || undefined,
          director: {
            nome: promotorNome.trim(),
            cargo: directorCargo.trim() || 'Director / Coordenador',
            fotoUrl: directorFotoOpt || undefined,
            foto: directorFotoOpt || undefined
          },
          telefone: promotorTelefone.trim() || novoTelefone.trim(),
          email: promotorEmail.trim() || novoEmail.trim(),
          capacidadeQtd: novosAlunosQtd,
          cursosOuServicos: novosCursos ? novosCursos.split(',').map(s => s.trim()) : [],
          infraestruturas: novasInfraestruturas ? novasInfraestruturas.split(',').map(s => s.trim()) : [],
          turnosOuHorario: [novoHorario],
          foto_url: imagensInstituicao[0] || undefined,
          imagens: imagensInstituicao.length > 0 ? imagensInstituicao : undefined,
          observacoes: observacoesRequerimento,
          documentoPdf: firstAnexo ? {
            id: firstAnexo.id,
            nome: firstAnexo.nome,
            tamanho: firstAnexo.tamanho,
            dataUrl: firstAnexo.dataUrl
          } : undefined
        }
      });

      setProtocoloGerado(protocolo);
      setExibirModalAdicionar(false);

      // Reset form fields
      setNovoNomeEscola('');
      setNovoNivelEscola('primario');
      setNovoBairro('');
      setNovaRua('');
      setNovosCursos('');
      setNovasInfraestruturas('');
      setFotoFachadaEscola('');
      setFotoInfra1('');
      setFotoInfra2('');
      setDirectorFoto('');
      setDirectorCargo('Director / Coordenador');
      setNovoTelefone('');
      setNovoEmail('');
      setPromotorNome('');
      setPromotorTelefone('');
      setPromotorDoc('');
      setPromotorEmail('');
      setObservacoesRequerimento('');
      setPdfAnexos([]);
      setPdfErro(null);
      setFormErro(null);
      setInvalidFieldKey(undefined);
    } catch (err) {
      console.error('Erro ao submeter requerimento escolar:', err);
      setFormErro('Não foi possível submeter o requerimento escolar. Tente novamente ou reduza o tamanho dos anexos.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopiarProtocolo = (codigo: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(codigo);
      setProtocoloCopiado(true);
      setTimeout(() => setProtocoloCopiado(false), 2500);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200" id="schools-explorer-root">
      
      {/* SECTION HEADER */}
      <div className="border-b border-[#DEE2E6] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1054A3] uppercase tracking-wide">
            Catálogo e Base de Escolas de Cacuaco
          </h2>
          <p className="text-xs text-[#5C677D] font-medium mt-1">
            Explore a distribuição geográfica, dados operacionais e infraestruturas escolares públicas e privadas.
          </p>
        </div>

        <button
          id="btn-pedir-registo-escola"
          type="button"
          onClick={() => {
            setFormErro(null);
            setInvalidFieldKey(undefined);
            setNovoNivelEscola('primario');
            setNovosCursos('');
            setExibirModalAdicionar(true);
          }}
          className="bg-[#1054A3] hover:bg-blue-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs inline-flex items-center gap-2 transition-all transform active:scale-98 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <span>Pedir Registo de Escola</span>
        </button>
      </div>

      {/* DASHBOARD SUMMARY COUNTERS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Total de Escolas</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{totalEscolas}</span>
            <span className="text-[10px] text-[#777777] font-semibold">Catalogadas</span>
          </div>
        </div>

        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Escolas Públicas</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{publicasQtd}</span>
          </div>
        </div>

        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Comparticipadas</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{comparticipadasQtd}</span>
          </div>
        </div>

        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Rede Privada</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{privadasQtd}</span>
          </div>
        </div>
      </div>

      {/* FILTERS AND SEARCH TOOLBAR */}
      <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 shadow-2xs space-y-4">
        
        {/* Search input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#5C677D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={termoPesquisa}
            onChange={(e) => setTermoPesquisa(e.target.value)}
            placeholder="Pesquisar por nome da escola, bairro, distrito urbano ou cursos..."
            className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold pl-10 pr-4 py-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
          />
          {termoPesquisa && (
            <button
              onClick={() => setTermoPesquisa('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          
          {/* Tipo de Gestão filter */}
          <div className="flex items-center gap-1.5 bg-slate-100/70 p-1 rounded-lg">
            <span className="text-[10px] font-extrabold uppercase text-[#5C677D] px-2">Gestão:</span>
            <button
              onClick={() => setTipoAtivo('todos')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                tipoAtivo === 'todos' 
                  ? 'bg-white text-[#1054A3] shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Todas
            </button>
            <button
              onClick={() => setTipoAtivo('publica')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                tipoAtivo === 'publica' 
                  ? 'bg-emerald-700 text-white shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Públicas
            </button>
            <button
              onClick={() => setTipoAtivo('comparticipada')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                tipoAtivo === 'comparticipada' 
                  ? 'bg-indigo-700 text-white shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Comparticipadas
            </button>
            <button
              onClick={() => setTipoAtivo('privada')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                tipoAtivo === 'privada' 
                  ? 'bg-amber-600 text-white shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Privadas
            </button>
          </div>

          {/* Nível de Ensino filter */}
          <div className="flex items-center gap-1.5 bg-slate-100/70 p-1 rounded-lg">
            <span className="text-[10px] font-extrabold uppercase text-[#5C677D] px-2">Nível:</span>
            <button
              onClick={() => setNivelAtivo('todos')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                nivelAtivo === 'todos' 
                  ? 'bg-white text-[#1054A3] shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setNivelAtivo('primario')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                nivelAtivo === 'primario' 
                  ? 'bg-white text-[#1054A3] shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Primário
            </button>
            <button
              onClick={() => setNivelAtivo('secundario')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                nivelAtivo === 'secundario' 
                  ? 'bg-white text-[#1054A3] shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Secundário
            </button>
            <button
              onClick={() => setNivelAtivo('medio')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                nivelAtivo === 'medio' 
                  ? 'bg-white text-[#1054A3] shadow-xs' 
                  : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Médio
            </button>
          </div>

        </div>

      </div>

      {/* SCHOOLS LIST CONTAINER */}
      <div className="space-y-3" id="schools-list-container">
        {escolasPaginadas.length > 0 ? (
          escolasPaginadas.map((escola) => (
            <div
              id={`school-item-${escola.id}`}
              key={escola.id}
              onClick={() => { setEscolaSelecionada(escola); setAbaAtiva('loc'); }}
              className="bg-white border border-[#DEE2E6] hover:border-[#1054A3]/50 hover:shadow-xs rounded-xl p-4 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-200 group animate-in fade-in-50 duration-200"
            >
              {/* Left Column: Icon & Basic Information */}
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative flex items-center justify-center shadow-2xs">
                  {escola.foto_url || (escola.imagens && escola.imagens[0]) ? (
                    <img 
                      src={escola.foto_url || escola.imagens![0]} 
                      alt={escola.nome} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center text-[#1054A3] p-1 text-center">
                      <GraduationCap className="w-6 h-6 text-[#1054A3]" />
                      <span className="text-[8px] font-bold text-slate-500 uppercase mt-0.5">Escola</span>
                    </div>
                  )}
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-sans font-bold text-[#1054A3] text-sm md:text-base tracking-tight truncate group-hover:text-blue-700 transition-colors">
                      {escola.nome}
                    </h3>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                        escola.tipo_gestao === 'publica' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : escola.tipo_gestao === 'comparticipada'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {escola.tipo_gestao === 'publica' ? 'Pública' : escola.tipo_gestao === 'comparticipada' ? 'Comparticipada' : 'Privada'}
                      </span>
                      <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                        {escola.nivel_ensino === 'primario' ? 'Primário' : escola.nivel_ensino === 'secundario' ? 'Secundário' : 'Ensino Médio'}
                      </span>
                    </div>
                  </div>
                  
                  {/* Location info & Shifts */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C677D] font-medium">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#5C677D] shrink-0" />
                      <span className="truncate">{escola.localizacao?.distrito || 'Sede'} — Bairro {escola.localizacao?.bairro || 'Vila Sede'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-[#1054A3] bg-blue-50 px-2 py-0.5 rounded-md">
                      <Clock className="w-3 h-3 text-[#1054A3]" />
                      <span>Turnos: {escola.turnos ? escola.turnos.join(' | ') : 'Manhã | Tarde'}</span>
                    </div>
                  </div>

                  {/* Director da Escola Badge */}
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100 text-xs">
                    <div className="w-5 h-5 rounded-full overflow-hidden bg-blue-100 shrink-0 border border-blue-200">
                      <img 
                        src={escola.coordenadores?.[0]?.foto || getDefaultDirectorPhoto(0)} 
                        alt="Director da Escola" 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-700">
                      Director: <span className="font-semibold text-slate-600">{escola.coordenadores?.[0]?.nome || 'Director da Instituição'}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Inline Stats & Call-to-Action */}
              <div className="flex flex-wrap items-center gap-4 md:gap-6 justify-between md:justify-end border-t md:border-t-0 border-slate-100 pt-3 md:pt-0 shrink-0">
                {/* Micro statistics */}
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="text-center min-w-[50px] sm:min-w-[60px]">
                    <span className="text-[9px] text-[#5C677D] block font-bold uppercase tracking-wider">Alunos</span>
                    <span className="text-xs font-extrabold text-[#1054A3]">{escola.estatisticas?.alunos_qtd || 0}</span>
                  </div>
                  <div className="text-center min-w-[50px] sm:min-w-[60px]">
                    <span className="text-[9px] text-[#5C677D] block font-bold uppercase tracking-wider">Funcs</span>
                    <span className="text-xs font-extrabold text-[#1054A3]">{escola.estatisticas?.funcionarios_qtd || 0}</span>
                  </div>
                </div>

                {/* Arrow Action */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] text-blue-600 group-hover:text-blue-800 font-extrabold tracking-wide uppercase inline-flex items-center gap-1 bg-blue-50 group-hover:bg-blue-100 px-2.5 py-1.5 rounded-lg transition-colors shrink-0">
                    Ver Ficha <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-slate-50 border border-[#DEE2E6] border-dashed rounded-xl p-12 text-center space-y-3">
            <div className="inline-flex p-3 bg-slate-100 rounded-full text-[#5C677D]">
              <Search className="w-8 h-8" />
            </div>
            <h4 className="text-sm font-bold text-[#212529]">Nenhuma escola encontrada</h4>
            <p className="text-xs text-[#5C677D] max-w-sm mx-auto leading-relaxed">
              Tente reajustar a pesquisa ou os filtros de nível de ensino e rede pública/privada.
            </p>
          </div>
        )}

        {escolasFiltradas.length > 0 && (
          <div className="pt-2">
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              startIndex={startIndex}
              endIndex={endIndex}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[6, 8, 12, 24]}
              scrollToId="schools-list-container"
              itemName="escolas"
            />
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {escolaSelecionada && (
        <div id="school-detail-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          {/* Backdrop */}
          <div className="fixed inset-0" onClick={() => setEscolaSelecionada(null)}></div>

          {/* Modal Container */}
          <div className="relative bg-white rounded-xl shadow-2xl border border-[#DEE2E6] w-full max-w-3xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 flex flex-col my-auto max-h-[92vh]">
            
            {/* Header */}
            <div className="bg-[#1054A3] text-white p-4 sm:p-5 flex items-start justify-between shrink-0">
              <div className="space-y-1.5 pr-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[8px] font-extrabold uppercase tracking-wider ${
                    escolaSelecionada.tipo_gestao === 'publica' 
                      ? 'bg-emerald-600 text-white' 
                      : escolaSelecionada.tipo_gestao === 'comparticipada'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-amber-500 text-white'
                  }`}>
                    {escolaSelecionada.tipo_gestao === 'publica' ? 'Pública' : escolaSelecionada.tipo_gestao === 'comparticipada' ? 'Comparticipada' : 'Privada'}
                  </span>
                  <span className="bg-white/20 text-white px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider">
                    {escolaSelecionada.nivel_ensino === 'primario' ? 'Ensino Primário' : escolaSelecionada.nivel_ensino === 'secundario' ? 'Secundário (I Ciclo)' : 'Ensino Médio'}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight leading-snug font-sans text-white">
                  {escolaSelecionada.nome}
                </h3>
              </div>
              <button
                onClick={() => setEscolaSelecionada(null)}
                className="p-1.5 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Foto da Fachada compacta para maximizar área de conteúdo útil */}
            {(escolaSelecionada.foto_url || (escolaSelecionada.imagens && escolaSelecionada.imagens[0])) && (
              <div className="w-full h-24 sm:h-32 bg-slate-900 relative overflow-hidden shrink-0 border-b border-slate-200">
                <img
                  src={escolaSelecionada.foto_url || escolaSelecionada.imagens![0]}
                  alt={escolaSelecionada.nome}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-2.5 sm:p-3">
                  <span className="text-[10px] font-bold text-white bg-black/50 px-2 py-0.5 rounded backdrop-blur-xs">
                    Fotografia Oficial da Fachada / Instalações
                  </span>
                </div>
              </div>
            )}

            {/* TAB SELECTOR */}
            <div className="bg-slate-50 border-b border-[#DEE2E6] px-4 flex overflow-x-auto whitespace-nowrap scrollbar-none shrink-0">
              <button
                onClick={() => setAbaAtiva('loc')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  abaAtiva === 'loc' ? 'border-[#1054A3] text-[#1054A3]' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                A) Endereço e Contacto
              </button>
              <button
                onClick={() => setAbaAtiva('mat')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  abaAtiva === 'mat' ? 'border-[#1054A3] text-[#1054A3]' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                B) Matrículas e Inscrições
              </button>
              <button
                onClick={() => setAbaAtiva('dir')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  abaAtiva === 'dir' ? 'border-[#1054A3] text-[#1054A3]' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                C) Director da Instituição
              </button>
              {escolaSelecionada.nivel_ensino === 'medio' && (
                <button
                  onClick={() => setAbaAtiva('cur')}
                  className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                    abaAtiva === 'cur' ? 'border-[#1054A3] text-[#1054A3]' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                  }`}
                >
                  D) Cursos Ministrados
                </button>
              )}
              <button
                onClick={() => setAbaAtiva('inf')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  abaAtiva === 'inf' ? 'border-[#1054A3] text-[#1054A3]' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                E) Infraestruturas
              </button>
              <button
                onClick={() => setAbaAtiva('est')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  abaAtiva === 'est' ? 'border-[#1054A3] text-[#1054A3]' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                F) Estatísticas
              </button>
            </div>

            {/* TAB CONTENT */}
            <div className="flex-grow overflow-y-auto p-6 space-y-6">
              
              {/* TAB A: ENDEREÇO E CONTACTO */}
              {abaAtiva === 'loc' && (
                <div className="space-y-4 animate-in fade-in duration-100" id="tab-content-loc">
                  {/* Endereço Geográfico */}
                  <div className="flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <MapPin className="w-5 h-5 text-[#1054A3] shrink-0 mt-0.5" />
                    <div className="space-y-1.5 w-full">
                      <p className="text-xs font-bold text-[#1054A3] uppercase tracking-wider">Endereço Geográfico Oficial</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div>
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Distrito Urbano</span>
                          <span className="text-xs font-bold text-slate-800">{escolaSelecionada.localizacao.distrito}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Bairro</span>
                          <span className="text-xs font-bold text-slate-800">{escolaSelecionada.localizacao.bairro}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Rua / Ponto de Referência</span>
                          <span className="text-xs font-bold text-slate-800">{escolaSelecionada.localizacao.rua}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Contactos Diretos */}
                  <div className="flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <PhoneCall className="w-5 h-5 text-[#1054A3] shrink-0 mt-0.5" />
                    <div className="space-y-1.5 w-full">
                      <p className="text-xs font-bold text-[#1054A3] uppercase tracking-wider">Contactos Diretos e Secretaria</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div>
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Contacto Telefónico</span>
                          <span className="text-xs font-bold text-slate-800">{escolaSelecionada.contactos.telefone}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Correio Eletrónico</span>
                          <span className="text-xs font-bold text-slate-800">{escolaSelecionada.contactos.email}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Horário de Atendimento</span>
                          <span className="text-xs font-bold text-slate-800">{escolaSelecionada.contactos.horario_atendimento}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Turnos de Funcionamento */}
                  <div className="flex items-start gap-3 bg-blue-50/60 p-4 rounded-xl border border-blue-100">
                    <Clock className="w-5 h-5 text-[#1054A3] shrink-0 mt-0.5" />
                    <div className="space-y-2 w-full">
                      <p className="text-xs font-bold text-[#1054A3] uppercase tracking-wider">Turnos de Funcionamento da Escola</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(escolaSelecionada.turnos || ['Manhã', 'Tarde']).map((turno, idx) => (
                          <span key={idx} className="px-3 py-1 bg-white border border-blue-200 text-[#1054A3] text-xs font-extrabold rounded-lg shadow-2xs flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#1054A3]" />
                            {turno === 'Manhã' ? 'Turno da Manhã (07:30 - 12:30)' : turno === 'Tarde' ? 'Turno da Tarde (13:00 - 17:30)' : turno === 'Pós-Laboral' ? 'Turno Pós-Laboral / Noite (18:00 - 21:00)' : turno}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50/30 border border-blue-100 rounded-xl p-4 text-xs font-semibold text-slate-700 leading-relaxed">
                    <p className="text-[#1054A3] font-bold mb-1">Enquadramento Administrativo</p>
                    Esta infraestrutura está devidamente catalogada no mapa de distribuição escolar do município de Cacuaco, garantindo o atendimento aos alunos residentes dentro deste raio demográfico.
                  </div>
                </div>
              )}

              {/* TAB B: MATRÍCULAS E INSCRIÇÕES */}
              {abaAtiva === 'mat' && (
                <div className="space-y-4 animate-in fade-in duration-100" id="tab-content-mat">
                  <div className="bg-white border border-[#DEE2E6] p-5 rounded-xl space-y-4">
                    <div className="flex items-center gap-2.5 text-[#1054A3] font-bold pb-2 border-b border-slate-100">
                      <FileText className="w-5 h-5 shrink-0" />
                      <span className="text-xs uppercase tracking-wider">Registo e Renovação de Matrículas Escolares</span>
                    </div>

                    <p className="text-xs text-[#5C677D] font-medium leading-relaxed">
                      O processo de matrícula e inscrição na rede pública ou privada de ensino de Cacuaco para o corrente ano letivo segue as orientações e o calendário oficial da Direção Municipal de Educação.
                    </p>

                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <p className="text-[10px] font-bold text-[#1054A3] uppercase tracking-wider">Passo a Passo:</p>
                      <ol className="space-y-1.5 pl-3 list-decimal text-xs text-[#5C677D] font-medium leading-relaxed">
                        <li>Aceda ao calendário de inscrições divulgado pela Direção Municipal.</li>
                        <li>Reúna os documentos necessários (BI do aluno, cédula pessoal ou certidão, certidão de notas anterior).</li>
                        <li>Dirija-se à secretaria desta instituição para a submissão física do processo.</li>
                      </ol>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Documentação Obrigatória:</p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1">
                        <li className="flex items-start gap-2 text-xs text-[#5C677D] font-medium leading-snug">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>Bilhete de Identidade do Aluno ou Cédula Pessoal</span>
                        </li>
                        <li className="flex items-start gap-2 text-xs text-[#5C677D] font-medium leading-snug">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>2 Fotografias tipo passe recentes</span>
                        </li>
                        <li className="flex items-start gap-2 text-xs text-[#5C677D] font-medium leading-snug">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>Certificado ou Declaração de Notas da classe anterior</span>
                        </li>
                        <li className="flex items-start gap-2 text-xs text-[#5C677D] font-medium leading-snug">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>Bilhete de Identidade do Encarregado de Educação</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB C: DIRECTOR DA INSTITUIÇÃO */}
              {abaAtiva === 'dir' && (
                <div className="space-y-4 animate-in fade-in duration-100 font-sans" id="tab-content-dir">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#1054A3]" />
                      Director da Escola / Instituição
                    </p>
                    <p className="text-xs text-[#5C677D] font-medium">
                      Direção executiva e pedagógica responsável pela gestão da instituição:
                    </p>
                  </div>
                  
                  {escolaSelecionada.coordenadores.map((coord, idx) => {
                    const fotoDirector = coord.foto || getDefaultDirectorPhoto(idx);
                    const nomeDirector = coord.nome || 'Custódio Martins';
                    const cargoDirector = coord.cargo && coord.cargo.toLowerCase().includes('director') ? coord.cargo : `Director da Escola (${coord.cargo || 'Geral'})`;

                    return (
                      <div key={idx} className="bg-white border border-[#DEE2E6] p-5 rounded-xl flex flex-col sm:flex-row items-center gap-4 shadow-xs">
                        <img 
                          src={fotoDirector} 
                          alt={nomeDirector} 
                          className="w-20 h-20 rounded-xl object-cover border-2 border-[#1054A3]/20 shadow-xs shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0);
                          }}
                        />
                        <div className="space-y-1.5 text-center sm:text-left flex-1">
                          <span className="text-[10px] font-bold text-[#1054A3] uppercase tracking-wider block">
                            {cargoDirector}
                          </span>
                          <p className="text-base font-extrabold text-slate-800">
                            {nomeDirector}
                          </p>
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 font-extrabold uppercase px-2.5 py-0.5 rounded border border-emerald-100 inline-block">
                            {coord.estado || 'Em Exercício de Funções'}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-xs text-[#5C677D] leading-relaxed">
                    A nomeação do Director / Coordenador é efetuada por via de Despacho Governamental sob tutela do Governo Provincial de Luanda e da Direção Municipal de Educação de Cacuaco.
                  </div>
                </div>
              )}

              {/* TAB D: CURSOS MINISTRADOS */}
              {abaAtiva === 'cur' && (
                <div className="space-y-4 animate-in fade-in duration-100" id="tab-content-cur">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-[#1054A3]" />
                      Sub-sistemas e Grade Curricular Ministrada
                    </p>
                    <p className="text-xs text-[#5C677D] font-medium">
                      Programas letivos e especialidades homologadas pelo Ministério da Educação de Angola:
                    </p>
                  </div>

                  <ul className="grid grid-cols-1 gap-2.5">
                    {escolaSelecionada.cursos.map((curso, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 bg-slate-50/60 p-3 rounded-lg border border-slate-100 text-xs font-bold text-[#212529]">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{curso}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* TAB E: INFRAESTRUTURAS */}
              {abaAtiva === 'inf' && (
                <div className="space-y-6 animate-in fade-in duration-100" id="tab-content-inf">
                  <div className="space-y-1">
                    <p className="text-xs text-[#5C677D] font-medium">
                      Inventário e estado das instalações e salas de ensino disponíveis na escola:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {escolaSelecionada.infraestruturas.map((infra, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 text-xs text-slate-800 bg-white border border-[#DEE2E6] p-3 rounded-xl shadow-xs">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="font-semibold">{infra}</span>
                      </div>
                    ))}
                  </div>

                  {/* ESPAÇO PREPARADO PARA IMAGENS */}
                  <div className="pt-4 border-t border-[#DEE2E6] space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
                        <Camera className="w-4 h-4 text-[#1054A3]" />
                        Galeria de Fotos da Infraestrutura
                      </h4>
                    </div>
                    
                    <p className="text-[11px] text-[#5C677D] font-medium leading-relaxed">
                      Registos fotográficos oficiais das infraestruturas escolares, visitas técnicas e áreas de ensino de Cacuaco.
                    </p>

                    {(() => {
                      const defaultImgs = getDefaultDirecaoPhotos('escola', 'educacao');
                      let fotosInfra = (escolaSelecionada.imagens && escolaSelecionada.imagens.length > 0) ? [...escolaSelecionada.imagens] : [];
                      if (fotosInfra.length === 0) {
                        fotosInfra = [escolaSelecionada.foto_url || defaultImgs[0], defaultImgs[1]];
                      } else if (fotosInfra.length === 1) {
                        fotosInfra.push(defaultImgs[1]);
                      }
                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {fotosInfra.map((imgSrc, imgIdx) => (
                            <div key={imgIdx} className="border border-[#DEE2E6] rounded-xl overflow-hidden bg-slate-900 group shadow-xs">
                              <img 
                                src={imgSrc} 
                                alt={`Infraestrutura da escola ${escolaSelecionada.nome} - Registo ${imgIdx + 1}`} 
                                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = defaultImgs[imgIdx % 2];
                                }}
                              />
                              <div className="p-2.5 bg-white border-t border-slate-100 flex items-center justify-between">
                                <span className="text-[10px] font-bold text-[#1054A3] uppercase block truncate">
                                  {imgIdx === 0 ? 'Fachada Principal / Exterior' : 'Instalações Internas / Salas de Aula'}
                                </span>
                                <span className="text-[9px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded font-bold">
                                  Foto {imgIdx + 1}/2+
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* TAB F: ESTATÍSTICA */}
              {abaAtiva === 'est' && (
                <div className="space-y-6 animate-in fade-in duration-100" id="tab-content-est">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#1054A3]" />
                      Métricas e Indicadores de Aproveitamento Escolar
                    </p>
                    <p className="text-xs text-[#5C677D] font-medium">
                      Dados estatísticos do corrente ano letivo recolhidos pela Direção Municipal de Cacuaco:
                    </p>
                  </div>

                  {/* Bento grids for statistics */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center space-y-1">
                      <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Alunos Ativos</span>
                      <p className="text-xl font-black text-[#1054A3]">{escolaSelecionada.estatisticas.alunos_qtd}</p>
                    </div>
                    
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center space-y-1">
                      <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Funcionários</span>
                      <p className="text-xl font-black text-[#1054A3]">{escolaSelecionada.estatisticas.funcionarios_qtd}</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center space-y-1">
                      <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Salas Ativas</span>
                      <p className="text-xl font-black text-[#1054A3]">{escolaSelecionada.estatisticas.salas_qtd}</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center justify-between gap-4">
                    <div className="text-xs text-[#5C677D] font-medium">
                      Rácio Aluno/Funcionário nesta escola: <span className="font-bold text-[#1054A3]">{Math.round(escolaSelecionada.estatisticas.alunos_qtd / escolaSelecionada.estatisticas.funcionarios_qtd)} alunos por funcionário</span>.
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="bg-slate-50 border-t border-[#DEE2E6] px-6 py-4 flex items-center justify-between shrink-0">
              <span className="text-[10px] text-[#5C677D] font-bold uppercase tracking-wider">Ficha Técnica ID: {escolaSelecionada.id}</span>
              <button
                onClick={() => setEscolaSelecionada(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Fechar Ficha
              </button>
            </div>

          </div>
        </div>
      )}

      {/* REGISTER SCHOOL MODAL */}
      {exibirModalAdicionar && (
        <div id="add-school-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          {/* Backdrop */}
          <div className="fixed inset-0" onClick={() => setExibirModalAdicionar(false)}></div>

          {/* Modal Container */}
          <div className="relative bg-white rounded-xl shadow-2xl border border-[#DEE2E6] w-full max-w-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 flex flex-col my-8 max-h-[90vh]">
            
            {/* Header */}
            <div className="bg-[#1054A3] text-white p-5 flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold tracking-tight leading-none text-white flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-blue-200" />
                  Requerimento de Licenciamento & Abertura de Escola
                </h3>
                <p className="text-xs text-blue-200">Submissão formal à Direção Municipal da Educação com geração de protocolo administrativo.</p>
              </div>
              <button
                type="button"
                onClick={() => { setFormErro(null); setInvalidFieldKey(undefined); setExibirModalAdicionar(false); }}
                className="p-1.5 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form ref={schoolFormRef} onSubmit={handleSubmitRequerimentoEscola} noValidate className="flex-grow overflow-y-auto p-6 space-y-6 text-left">
              
              {/* Protocol Notice */}
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-950 leading-relaxed">
                <p className="font-bold flex items-center gap-1.5 text-[#1054A3]">
                  <FileText className="w-4 h-4 text-[#1054A3]" />
                  Aviso de Tramitação Oficial:
                </p>
                <p className="mt-1 text-slate-700">
                  O envio deste formulário <strong>não adiciona a instituição de imediato ao catálogo público</strong>. Será gerado um <strong>número de protocolo municipal</strong> com o qual poderá acompanhar a vistoria técnica das instalações e a homologação pedagógica pela Direção Municipal da Educação.
                </p>
              </div>

              {formErro && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs font-bold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formErro}</span>
                </div>
              )}

              {/* Section 1: Identificação */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b pb-1.5">1. Identificação Geral</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2" data-field-key="nome">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nome da Escola / Colégio *</label>
                    <input
                      type="text"
                      placeholder="Ex: Escola Primária Nº 3004 ou Colégio Boa Esperança"
                      value={novoNomeEscola}
                      onChange={(e) => {
                        setNovoNomeEscola(e.target.value);
                        if (invalidFieldKey === 'nome') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'nome' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Tipo de Gestão *</label>
                    <select
                      value={novoTipoEscola}
                      onChange={(e) => setNovoTipoEscola(e.target.value as 'publica' | 'comparticipada' | 'privada')}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    >
                      <option value="publica">Pública (Estatal)</option>
                      <option value="comparticipada">Comparticipada (Pública / Privada / Comunitária)</option>
                      <option value="privada">Privada (Colégio / Particular)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nível de Ensino *</label>
                    <select
                      value={novoNivelEscola}
                      onChange={(e) => {
                        const val = e.target.value as 'primario' | 'secundario' | 'medio' | 'superior';
                        setNovoNivelEscola(val);
                        if (!isNivelComCursos(val)) {
                          setNovosCursos('');
                        }
                      }}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    >
                      <option value="primario">Ensino Primário (1ª à 6ª Classe)</option>
                      <option value="secundario">Ensino Secundário - I Ciclo (7ª à 9ª Classe)</option>
                      <option value="medio">Ensino Médio / Técnico-Profissional (10ª à 13ª Classe)</option>
                      <option value="superior">Ensino Superior / Instituto Superior (Graduação)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Localização */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b pb-1.5">2. Localização Geográfica</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Distrito Urbano *</label>
                    <select
                      value={novoDistrito}
                      onChange={(e) => setNovoDistrito(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    >
                      <option value="Cacuaco Sede">Cacuaco Sede</option>
                      <option value="Kikolo">Kikolo</option>
                      <option value="Mulenvos">Mulenvos</option>
                    </select>
                  </div>
                  <div data-field-key="bairro">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Bairro *</label>
                    <input
                      type="text"
                      placeholder="Ex: Vila Sede, Paraíso, Salga"
                      value={novoBairro}
                      onChange={(e) => {
                        setNovoBairro(e.target.value);
                        if (invalidFieldKey === 'bairro') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'bairro' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Rua / Ponto de Referência</label>
                    <input
                      type="text"
                      placeholder="Ex: Rua Direita da Comarca, ao lado do Mercado"
                      value={novaRua}
                      onChange={(e) => setNovaRua(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Cursos e Infraestrutura */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b pb-1.5">3. Cursos Oferecidos e Infraestrutura</h4>
                <div className="grid grid-cols-1 gap-4">
                  <CursoSelectorField
                    cursosStr={novosCursos}
                    onChange={(val) => setNovosCursos(val)}
                    nivelEnsino={novoNivelEscola}
                    label="Cursos e Oferta Formativa"
                    sublabel="Selecione os cursos leccionados nesta escola."
                  />

                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Instalações / Recursos (Separados por vírgula)</label>
                    <input
                      type="text"
                      placeholder="Ex: Biblioteca, Laboratório de TI, Quadra de Jogos, Cantina"
                      value={novasInfraestruturas}
                      onChange={(e) => setNovasInfraestruturas(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Estatísticas Iniciais */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b pb-1.5">4. Estatísticas Operacionais</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nº Alunos Previstos</label>
                    <input
                      type="number"
                      value={novosAlunosQtd}
                      onChange={(e) => setNovosAlunosQtd(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nº Funcionários</label>
                    <input
                      type="number"
                      value={novosFuncionariosQtd}
                      onChange={(e) => setNovosFuncionariosQtd(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Salas de Aula</label>
                    <input
                      type="number"
                      value={novasSalasQtd}
                      onChange={(e) => setNovasSalasQtd(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Section 5: Contactos */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b pb-1.5">5. Contactos Oficiais</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Telefone de Contacto</label>
                    <input
                      type="text"
                      placeholder="Ex: +244 923 000 000"
                      value={novoTelefone}
                      onChange={(e) => setNovoTelefone(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Email Institucional</label>
                    <input
                      type="email"
                      placeholder="Ex: secretaria@colegio.ao"
                      value={novoEmail}
                      onChange={(e) => setNovoEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Horário de Atendimento da Secretaria</label>
                    <input
                      type="text"
                      value={novoHorario}
                      onChange={(e) => setNovoHorario(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Section 6: Fotografias do Director e da Escola (4 Fotos: Director + 3 Instalações) */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b pb-1.5">6. Registo Fotográfico (Director + 3 Fotos da Escola)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FotoUploadField
                    id="foto-director-escola"
                    label="Foto do Director / Coordenador"
                    sublabel="Carregue do dispositivo ou cole o URL da foto do responsável"
                    fotoUrl={directorFoto}
                    onChange={setDirectorFoto}
                  />
                  <FotoUploadField
                    id="foto-upload-escola"
                    label="Foto 1 — Fachada Principal da Escola"
                    sublabel="Carregue do dispositivo ou cole o URL da fachada exterior"
                    fotoUrl={fotoFachadaEscola}
                    onChange={setFotoFachadaEscola}
                  />
                  <FotoUploadField
                    id="foto-infra1-escola"
                    label="Foto 2 — Salas de Aula / Infraestrutura"
                    sublabel="Imagem interior ou bloco pedagógico (Upload ou URL)"
                    fotoUrl={fotoInfra1}
                    onChange={setFotoInfra1}
                  />
                  <FotoUploadField
                    id="foto-infra2-escola"
                    label="Foto 3 — Pátio / Laboratórios / Equipamentos"
                    sublabel="Terceira foto complementar da escola (Upload ou URL)"
                    fotoUrl={fotoInfra2}
                    onChange={setFotoInfra2}
                  />
                </div>
              </div>

              {/* Section 7: Identificação do Promotor / Requerente */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#1054A3] uppercase tracking-wider border-b pb-1.5">7. Dados do Promotor / Director / Coordenador</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div data-field-key="promotorNome">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nome Completo do Director / Promotor *</label>
                    <input
                      type="text"
                      placeholder="Ex: Professor António Domingos Manuel"
                      value={promotorNome}
                      onChange={(e) => {
                        setPromotorNome(e.target.value);
                        if (invalidFieldKey === 'promotorNome') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'promotorNome' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Cargo do Responsável</label>
                    <input
                      type="text"
                      placeholder="Ex: Director Geral / Coordenador"
                      value={directorCargo}
                      onChange={(e) => setDirectorCargo(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                  <div data-field-key="promotorDoc">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nº do B.I. ou NIF da Entidade *</label>
                    <input
                      type="text"
                      placeholder="Ex: 004928123LA042"
                      value={promotorDoc}
                      onChange={(e) => {
                        setPromotorDoc(e.target.value);
                        if (invalidFieldKey === 'promotorDoc') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'promotorDoc' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div data-field-key="promotorTelefone">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Telefone do Requerente *</label>
                    <input
                      type="tel"
                      placeholder="Ex: +244 923 000 000"
                      value={promotorTelefone}
                      onChange={(e) => {
                        setPromotorTelefone(e.target.value);
                        if (invalidFieldKey === 'promotorTelefone') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'promotorTelefone' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Email do Promotor / Responsável</label>
                    <input
                      type="email"
                      placeholder="Ex: promotor.educacao@gmail.com"
                      value={promotorEmail}
                      onChange={(e) => setPromotorEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Notas / Justificação do Pedido</label>
                    <textarea
                      rows={2}
                      placeholder="Descreva resumidamente os objetivos da instituição, autorizações prévias do MED e plano de acolhimento pedagógico..."
                      value={observacoesRequerimento}
                      onChange={(e) => setObservacoesRequerimento(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Seção 4: Documento Anexo em PDF (Opcional) */}
              <div className="border border-slate-200 bg-slate-50/80 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-100 text-[#1054A3] rounded-lg">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                        Documento Comprovativo em PDF
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Alvará prévio, termo de responsabilidade, projeto pedagógico ou croquis (Formato .PDF, até 15 MB).
                      </p>
                    </div>
                  </div>
                  <span className="self-start sm:self-auto text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 tracking-wider">
                    Opcional
                  </span>
                </div>

                {pdfErro && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700">
                    {pdfErro}
                  </div>
                )}

                <label className="border-2 border-dashed border-slate-300 hover:border-[#1054A3] hover:bg-white transition-all rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer group bg-white/60">
                  <input 
                    type="file" 
                    accept=".pdf,application/pdf"
                    multiple
                    onChange={handleFilePdfSelect}
                    className="hidden" 
                  />
                  <Upload className="w-6 h-6 text-slate-400 group-hover:text-[#1054A3] transition-colors mb-1.5" />
                  <span className="text-xs font-bold text-slate-700 group-hover:text-[#1054A3]">
                    {pdfAnexos.length > 0 ? 'Clique para adicionar mais documentos PDF' : 'Clique para selecionar um ou mais ficheiros PDF'}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">
                    Submissão opcional — Pode anexar mais de um documento (.PDF, até 15 MB cada).
                  </span>
                </label>

                {pdfAnexos.length > 0 && (
                  <div className="space-y-2">
                    {pdfAnexos.map((anx) => (
                      <div key={anx.id} className="bg-white border border-emerald-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-emerald-700" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-extrabold text-slate-900 truncate" title={anx.nome}>
                                {anx.nome}
                              </p>
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 shrink-0">
                                PDF Anexado
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                              Tamanho: {anx.tamanho}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={anx.dataUrl}
                            download={anx.nome}
                            className="p-1.5 text-slate-600 hover:text-[#1054A3] hover:bg-slate-100 rounded-lg transition-colors"
                            title="Ver / Descarregar documento"
                          >
                            <FileDown className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setPdfAnexos(prev => prev.filter(item => item.id !== anx.id))}
                            className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover ficheiro PDF"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {formErro && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs font-bold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formErro}</span>
                </div>
              )}

              {/* Submit triggers */}
              <div className="border-t border-[#DEE2E6] pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => { setFormErro(null); setInvalidFieldKey(undefined); setExibirModalAdicionar(false); }}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-slate-800 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-[#1054A3] hover:bg-[#0c3f7c] disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer flex items-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  {isSubmitting ? 'A processar e otimizar anexos...' : 'Submeter Requerimento & Gerar Protocolo'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* MODAL OFICIAL DE PROTOCOLO GERADO */}
      {protocoloGerado && (
        <div id="school-protocol-receipt-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          {/* Backdrop */}
          <div className="fixed inset-0" onClick={() => setProtocoloGerado(null)}></div>
          {/* Modal Container */}
          <div className="relative bg-white rounded-xl shadow-2xl border border-[#DEE2E6] w-full max-w-xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 flex flex-col my-8">
            <div className="bg-[#1054A3] text-white p-5 flex items-center justify-between">
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 bg-blue-800 text-[10px] text-blue-200 font-extrabold uppercase rounded-full tracking-wider">
                  Protocolo Oficial Municipal Emitido
                </span>
                <h3 className="text-base sm:text-lg font-bold tracking-tight leading-none text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                  Comprovativo de Pedido de Registo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setProtocoloGerado(null)}
                className="p-1.5 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-5 text-left text-xs text-slate-700">
              
              {/* Protocol Badge */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-2">
                <span className="text-[10px] uppercase font-extrabold text-slate-500 tracking-wider">Número de Protocolo para Acompanhamento:</span>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-xl sm:text-2xl font-black font-mono text-[#1054A3] tracking-wider">
                    {protocoloGerado.protocolo}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopiarProtocolo(protocoloGerado.protocolo)}
                    className="p-2 bg-white border border-slate-300 rounded-lg hover:bg-blue-50 text-slate-700 hover:text-[#1054A3] transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                    title="Copiar código de protocolo"
                  >
                    {protocoloCopiado ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-600">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Guarde este número para consultar o estado do seu processo no <strong>Portal de Serviços e Protocolos</strong>.
                </p>
              </div>

              {/* Protocol Details */}
              <div className="bg-slate-50 rounded-lg p-4 space-y-2 border border-slate-100 text-xs">
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-bold">Serviço Solicitado:</span>
                  <span className="font-bold text-slate-800 text-right">{protocoloGerado.assunto}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-bold">Destinatário:</span>
                  <span className="font-bold text-[#1054A3] text-right">{protocoloGerado.setorResponsavel}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-bold">Requerente:</span>
                  <span className="font-bold text-slate-800">{protocoloGerado.cidadaoNome}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-bold">Instituição Solicitada:</span>
                  <span className="font-bold text-slate-800">{protocoloGerado.dadosCriacaoEntidade?.nomeEntidade}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-bold">Localização:</span>
                  <span className="font-medium text-slate-800">Distrito do {protocoloGerado.distrito}, Bairro {protocoloGerado.bairro}</span>
                </div>
                {(protocoloGerado.fichaOficialPdf || protocoloGerado.documentoPdf) && (
                  <div className="flex flex-wrap items-center justify-between border-b pb-1.5 bg-emerald-50/80 -mx-4 px-4 py-2 gap-2">
                    <span className="text-emerald-800 font-bold flex items-center gap-1.5 text-xs">
                      <Paperclip className="w-3.5 h-3.5 text-emerald-700" />
                      Ficha Oficial de Licenciamento Escolar (PDF):
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const opts = converterProtocoloParaPdfOptions(protocoloGerado);
                        descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${protocoloGerado.protocolo}.pdf`);
                      }}
                      className="font-bold text-white bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg flex items-center gap-1 text-xs cursor-pointer shadow-xs transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Descarregar Ficha Oficial (PDF)
                    </button>
                  </div>
                )}
                <div className="flex justify-between pt-0.5">
                  <span className="text-slate-500 font-bold">Estado Atual:</span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <Clock className="w-3.5 h-3.5" />
                    Pendente de Análise & Vistoria Escolar
                  </span>
                </div>
              </div>

              {/* Instructions on Next Steps */}
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg space-y-1.5 text-[11px] text-blue-900 leading-relaxed">
                <p className="font-bold">Próximos Passos Obrigatórios:</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-700">
                  <li>Os técnicos da Direção Municipal da Educação agendarão a <strong>vistoria de habitabilidade e condições de segurança</strong>.</li>
                  <li>Deverá apresentar os comprovativos de habilitações do corpo docente e alvará de construção/utilização do imóvel.</li>
                  <li>Após parecer favorável, a escola receberá o seu número de ordem e será integrada no mapa e catálogo municipal.</li>
                </ul>
              </div>

            </div>

            <div className="border-t border-[#DEE2E6] p-4 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] text-slate-500 font-bold uppercase">
                Administração Municipal de Cacuaco
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const codigo = protocoloGerado.protocolo;
                    setProtocoloGerado(null);
                    navigate(`/contactos?tab=protocolo&codigo=${encodeURIComponent(codigo)}`);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" />
                  Acompanhar Andamento
                </button>
                <button
                  type="button"
                  onClick={() => setProtocoloGerado(null)}
                  className="px-5 py-2 bg-[#1054A3] hover:bg-[#0c3f7c] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-sm"
                >
                  Concluir e Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
