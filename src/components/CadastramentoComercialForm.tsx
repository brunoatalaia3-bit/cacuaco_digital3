import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Send, RotateCcw, Download, Smartphone, AlertCircle, Search, Copy, Check } from 'lucide-react';
import { 
  createNewProtocol, 
  ProtocolItem, 
  saveCadastramentoComercial, 
  addComunicadoInstitucional 
} from '../data/municipalStore';
import { addDirecaoEntidade, getDefaultDirectorPhoto, getDefaultDirecaoPhotos } from '../data/direcoesEntidadesData';
import { apiCriarInstituicao } from '../services/apiConfig';
import { 
  descarregarSomenteFichaOficial, 
  converterProtocoloParaPdfOptions 
} from '../utils/pdfDocumentGenerator';
import {
  getIdentidadeDirecao,
  getSchemaCondicionalCategoria,
  normalizarProtocoloParaFicha
} from '../data/direcoesFormulariosSchema';
import { CondicionalCamposForm } from './common/CondicionalCamposForm';
import { FotoSlotMatrix4 } from './common/FotoSlotMatrix4';
import { FichaInstitucionalResponsiva } from './common/FichaInstitucionalResponsiva';
import { scrollToInvalidFormField } from '../utils/formValidation';
import { otimizarDataUrlImagem } from '../utils/imageOptimizer';

const CATEGORIAS_COMERCIAIS = [
  { id: 'loja', label: 'Loja Comercial' },
  { id: 'mercado', label: 'Praça / Mercado Municipal' },
  { id: 'cantina', label: 'Cantina / Minimercado' },
  { id: 'armazem', label: 'Armazém / Depósito' },
  { id: 'restaurante', label: 'Restaurante / Lanchonete' },
  { id: 'empresa', label: 'Empresa / Prestador de Serviços' },
  { id: 'igreja', label: 'Igreja / Local de Culto' },
  { id: 'outro', label: 'Outro Estabelecimento Económico' }
];

interface CadastramentoComercialFormProps {
  onCancel?: () => void;
}

export const CadastramentoComercialForm: React.FC<CadastramentoComercialFormProps> = ({ onCancel }) => {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [generatedProtocol, setGeneratedProtocol] = useState<ProtocolItem | null>(null);
  const [protocoloCopiado, setProtocoloCopiado] = useState(false);
  const [formErro, setFormErro] = useState<string | null>(null);
  const [invalidFieldKey, setInvalidFieldKey] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fotoErroValidacao, setFotoErroValidacao] = useState(false);

  const identidade = useMemo(() => getIdentidadeDirecao('promocao'), []);

  // Categoria Comercial (Funil Condicional)
  const [cadCategoria, setCadCategoria] = useState<string>('loja');
  const schemaCondicional = useMemo(
    () => getSchemaCondicionalCategoria('promocao', cadCategoria),
    [cadCategoria]
  );

  // Estados do formulário
  const [cadDenominacao, setCadDenominacao] = useState('');
  const [cadNif, setCadNif] = useState('');
  const [cadObjectoSocial, setCadObjectoSocial] = useState('');
  const [cadInicioActividade, setCadInicioActividade] = useState('');
  const [cadTipoImovel, setCadTipoImovel] = useState('');
  const [cadPagaIp, setCadPagaIp] = useState<'Sim' | 'Não' | ''>('');
  const [cadEpal, setCadEpal] = useState<'Sim' | 'Não' | ''>('');
  const [cadEnde, setCadEnde] = useState<'Sim' | 'Não' | ''>('');
  const [cadRecolhaLixo, setCadRecolhaLixo] = useState<'Sim' | 'Não' | ''>('');
  const [cadEmpresaLixo, setCadEmpresaLixo] = useState('');
  const [cadDistrito, setCadDistrito] = useState('Cacuaco Sede');
  const [cadBairro, setCadBairro] = useState('');
  const [cadRua, setCadRua] = useState('');
  const [cadHorario, setCadHorario] = useState('08:00 - 18:00 (Segunda a Sábado)');
  const [cadResponsavel, setCadResponsavel] = useState('');
  const [cadResponsavelCargo, setCadResponsavelCargo] = useState('Director / Gerente Comercial');
  const [cadTelefone, setCadTelefone] = useState('');
  const [cadEmail, setCadEmail] = useState('');

  // Campos Condicionais 1:1 + Indicador + Serviços + Infraestruturas
  const [camposValores, setCamposValores] = useState<Record<string, any>>({});
  const [servicosSelecionados, setServicosSelecionados] = useState<string[]>([]);
  const [infraSelecionadas, setInfraSelecionadas] = useState<string[]>([]);
  const [indicadorValor, setIndicadorValor] = useState('');
  const [indicadorRotulo, setIndicadorRotulo] = useState(
    () => getSchemaCondicionalCategoria('promocao', 'loja')?.rotuloIndicadorPadrao || 'Postos de Emprego'
  );

  // 4 Fotografias Obrigatórias
  const [directorFoto, setDirectorFoto] = useState('');
  const [foto1, setFoto1] = useState('');
  const [foto2, setFoto2] = useState('');
  const [foto3, setFoto3] = useState('');

  const handleAlterarCategoria = (novaCat: string) => {
    setCadCategoria(novaCat);
    const sch = getSchemaCondicionalCategoria('promocao', novaCat);
    setCamposValores({});
    setServicosSelecionados([]);
    setInfraSelecionadas([]);
    setIndicadorValor('');
    setIndicadorRotulo(sch?.rotuloIndicadorPadrao || 'Capacidade / Utentes');
  };

  const handleRestoreDefaultsFotos = () => {
    const defaults = getDefaultDirecaoPhotos(cadCategoria, 'promocao');
    setFoto1(defaults[0] || '');
    setFoto2(defaults[1] || '');
    setFoto3(defaults[2] || defaults[0] || '');
    if (!directorFoto) setDirectorFoto(getDefaultDirectorPhoto(0));
    setFotoErroValidacao(false);
  };

  const handleResetCadastramento = () => {
    const sch = getSchemaCondicionalCategoria('promocao', 'loja');
    setCadCategoria('loja');
    setCadDenominacao('');
    setCadNif('');
    setCadObjectoSocial('');
    setCadInicioActividade('');
    setCadTipoImovel('');
    setCadPagaIp('');
    setCadEpal('');
    setCadEnde('');
    setCadRecolhaLixo('');
    setCadEmpresaLixo('');
    setCadDistrito('Cacuaco Sede');
    setCadBairro('');
    setCadRua('');
    setCadHorario('08:00 - 18:00 (Segunda a Sábado)');
    setCadResponsavel('');
    setCadResponsavelCargo('Director / Gerente Comercial');
    setCadTelefone('');
    setCadEmail('');
    setCamposValores({});
    setServicosSelecionados([]);
    setInfraSelecionadas([]);
    setIndicadorValor('');
    setIndicadorRotulo(sch?.rotuloIndicadorPadrao || 'Postos de Emprego');
    setDirectorFoto('');
    setFoto1('');
    setFoto2('');
    setFoto3('');
    setFormErro(null);
    setInvalidFieldKey(undefined);
    setIsSubmitting(false);
    setFotoErroValidacao(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormErro(null);
    setInvalidFieldKey(undefined);
    setFotoErroValidacao(false);

    const failValidation = (fieldKey: string, message: string) => {
      setInvalidFieldKey(fieldKey);
      setFormErro(message);
      scrollToInvalidFormField(formRef.current, fieldKey);
    };

    if (!cadDenominacao.trim()) {
      failValidation('denominacao', 'Por favor, informe a Denominação Fiscal / Comercial do estabelecimento.');
      return;
    }
    if (!cadNif.trim()) {
      failValidation('nif', 'Por favor, informe o NIF (Número de Identificação Fiscal).');
      return;
    }
    if (!cadInicioActividade.trim()) {
      failValidation('inicioActividade', 'Por favor, informe a data de Início de Actividade.');
      return;
    }
    if (!cadObjectoSocial.trim()) {
      failValidation('objectoSocial', 'Por favor, informe o Objecto Social / Tipo de Actividade.');
      return;
    }
    if (!cadTipoImovel.trim()) {
      failValidation('tipoImovel', 'Por favor, selecione o regime do imóvel.');
      return;
    }
    if (!cadBairro.trim()) {
      failValidation('bairro', 'Por favor, informe o Bairro / Zona do estabelecimento.');
      return;
    }
    if (!cadResponsavel.trim()) {
      failValidation('responsavel', 'Por favor, informe o Nome do Director / Responsável.');
      return;
    }
    if (!cadTelefone.trim()) {
      failValidation('telefone', 'Por favor, informe o Telefone Principal de contacto.');
      return;
    }

    if (schemaCondicional) {
      for (const campo of schemaCondicional.camposEspecificos) {
        if (!campo.obrigatorio) continue;
        const val = camposValores[campo.chave];
        const vazio = Array.isArray(val) ? val.length === 0 : !String(val ?? '').trim();
        if (vazio) {
          failValidation(`campo-${campo.chave}`, `Preencha o campo obrigatório para ${schemaCondicional.label}: "${campo.label}".`);
          return;
        }
      }
    }

    if (!indicadorValor.trim()) {
      failValidation('indicadorValor', 'Informe o Valor do Indicador Principal para a Ficha Institucional.');
      return;
    }
    if (!indicadorRotulo.trim()) {
      failValidation('indicadorRotulo', 'Informe o Rótulo do Indicador Principal para a Ficha Institucional.');
      return;
    }

    if (servicosSelecionados.length === 0) {
      failValidation('servicos', 'Selecione ou adicione pelo menos 1 Serviço Oferecido pelo estabelecimento.');
      return;
    }

    if (infraSelecionadas.length === 0) {
      failValidation('infraestruturas', 'Selecione ou adicione pelo menos 1 Infraestrutura Disponível.');
      return;
    }

    if (!directorFoto.trim() || !foto1.trim() || !foto2.trim() || !foto3.trim()) {
      setFotoErroValidacao(true);
      failValidation('fotos', 'Todas as 4 fotografias são obrigatórias (Director, Foto 1 Capa, Foto 2 Infraestrutura e Foto 3 Espaço Complementar).');
      return;
    }

    setIsSubmitting(true);
    try {
      const cat = cadCategoria;
      const catLabel = CATEGORIAS_COMERCIAIS.find(c => c.id === cat)?.label || 'Estabelecimento Comercial';

      const camposEspecificosSerializados: Array<{ chave: string; label: string; valor: string }> = [];
      if (schemaCondicional) {
        schemaCondicional.camposEspecificos.forEach((campo) => {
          const raw = camposValores[campo.chave];
          const valStr = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
          if (!valStr) return;
          const valorFormatado =
            campo.unidade && !valStr.toLowerCase().includes(campo.unidade.toLowerCase())
              ? `${valStr} ${campo.unidade}`
              : valStr;
          camposEspecificosSerializados.push({
            chave: campo.chave,
            label: campo.label,
            valor: valorFormatado
          });
        });
      }

      const extrasFiscais: Array<{ chave: string; label: string; valor: string }> = [
        { chave: 'nif', label: 'NIF Fiscal', valor: cadNif.trim() },
        { chave: 'ramo_atividade', label: 'Objecto Social / Actividade', valor: cadObjectoSocial.trim() || catLabel },
        { chave: 'inicio_actividade', label: 'Início de Actividade', valor: cadInicioActividade || 'Imediato' },
        { chave: 'tipo_imovel', label: 'Regime do Imóvel', valor: cadTipoImovel || 'Imóvel Comercial' },
        { chave: 'paga_ip', label: 'Imposto Predial (IP)', valor: cadPagaIp || 'Declarado' },
        { chave: 'epal', label: 'Água Potável (EPAL)', valor: cadEpal || 'Não especificado' },
        { chave: 'ende', label: 'Energia Eléctrica (ENDE)', valor: cadEnde || 'Não especificado' },
        {
          chave: 'recolha_lixo',
          label: 'Recolha de Resíduos',
          valor: `${cadRecolhaLixo || 'Não especificado'}${cadEmpresaLixo ? ` (${cadEmpresaLixo})` : ''}`
        }
      ];
      extrasFiscais.forEach((item) => {
        if (!camposEspecificosSerializados.some(c => c.chave === item.chave)) {
          camposEspecificosSerializados.push(item);
        }
      });

      const [directorFotoFinal, foto1Opt, foto2Opt, foto3Opt] = await Promise.all([
        otimizarDataUrlImagem(directorFoto.trim()),
        otimizarDataUrlImagem(foto1.trim()),
        otimizarDataUrlImagem(foto2.trim()),
        otimizarDataUrlImagem(foto3.trim())
      ]);
      const infraPhotosFinal = [foto1Opt, foto2Opt, foto3Opt];

      const dadosCriacaoEntidade = {
        direcaoId: 'promocao',
        tipoEntidade: cat as any,
        nomeEntidade: cadDenominacao.trim(),
        sigla: cadDenominacao.trim().slice(0, 8).toUpperCase(),
        distrito: cadDistrito,
        bairro: cadBairro.trim(),
        rua: cadRua.trim() || 'Principal',
        responsavelNome: cadResponsavel.trim(),
        responsavelCargo: cadResponsavelCargo.trim() || 'Titular / Gerente Comercial',
        responsavelFoto: directorFotoFinal,
        director: {
          nome: cadResponsavel.trim(),
          cargo: cadResponsavelCargo.trim() || 'Titular / Gerente Comercial',
          fotoUrl: directorFotoFinal,
          foto: directorFotoFinal
        },
        telefone: cadTelefone.trim(),
        email: cadEmail.trim() || undefined,
        categoria: catLabel,
        ramoAtividade: cadObjectoSocial.trim() || catLabel,
        nif: cadNif.trim(),
        inicioActividade: cadInicioActividade || 'Imediato',
        tipoImovel: cadTipoImovel || 'Imóvel Comercial',
        pagaIp: cadPagaIp || 'Declarado',
        epal: cadEpal || 'Sim',
        ende: cadEnde || 'Sim',
        recolhaLixo: cadRecolhaLixo || 'Sim',
        empresaLixo: cadEmpresaLixo,
        tipoGestao: 'privada' as const,
        turnosOuHorario: [cadHorario.trim() || '08:00 - 18:00'],
        indicadorPrincipal: {
          valor: indicadorValor.trim(),
          rotulo: indicadorRotulo.trim()
        },
        camposEspecificos: camposEspecificosSerializados,
        cursosOuServicos: servicosSelecionados,
        infraestruturas: infraSelecionadas,
        foto_url: infraPhotosFinal[0],
        imagens: infraPhotosFinal,
        observacoesTecnicas: `Ficha cadastral de estabelecimento comercial (${catLabel}) sob NIF ${cadNif.trim()}. Actividade: ${cadObjectoSocial.trim() || catLabel}. Requerente: ${cadResponsavel.trim()} (${cadTelefone.trim()}).`
      };

      const resumoCampos = camposEspecificosSerializados
        .map(c => `- ${c.label}: ${c.valor}`)
        .join('\n');

      const created = createNewProtocol({
        cidadaoNome: cadResponsavel.trim(),
        cidadaoEmail: cadEmail.trim() || undefined,
        cidadaoTelefone: cadTelefone.trim(),
        bi: cadNif.trim(),
        distrito: cadDistrito,
        bairro: cadBairro.trim(),
        tipoPedido: 'Requerimento de Criação de Entidade',
        categoria: identidade.nomeOficial,
        canalOrigem: 'cadastramento',
        skipComunicado: true,
        prioridade: 'Alta',
        assunto: `Cadastramento & Licenciamento Comercial (${catLabel}): ${cadDenominacao.trim()}`,
        mensagem: `FICHA DE CADASTRAMENTO DE ESTABELECIMENTO COMERCIAL (${catLabel}):\n- Denominação Comercial: ${cadDenominacao.trim()}\n- Indicador Principal: ${indicadorRotulo.trim()} = ${indicadorValor.trim()}\n${resumoCampos}\n- Localização: ${cadDistrito}, Bairro ${cadBairro.trim()}, Rua/Ref: ${cadRua.trim() || 'Principal'}\n- Responsável: ${cadResponsavel.trim()} (${cadTelefone.trim()}${cadEmail ? ` / ${cadEmail}` : ''})`,
        dadosCriacaoEntidade,
        consentimentoDados: true
      });

      addDirecaoEntidade('promocao', {
        dirId: 'promocao',
        nome: cadDenominacao.trim(),
        categoria: cat,
        categoriaLabel: catLabel,
        tipoGestao: 'privada',
        distrito: cadDistrito,
        bairro: cadBairro.trim(),
        rua: cadRua.trim() || undefined,
        responsavelNome: cadResponsavel.trim(),
        responsavelCargo: cadResponsavelCargo.trim() || 'Titular / Gerente Comercial',
        responsavelFoto: directorFotoFinal,
        fotoUrl: directorFotoFinal,
        director: {
          nome: cadResponsavel.trim(),
          cargo: cadResponsavelCargo.trim() || 'Titular / Gerente Comercial',
          fotoUrl: directorFotoFinal,
          foto: directorFotoFinal
        },
        telefone: cadTelefone.trim(),
        email: cadEmail.trim() || undefined,
        horario: cadHorario.trim() || '08:00 - 18:00',
        status: 'Regularizado',
        indicadorPrincipal: {
          valor: indicadorValor.trim(),
          rotulo: indicadorRotulo.trim()
        },
        camposEspecificos: camposEspecificosSerializados,
        servicos: servicosSelecionados,
        infraestruturas: infraSelecionadas,
        infrastructurePhotos: infraPhotosFinal,
        imagens: infraPhotosFinal,
        detalhesTexto: `Estabelecimento comercial (${catLabel}) cadastrado formalmente sob o NIF ${cadNif.trim()}.`,
        nifOuAlvara: cadNif.trim()
      });

      // 1. Guardar no Firestore na coleção de cadastramentos_comerciais
      saveCadastramentoComercial({
        id: `cad-${Date.now()}`,
        protocolo: created.protocolo,
        razaoSocial: cadDenominacao.trim(),
        nomeFantasia: cadDenominacao.trim(),
        nif: cadNif.trim(),
        ramoAtividade: cadObjectoSocial.trim() || catLabel,
        tipoEstabelecimento: cat,
        distrito: cadDistrito,
        bairro: cadBairro.trim(),
        rua: cadRua.trim() || '',
        responsavelNome: cadResponsavel.trim(),
        telefone: cadTelefone.trim(),
        email: cadEmail.trim() || '',
        estado: 'Pendente_Validacao',
        dataSubmissao: new Date().toLocaleDateString('pt-PT')
      });

      // 2. Registar no catálogo unificado
      apiCriarInstituicao({
        id: `inst-com-${Date.now()}`,
        nome: cadDenominacao.trim(),
        categoria: (cat === 'mercado' ? 'mercado' : cat === 'cantina' ? 'cantina' : cat === 'armazem' ? 'armazem' : 'outra') as any,
        sigla: cadDenominacao.trim().slice(0, 8).toUpperCase(),
        tipo_gestao: 'privada',
        nivel_ensino_ou_especialidade: cadObjectoSocial.trim() || catLabel,
        area_setorial: 'Serviços Municipais',
        distrito: cadDistrito,
        bairro: cadBairro.trim(),
        rua: cadRua.trim() || '',
        responsavel_nome: cadResponsavel.trim(),
        responsavel_cargo: cadResponsavelCargo.trim() || 'Gerente / Proprietário',
        telefone: cadTelefone.trim(),
        email: cadEmail.trim() || '',
        foto_url: infraPhotosFinal[0],
        imagens: infraPhotosFinal,
        status_operacional: 'Ativa',
        approval_status: 'Pendente'
      }).catch(() => {});

      // 3. Emitir comunicação única por SMS institucional com dados + Ficha Oficial vinculada (visível para Atendente Geral e Direção)
      addComunicadoInstitucional({
        protocolo: created.protocolo,
        fluxo: 'instituicao_para_direcao',
        canal: 'sms',
        urgencia: 'Prioritária',
        remetenteNome: cadResponsavel.trim(),
        remetenteCargo: cadResponsavelCargo.trim() || 'Titular / Gerente Comercial',
        remetenteTelefone: cadTelefone.trim(),
        remetenteEmail: cadEmail.trim() || undefined,
        destinatarioTipo: 'direcao_setorial',
        destinatarioNome: identidade.nomeOficial,
        direcaoDestinoId: 'promocao',
        direcaoDestinoNome: identidade.nomeOficial,
        visivelAtendenteGeral: true,
        tipoComunicado: 'SMS de Cadastramento Comercial',
        assunto: `Novo Cadastramento: ${cadDenominacao.trim()} (${catLabel})`,
        mensagem: `Estabelecimento "${cadDenominacao.trim()}" (NIF: ${cadNif.trim()}) submeteu ficha cadastral para o distrito ${cadDistrito}, Bairro ${cadBairro.trim()}. Protocolo oficial: ${created.protocolo}.`,
        documentoPdf: created.documentoPdf,
        fichaOficialPdf: created.fichaOficialPdf,
        documentoAnexo: created.documentoAnexo,
        anexos: created.anexos,
        fotoUrl: infraPhotosFinal[0],
        cidadaoNome: cadResponsavel.trim(),
        cidadaoTelefone: cadTelefone.trim(),
        cidadaoBairro: `${cadDistrito} • ${cadBairro.trim()}`,
        protocoloOriginal: created.protocolo,
        smsEntregue: true,
        smsNumeroDestino: cadTelefone.trim()
      });

      setGeneratedProtocol(created);
      setSubmitted(true);
    } catch (err) {
      console.error('Erro ao submeter cadastramento comercial:', err);
      setFormErro('Ocorreu um erro ao submeter o cadastramento. Verifique os dados e fotografias e tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted && generatedProtocol) {
    const handleDownloadPdf = () => {
      const pdfOpts = converterProtocoloParaPdfOptions(generatedProtocol);
      const pdfNome = `Ficha_Oficial_${identidade.sigla}_${generatedProtocol.protocolo}.pdf`;
      descarregarSomenteFichaOficial(pdfOpts, pdfNome);
    };

    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-sm space-y-6 max-w-4xl mx-auto my-4 animate-in fade-in duration-300">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 inline-block">
              Registo Efetuado · Ficha Oficial Emitida
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900">
              Cadastramento Comercial Submetido com Sucesso!
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-lg mx-auto">
              A ficha do estabelecimento <strong className="text-slate-900">{cadDenominacao}</strong> deu entrada formal na {identidade.nomeOficial}.
            </p>
          </div>

          {/* CÓDIGO DO PROTOCOLO */}
          <div className="bg-slate-50 border-2 border-dashed rounded-xl p-4 max-w-md mx-auto space-y-1.5" style={{ borderColor: `${identidade.corHex}55` }}>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Número Oficial de Protocolo
            </span>
            <div className="flex items-center justify-center gap-2">
              <div className="font-mono font-black text-xl sm:text-2xl tracking-wide" style={{ color: identidade.corHex }}>
                {generatedProtocol.protocolo}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(generatedProtocol.protocolo);
                  setProtocoloCopiado(true);
                  setTimeout(() => setProtocoloCopiado(false), 2000);
                }}
                className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-md cursor-pointer text-slate-600"
                title="Copiar código"
              >
                {protocoloCopiado ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Guarde este código para acompanhar o andamento do processo no Portal do Cidadão.
            </p>
          </div>

          {/* ALERTA DE NOTIFICAÇÃO SMS */}
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 text-left text-xs text-emerald-900 flex items-start gap-3 max-w-2xl mx-auto">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <strong className="font-extrabold text-emerald-950">Notificação por SMS Emitida</strong>
                <span className="text-[10px] font-mono bg-white px-2 py-0.2 rounded text-emerald-700 font-bold border border-emerald-200">
                  SMS · Registada
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-emerald-800">
                Uma mensagem SMS de confirmação com os dados da ficha e o número de protocolo foi enviada para o seu contacto <strong className="font-mono text-emerald-950">{cadTelefone}</strong>.
              </p>
            </div>
          </div>

          {/* BOTÕES DE AÇÃO */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition-all cursor-pointer shadow-md inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Descarregar Ficha Oficial (PDF)
            </button>

            <button
              type="button"
              onClick={() => navigate(`/contactos?tab=protocolo&codigo=${encodeURIComponent(generatedProtocol.protocolo)}`)}
              className="px-5 py-2.5 text-white font-bold rounded-xl text-xs transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              style={{ backgroundColor: identidade.corHex }}
            >
              <Search className="w-4 h-4" />
              Acompanhar Andamento
            </button>

            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setGeneratedProtocol(null);
                handleResetCadastramento();
              }}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-all cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4 text-slate-600" />
              Novo Cadastramento
            </button>
          </div>
        </div>

        {/* PRÉ-VISUALIZAÇÃO RESPONSIVA DA FICHA INSTITUCIONAL COM IDENTIDADE COMERCIAL */}
        <div className="pt-4 border-t border-slate-200 text-left">
          <FichaInstitucionalResponsiva
            dados={normalizarProtocoloParaFicha(generatedProtocol)}
            embedded
          />
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6 max-w-4xl mx-auto text-left animate-in fade-in duration-300">
      {/* BANNER PRINCIPAL DO FORMULÁRIO COM IDENTIDADE COMERCIAL */}
      <div
        className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 shadow-xs border-t-8 space-y-1"
        style={{ borderTopColor: identidade.corHex }}
      >
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
          Administração Municipal de Cacuaco · {identidade.sigla}
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          {identidade.tituloFicha}
        </h2>
        <p className="text-xs font-semibold" style={{ color: identidade.corHex }}>
          {identidade.nomeOficial}
        </p>
      </div>

      {formErro && (
        <div className="bg-rose-50 border border-rose-300 text-rose-800 p-3.5 rounded-xl flex items-center gap-2.5 text-xs font-bold">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{formErro}</span>
        </div>
      )}

      {/* CARD 0: FUNIL CONDICIONAL — ESCOLHA DO TIPO DE ESTABELECIMENTO */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div
          className="text-white px-5 py-3 font-bold text-xs uppercase tracking-wider"
          style={{ backgroundColor: identidade.corHex }}
        >
          1. Tipologia do Estabelecimento
        </div>
        <div className="p-5 space-y-3">
          <label className="block text-xs font-bold text-slate-800">
            Selecione a categoria exata do estabelecimento *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CATEGORIAS_COMERCIAIS.map((cat) => {
              const active = cadCategoria === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleAlterarCategoria(cat.id)}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  style={active ? { backgroundColor: identidade.corHex, borderColor: identidade.corHex } : undefined}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* CARD 1: DADOS DA EMPRESA / ESTABELECIMENTO */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-5 py-3 font-bold text-xs uppercase tracking-wider">
          2. Dados da Empresa / Estabelecimento
        </div>
        <div className="p-5 sm:p-6 space-y-4">
          <div data-field-key="denominacao">
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Denominação Fiscal de Cacuaco / Comercial *
            </label>
            <input
              type="text"
              value={cadDenominacao}
              onChange={(e) => setCadDenominacao(e.target.value)}
              placeholder="Ex: Comercial Cacuaco & Filhos, Lda"
              className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all ${
                invalidFieldKey === 'denominacao' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div data-field-key="nif">
              <label className="block text-xs font-bold text-slate-800 mb-1">
                NIF (Número de Identificação Fiscal) *
              </label>
              <input
                type="text"
                value={cadNif}
                onChange={(e) => setCadNif(e.target.value)}
                placeholder="Ex: 5417009823"
                className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all ${
                  invalidFieldKey === 'nif' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
            </div>

            <div data-field-key="inicioActividade">
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Início de Actividade *
              </label>
              <input
                type="date"
                value={cadInicioActividade}
                onChange={(e) => setCadInicioActividade(e.target.value)}
                className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all ${
                  invalidFieldKey === 'inicioActividade' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
            </div>
          </div>

          <div data-field-key="objectoSocial">
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Objecto Social / Tipo de Actividade *
            </label>
            <input
              type="text"
              value={cadObjectoSocial}
              onChange={(e) => setCadObjectoSocial(e.target.value)}
              placeholder="Ex: Comércio a retalho de produtos alimentares, restauração e bebidas"
              className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all ${
                invalidFieldKey === 'objectoSocial' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
          </div>
        </div>
      </div>

      {/* CARD 2: SOBRE O IMÓVEL */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-5 py-3 font-bold text-xs uppercase tracking-wider">
          3. Sobre o Imóvel
        </div>
        <div className="p-5 sm:p-6 space-y-4">
          <div data-field-key="tipoImovel">
            <label className="block text-xs font-bold text-slate-800 mb-2">
              O imóvel é: *
            </label>
            <select
              value={cadTipoImovel}
              onChange={(e) => setCadTipoImovel(e.target.value)}
              className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all cursor-pointer ${
                invalidFieldKey === 'tipoImovel' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
              }`}
            >
              <option value="">Seleccionar...</option>
              <option value="Próprio">Próprio</option>
              <option value="Arrendado">Arrendado</option>
              <option value="Cedido">Cedido / Comodato</option>
              <option value="Concessionado">Concessionado pela Administração</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
        </div>
      </div>

      {/* CARD 3: IMPOSTO PREDIAL & SERVIÇOS BÁSICOS */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-5 py-3 font-bold text-xs uppercase tracking-wider">
          4. Imposto Predial & Serviços Básicos
        </div>
        <div className="p-5 sm:p-6 divide-y divide-slate-200">
          {/* Imposto Predial */}
          <div className="pb-4 flex items-center justify-between text-xs">
            <span className="text-slate-800 font-bold">Imposto Predial (Paga o IP?)</span>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                <input
                  type="radio"
                  name="pagaIp"
                  value="Sim"
                  checked={cadPagaIp === 'Sim'}
                  onChange={() => setCadPagaIp('Sim')}
                  className="w-4 h-4 text-[#0F52BA] focus:ring-[#0F52BA]"
                />
                <span>Sim</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                <input
                  type="radio"
                  name="pagaIp"
                  value="Não"
                  checked={cadPagaIp === 'Não'}
                  onChange={() => setCadPagaIp('Não')}
                  className="w-4 h-4 text-[#0F52BA] focus:ring-[#0F52BA]"
                />
                <span>Não</span>
              </label>
            </div>
          </div>

          {/* Conexões de Água & Energia */}
          <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-800 font-bold">EPAL (Água Potável)</span>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="epal"
                    value="Sim"
                    checked={cadEpal === 'Sim'}
                    onChange={() => setCadEpal('Sim')}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Sim</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="epal"
                    value="Não"
                    checked={cadEpal === 'Não'}
                    onChange={() => setCadEpal('Não')}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Não</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-800 font-bold">ENDE (Energia Eléctrica)</span>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="ende"
                    value="Sim"
                    checked={cadEnde === 'Sim'}
                    onChange={() => setCadEnde('Sim')}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Sim</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="ende"
                    value="Não"
                    checked={cadEnde === 'Não'}
                    onChange={() => setCadEnde('Não')}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Não</span>
                </label>
              </div>
            </div>
          </div>

          {/* Recolha de Lixo */}
          <div className="pt-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-800 font-bold">Empresa de recolha de lixo</span>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="recolhaLixo"
                    value="Sim"
                    checked={cadRecolhaLixo === 'Sim'}
                    onChange={() => setCadRecolhaLixo('Sim')}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Sim</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="recolhaLixo"
                    value="Não"
                    checked={cadRecolhaLixo === 'Não'}
                    onChange={() => {
                      setCadRecolhaLixo('Não');
                      setCadEmpresaLixo('');
                    }}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Não</span>
                </label>
              </div>
            </div>

            {cadRecolhaLixo === 'Sim' && (
              <div className="pt-2 border-t border-slate-200 space-y-2 animate-in fade-in duration-200">
                <label className="block text-xs font-bold text-slate-800">
                  Se <strong>Sim</strong>, qual Empresa de recolha de lixo?
                </label>
                <select
                  value={cadEmpresaLixo}
                  onChange={(e) => setCadEmpresaLixo(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:outline-none cursor-pointer"
                >
                  <option value="">Seleccionar...</option>
                  <option value="ELISAL">ELISAL</option>
                  <option value="Sambizanga Limpeza">Sambizanga Limpeza</option>
                  <option value="Recolha Comunitária">Recolha Comunitária Municipal</option>
                  <option value="Empresa Privada Contratada">Empresa Privada Contratada</option>
                  <option value="Outra">Outra</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CARD 4: LOCALIZAÇÃO & RESPONSÁVEL */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-5 py-3 font-bold text-xs uppercase tracking-wider">
          5. Localização e Contactos do Responsável
        </div>
        <div className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Distrito Urbano *</label>
              <select
                value={cadDistrito}
                onChange={(e) => setCadDistrito(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              >
                <option value="Cacuaco Sede">Cacuaco Sede</option>
                <option value="Kikolo">Kikolo</option>
                <option value="Mulenvos">Mulenvos</option>
              </select>
            </div>

            <div data-field-key="bairro">
              <label className="block text-xs font-bold text-slate-800 mb-1">Bairro / Zona *</label>
              <input
                type="text"
                value={cadBairro}
                onChange={(e) => setCadBairro(e.target.value)}
                placeholder="Ex: Bairro Comercial"
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none ${
                  invalidFieldKey === 'bairro' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Rua / Ponto de Referência</label>
              <input
                type="text"
                value={cadRua}
                onChange={(e) => setCadRua(e.target.value)}
                placeholder="Ex: Junto ao Mercado Central"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
            <div data-field-key="responsavel">
              <label className="block text-xs font-bold text-slate-800 mb-1">Nome do Director / Responsável *</label>
              <input
                type="text"
                value={cadResponsavel}
                onChange={(e) => setCadResponsavel(e.target.value)}
                placeholder="Ex: Manuel António Domingos"
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none ${
                  invalidFieldKey === 'responsavel' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
            </div>

            <div data-field-key="telefone">
              <label className="block text-xs font-bold text-slate-800 mb-1">Telefone Principal *</label>
              <input
                type="tel"
                value={cadTelefone}
                onChange={(e) => setCadTelefone(e.target.value)}
                placeholder="Ex: +244 923 000 000"
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none ${
                  invalidFieldKey === 'telefone' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">E-mail (Opcional)</label>
              <input
                type="email"
                value={cadEmail}
                onChange={(e) => setCadEmail(e.target.value)}
                placeholder="Ex: contacto@empresa.ao"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Cargo do Responsável</label>
              <input
                type="text"
                value={cadResponsavelCargo}
                onChange={(e) => setCadResponsavelCargo(e.target.value)}
                placeholder="Ex: Director / Gerente Comercial"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Horário de Atendimento</label>
              <input
                type="text"
                value={cadHorario}
                onChange={(e) => setCadHorario(e.target.value)}
                placeholder="Ex: 08:00 - 18:00 (Segunda a Sábado)"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* CARD 5: ESPECIFICAÇÕES TÉCNICAS CONDICIONAIS + INDICADOR + SERVIÇOS & INFRAESTRUTURAS */}
      {schemaCondicional && (
        <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
          <div
            className="text-white px-5 py-3 font-bold text-xs uppercase tracking-wider"
            style={{ backgroundColor: identidade.corHex }}
          >
            6. Dados Técnicos, Serviços & Infraestruturas ({schemaCondicional.label})
          </div>
          <div className="p-5 sm:p-6">
            <CondicionalCamposForm
              schema={schemaCondicional}
              valoresCampos={camposValores}
              onCampoChange={(chave, val) => setCamposValores(prev => ({ ...prev, [chave]: val }))}
              servicosSelecionados={servicosSelecionados}
              onServicosChange={setServicosSelecionados}
              infraestruturasSelecionadas={infraSelecionadas}
              onInfraestruturasChange={setInfraSelecionadas}
              indicadorValor={indicadorValor}
              onIndicadorValorChange={setIndicadorValor}
              indicadorRotulo={indicadorRotulo}
              onIndicadorRotuloChange={setIndicadorRotulo}
              corHex={identidade.corHex}
              invalidFieldKey={invalidFieldKey}
            />
          </div>
        </div>
      )}

      {/* CARD 6: GESTÃO FOTOGRÁFICA OBRIGATÓRIA DAS 4 IMAGENS */}
      <div data-field-key="fotos" className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div
          className="text-white px-5 py-3 font-bold text-xs uppercase tracking-wider"
          style={{ backgroundColor: identidade.corHex }}
        >
          7. Registo Fotográfico Obrigatório (4 Imagens)
        </div>
        <div className="p-5 sm:p-6">
          <FotoSlotMatrix4
            directorFoto={directorFoto}
            onDirectorFotoChange={setDirectorFoto}
            foto1={foto1}
            onFoto1Change={setFoto1}
            foto2={foto2}
            onFoto2Change={setFoto2}
            foto3={foto3}
            onFoto3Change={setFoto3}
            directorNomePreview={cadResponsavel}
            directorCargoPreview={cadResponsavelCargo}
            instituicaoNomePreview={cadDenominacao}
            corHex={identidade.corHex}
            erroValidacao={fotoErroValidacao}
            onRestoreDefaults={handleRestoreDefaultsFotos}
          />
        </div>
      </div>

      {formErro && (
        <div className="bg-rose-50 border border-rose-300 text-rose-800 p-3.5 rounded-xl flex items-center gap-2.5 text-xs font-bold">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{formErro}</span>
        </div>
      )}

      {/* BOTÕES DE NAVEGAÇÃO / AÇÕES */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-6 py-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold rounded-xl text-xs transition-all shadow-2xs cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-8 py-3 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-extrabold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{isSubmitting ? 'A Submeter...' : 'Submeter Cadastramento'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetCadastramento}
          disabled={isSubmitting}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 hover:underline flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Limpar formulário
        </button>
      </div>
    </form>
  );
};
