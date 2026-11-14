import React, { useState, useRef } from 'react';
import { 
  ShieldAlert, AlertTriangle, Flame, CloudRain, Car, ShieldCheck, 
  Phone, Radio, CheckCircle2, Upload, X, FileText, Bell, Clock, MapPin, Send, HelpCircle 
} from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { SectionTitle } from '../components/SectionTitle';
import { Button } from '../components/Button';
import { ImageDropzoneUploader } from '../components/common/ImageDropzoneUploader';
import { createNewProtocol, addComunicadoInstitucional } from '../data/municipalStore';

export const CmpcPage: React.FC = () => {
  // Form state for Comunicar Ocorrência
  const [tipoOcorrencia, setTipoOcorrencia] = useState('inundacao');
  const [distrito, setDistrito] = useState('sede');
  const [localizacao, setLocalizacao] = useState('');
  const [descricao, setDescricao] = useState('');
  const [nome, setNome] = useState('');
  const [contacto, setContacto] = useState('');
  const [urgente, setUrgente] = useState(false);
  const [fotoUrl, setFotoUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const [protocoloGerado, setProtocoloGerado] = useState<string>('');

  // Mock Data: Areas de Atuação
  const areasAtuacao = [
    {
      id: 'inundacoes',
      title: 'Inundações e Cheias',
      icon: CloudRain,
      color: 'text-blue-600 bg-blue-50 border-blue-200',
      desc: 'Monitorização contínua das bacias hidrográficas, valas de drenagem e zonas baixas costeiras do município de Cacuaco.'
    },
    {
      id: 'incendios',
      title: 'Incêndios e Riscos Industriais',
      icon: Flame,
      color: 'text-amber-600 bg-amber-50 border-amber-200',
      desc: 'Prevenção de fogos urbanos, comerciais e florestais, com fiscalização rigorosa de depósitos de combustível e polígons industriais.'
    },
    {
      id: 'tempestades',
      title: 'Tempestades e Ventos Fortes',
      icon: AlertTriangle,
      color: 'text-purple-600 bg-purple-50 border-purple-200',
      desc: 'Avisos prévios de intempéries costeiras, reforço de coberturas e assistência a famílias em áreas de encosta desprotegidas.'
    },
    {
      id: 'acidentes',
      title: 'Acidentes e Estruturas',
      icon: Car,
      color: 'text-red-600 bg-red-50 border-red-200',
      desc: 'Atuação em acidentes rodoviários de grandes proporções e desabamentos ou fissuras críticas em habitações precárias.'
    },
    {
      id: 'gestao-riscos',
      title: 'Gestão de Riscos',
      icon: ShieldCheck,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      desc: 'Mapeamento das zonas de risco do município, planeamento contingencial e ações preventivas de sensibilização comunitária.'
    }
  ];

  // Mock Data: Alertas e Comunicados
  const alertas = [
    {
      id: 'alt-1',
      nivel: 'AMARELO',
      data: '26 de Julho de 2026',
      titulo: 'Aviso Meteorológico: Precipitação Moderada a Forte nas Zonas Baixas de Cacuaco',
      descricao: 'A CMPC recomenda aos moradores das proximidades das valas de drenagem e linhas de escoamento de Cacuaco a desobstrução de sarjetas residenciais e cuidados acrescidos nas vias rodoviárias.',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300'
    },
    {
      id: 'alt-2',
      nivel: 'INFORMATIVO',
      data: '22 de Julho de 2026',
      titulo: 'Conclusão dos Trabalhos Preventivos na Vala Principal do Kicolo',
      descricao: 'Foi concluída a limpeza mecanizada de 4.5 km de valas de escoamento no Distrito Urbano do Kicolo, reduzindo substancialmente o risco de acumulação de águas pluviais.',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-300'
    },
    {
      id: 'alt-3',
      nivel: 'ALERTA PREVENTIVO',
      data: '15 de Julho de 2026',
      titulo: 'Campanha de Inspeção a Instalações Comerciais e Armazéns de Gás',
      descricao: 'Equipas conjuntas do Serviço de Proteção Civil e Bombeiros iniciam vistorias às condições de segurança contra incêndios no Polo Industrial dos Mulenvos de Baixo.',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300'
    }
  ];

  // Mock Data: Recomendações de Segurança
  const recomendacoes = [
    {
      titulo: 'Durante Chuvas Intensas e Inundações',
      dicas: [
        'Desligue o quadro elétrico geral da residência se a água entrar na habitação.',
        'Não tente atravessar valas ou correntes de água com veículos ou a pé.',
        'Mantenha crianças e idosos afastados de postes de iluminação e fios caídos.',
        'Tenha à mão uma lanterna e um estojo básico de primeiros socorros.'
      ]
    },
    {
      titulo: 'Prevenção de Incêndios Domésticos',
      dicas: [
        'Nunca deixe velas acesas sem vigilância, especialmente junto a cortinas.',
        'Verifique regularmente o estado do tubo flexível da botija de gás de cozinha.',
        'Não sobrecarregue fichas elétricas com múltiplos eletrodomésticos de alta potência.',
        'Em caso de fumo denso, gatinhe junto ao chão onde o ar é mais limpo.'
      ]
    },
    {
      titulo: 'Comunicação e Apoio Vizinho',
      dicas: [
        'Conheça o ponto de encontro seguro da sua rua ou bairro.',
        'Auxilie os vizinhos com mobilidade reduzida antes da chegada do socorro.',
        'Siga apenas as informações oficiais emitidas pela CMPC e pela Administração Municipal.'
      ]
    }
  ];

  // Handlers para o Upload
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmitOcorrencia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !contacto.trim() || !localizacao.trim()) {
      alert('Por favor preencha todos os campos obrigatórios.');
      return;
    }

    const randNum = Math.floor(100000 + Math.random() * 900000);
    const numProt = `CMPC-2026-${randNum}`;
    setProtocoloGerado(numProt);

    const distritoFormatado = distrito === 'sede' ? 'Cacuaco Sede' : distrito === 'kicolo' ? 'Kikolo' : 'Mulenvos';
    const tipoFormatado = tipoOcorrencia === 'inundacao' ? 'Inundação / Cheia' :
                          tipoOcorrencia === 'vala' ? 'Obstrução de Vala de Drenagem' :
                          tipoOcorrencia === 'incendio' ? 'Risco de Incêndio / Fios Expostos' :
                          tipoOcorrencia === 'desabamento' ? 'Risco de Desabamento' :
                          tipoOcorrencia === 'arvore' ? 'Queda de Árvore na Via' : 'Outra Ocorrência CMPC';

    const descCompleta = `[RELATO DE OCORRÊNCIA CMPC - PROTEÇÃO CIVIL]
• Tipo de Ocorrência: ${tipoFormatado}
• Distrito Urbano: ${distritoFormatado}
• Localização Exata: ${localizacao.trim()}
• Urgência / Risco Imediato de Vida: ${urgente ? 'SIM (PRIORIDADE MÁXIMA)' : 'NÃO'}
• Descrição dos Fatos: ${descricao.trim()}
• Comunicante: ${nome.trim()}
• Contacto Telefónico: ${contacto.trim()}`;

    // 1. Criar Protocolo oficial no sistema
    createNewProtocol({
      protocolo: numProt,
      cidadaoNome: nome.trim(),
      cidadaoTelefone: contacto.trim(),
      distrito: distritoFormatado,
      bairro: localizacao.trim(),
      tipoPedido: 'Denúncia / Proteção Civil (CMPC)',
      categoria: `Proteção Civil: ${tipoFormatado}`,
      prioridade: urgente ? 'Urgente' : 'Alta',
      assunto: `[CANAL DE DENÚNCIA / CMPC] ${tipoFormatado}: ${localizacao.trim()}`,
      mensagem: descCompleta,
      canalOrigem: 'cmpc',
      anexos: fotoUrl ? [{
        id: `anx-${Date.now()}`,
        nomeOriginal: 'evidencia_cmpc.webp',
        tamanhoFormatado: '180 KB',
        urlPreview: fotoUrl,
        tipoMime: 'image/webp'
      }] : []
    });

    // 2. Enviar SMS Oficial direto para o Balcão do Atendente (para triagem e reencaminhamento)
    try {
      addComunicadoInstitucional({
        protocolo: numProt,
        fluxo: 'instituicao_para_direcao',
        canal: 'sms',
        urgencia: urgente ? 'Urgente (Alerta SMS Imediato)' : 'Prioritária',
        remetenteNome: `${nome.trim()} (Munícipe)`,
        remetenteCargo: 'Comunicante CMPC',
        remetenteTelefone: contacto.trim(),
        destinatarioTipo: 'atendente',
        destinatarioNome: 'Balcão Único de Atendimento ao Munícipe',
        direcaoDestinoId: 'atendimento',
        direcaoDestinoNome: 'Balcão de Atendimento',
        tipoComunicado: 'SMS de Notificação de Protocolo',
        assunto: `[CMPC ${urgente ? 'URGENTE' : 'OCORRÊNCIA'}] ${numProt} - ${tipoFormatado}`,
        mensagem: descCompleta,
        cidadaoNome: nome.trim(),
        cidadaoTelefone: contacto.trim(),
        cidadaoBairro: localizacao.trim(),
        protocoloOriginal: numProt,
        smsEntregue: true,
        smsNumeroDestino: contacto.trim(),
        smsDataEntrega: new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
        status: 'Recebido'
      });
    } catch {}

    setSubmitted(true);
  };


  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 animate-in fade-in duration-200">
      
      {/* Breadcrumb Navigation */}
      <Breadcrumb 
        items={[
          { label: 'Início', path: '/' },
          { label: 'CMPC – Comissão Municipal de Proteção Civil' }
        ]} 
      />

      {/* Hero Header Section */}
      <div className="bg-[#1054A3] text-white rounded-2xl p-6 md:p-10 shadow-lg relative overflow-hidden border border-blue-900">
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <ShieldAlert className="w-80 h-80" />
        </div>

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 bg-amber-400 text-slate-900 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
            <Radio className="w-3.5 h-3.5 animate-pulse text-red-600" />
            <span>Serviço Municipal de Emergência 24h</span>
          </div>

          <h1 className="font-sans font-extrabold text-2xl md:text-3xl lg:text-4xl leading-tight">
            CMPC – Comissão Municipal de Proteção Civil de Cacuaco
          </h1>

          <p className="text-blue-100 text-xs sm:text-sm leading-relaxed font-medium">
            Garantir a salvaguarda de vidas, bens e a segurança ambiental de Cacuaco através da prevenção de riscos, mitigação de catástrofes e resposta rápida em situações de emergência.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button 
              type="button"
              onClick={() => document.getElementById('comunicar-ocorrencia')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold text-xs uppercase tracking-wider rounded-lg transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span>Comunicar Ocorrência Crítica</span>
            </button>
            <button 
              type="button"
              onClick={() => document.getElementById('contactos-emergencia')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-all border border-white/20 flex items-center gap-2 cursor-pointer"
            >
              <Phone className="w-4 h-4 text-amber-400" />
              <span>Contactos Directos de Emergência</span>
            </button>
          </div>
        </div>
      </div>

      {/* Áreas de Atuação */}
      <div className="space-y-4">
        <SectionTitle 
          title="Principais Áreas de Atuação da CMPC" 
          subtitle="Ações contínuas de prevenção, fiscalização e socorro comunitário no município"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {areasAtuacao.map((area) => {
            const IconComp = area.icon;
            return (
              <div 
                key={area.id} 
                className="bg-white border border-[#DEE2E6] rounded-xl p-5 space-y-3 shadow-xs hover:border-[#1054A3]/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${area.color}`}>
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="font-sans font-bold text-xs text-[#212529] uppercase leading-snug">
                    {area.title}
                  </h3>
                  <p className="text-[11px] text-[#5C677D] leading-relaxed font-medium">
                    {area.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid: Alertas & Contactos de Emergência */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Alertas e Comunicados */}
        <div className="lg:col-span-7 space-y-4">
          <SectionTitle 
            title="Alertas e Comunicados à População" 
            subtitle="Informações oficiais sobre o estado do tempo, avisos de risco e ações preventivas"
          />

          <div className="space-y-3">
            {alertas.map((alt) => (
              <div key={alt.id} className="bg-white border border-[#DEE2E6] rounded-xl p-5 space-y-2 shadow-xs hover:shadow-sm transition-all">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${alt.badgeColor}`}>
                    {alt.nivel}
                  </span>
                  <span className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#1054A3]" />
                    {alt.data}
                  </span>
                </div>

                <h4 className="font-sans font-bold text-xs text-[#212529] leading-snug">
                  {alt.titulo}
                </h4>

                <p className="text-[11px] text-[#5C677D] leading-relaxed font-medium">
                  {alt.descricao}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Contactos de Emergência */}
        <div id="contactos-emergencia" className="lg:col-span-5 space-y-4">
          <SectionTitle 
            title="Contactos de Emergência" 
            subtitle="Linhas diretas disponíveis 24 horas por dia para prestar assistência urgente"
          />

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-white space-y-4 shadow-md">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-amber-400 font-bold text-xs uppercase tracking-wider">
              <Phone className="w-4 h-4 animate-pulse text-red-500" />
              <span>Linhas Directas 24/7</span>
            </div>

            <div className="space-y-3">
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-amber-400">Proteção Civil Cacuaco</p>
                  <p className="text-[10px] text-slate-400">Coordenação de Emergência Municipal</p>
                </div>
                <a 
                  href="tel:+244912999115" 
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-extrabold rounded flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>912 999 115</span>
                </a>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-red-400">Bombeiros de Cacuaco</p>
                  <p className="text-[10px] text-slate-400">Socorro e Incêndios</p>
                </div>
                <a 
                  href="tel:115" 
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold rounded flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>115</span>
                </a>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-blue-400">Polícia Nacional (Comando)</p>
                  <p className="text-[10px] text-slate-400">Segurança Pública</p>
                </div>
                <a 
                  href="tel:113" 
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold rounded flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>113</span>
                </a>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-emerald-400">Emergência Médica / Ambulância</p>
                  <p className="text-[10px] text-slate-400">Serviço de Saúde Pré-Hospitalar</p>
                </div>
                <a 
                  href="tel:112" 
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>112</span>
                </a>
              </div>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-[10px] text-amber-200 leading-relaxed">
              <strong>Nota ao Munícipe:</strong> Em situações de calamidade ou inundações em curso, priorize a chamada telefónica direta antes de preencher o formulário digital.
            </div>
          </div>
        </div>

      </div>

      {/* Recomendações de Segurança */}
      <div className="space-y-4">
        <SectionTitle 
          title="Recomendações e Guias de Segurança" 
          subtitle="Orientações essenciais de prevenção para a proteção da sua família e da comunidade"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recomendacoes.map((rec, idx) => (
            <div key={idx} className="bg-white border border-[#DEE2E6] rounded-xl p-5 space-y-3 shadow-xs">
              <h4 className="font-sans font-bold text-xs text-[#1054A3] uppercase tracking-wide border-b border-slate-100 pb-2">
                {rec.titulo}
              </h4>
              <ul className="space-y-2">
                {rec.dicas.map((dica, dIdx) => (
                  <li key={dIdx} className="text-[11px] text-[#5C677D] font-medium leading-relaxed flex gap-2">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>{dica}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Formulario Comunicar Ocorrência */}
      <div id="comunicar-ocorrencia" className="bg-white border border-[#DEE2E6] rounded-xl p-6 md:p-8 shadow-xs space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-red-600 font-extrabold text-xs uppercase tracking-wider mb-1">
            <AlertTriangle className="w-4 h-4" />
            <span>Plataforma Digital de Proteção Civil</span>
          </div>
          <h2 className="font-sans font-extrabold text-lg text-[#212529]">
            Formulário: Comunicar Ocorrência à CMPC
          </h2>
          <p className="text-xs text-[#5C677D] font-medium mt-1">
            Utilize este canal para reportar situações de risco de cheias, sarjetas obstruídas, deslizamentos de terras, árvores caídas ou perigos estruturais no seu bairro.
          </p>
        </div>

        {submitted ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-8 text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="inline-flex p-3 bg-emerald-100 text-emerald-700 rounded-full">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h3 className="font-sans font-extrabold text-base text-emerald-900">
                Ocorrência Registada com Sucesso!
              </h3>
              <p className="text-xs text-emerald-800 max-w-md mx-auto leading-relaxed font-medium">
                A sua mensagem foi registada e encaminhada com prioridade para a equipa operacional da Comissão Municipal de Proteção Civil de Cacuaco.
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-300 max-w-sm mx-auto text-left font-mono text-xs text-slate-800 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between pb-1 border-b border-emerald-100">
                <span className="text-[10px] uppercase font-bold text-slate-500">Número de Protocolo:</span>
                <span className="text-emerald-700 font-extrabold text-sm">{protocoloGerado}</span>
              </div>
              <p><strong>Estado:</strong> Recebido no Balcão Único (Em Triagem)</p>
              <p><strong>Distrito:</strong> {distrito.toUpperCase()}</p>
              <p className="font-sans text-[11px] text-blue-700 pt-2 font-medium leading-snug border-t border-slate-100">
                Guarde este número de protocolo para consultar o estado do seu processo no <strong>Portal de Contactos & Serviços</strong> ou acompanhar presencialmente.
              </p>
            </div>

            <Button variant="outline" size="sm" onClick={() => { setSubmitted(false); setDescricao(''); setLocalizacao(''); setFotoUrl(''); }}>
              Submeter Outra Ocorrência
            </Button>
          </div>

        ) : (
          <form onSubmit={handleSubmitOcorrencia} className="space-y-4">
            
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">Tipo de Ocorrência / Risco</label>
                <select 
                  value={tipoOcorrencia} 
                  onChange={(e) => setTipoOcorrencia(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 text-xs text-[#0f172a] focus:outline-none focus:border-[#1e3a8a] font-medium"
                >
                  <option value="inundacao">Inundação / Acumulação de Água</option>
                  <option value="vala">Obstrução de Vala de Drenagem</option>
                  <option value="incendio">Risco de Incêndio / Fios Expostos</option>
                  <option value="desabamento">Risco de Desabamento de Estrutura / Muro</option>
                  <option value="arvore">Queda de Árvore / Obstáculo na Via</option>
                  <option value="outro">Outra Ocorrência de Proteção Civil</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">Distrito Urbano</label>
                <select 
                  value={distrito} 
                  onChange={(e) => setDistrito(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 text-xs text-[#0f172a] focus:outline-none focus:border-[#1e3a8a] font-medium"
                >
                  <option value="sede">Cacuaco Sede</option>
                  <option value="kicolo">Distrito Urbano do Kikolo</option>
                  <option value="mulenvos">Distrito Urbano dos Mulenvos</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">Localização Exacta e Pontos de Referência</label>
              <input 
                type="text" 
                required
                value={localizacao}
                onChange={(e) => setLocalizacao(e.target.value)}
                placeholder="ex: Bairro Vidrul, Rua do Mercado, junto à vala principal"
                className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 text-xs text-[#0f172a] placeholder-[#64748b] focus:outline-none focus:border-[#1e3a8a]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">Descrição Detalhada da Ocorrência</label>
              <textarea 
                required
                rows={4}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva a gravidade do problema, quantas pessoas ou habitações estão afetadas..."
                className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 text-xs text-[#0f172a] placeholder-[#64748b] focus:outline-none focus:border-[#1e3a8a] resize-none"
              />
            </div>

            {/* Upload com Compressão Automática WebP */}
            <div className="space-y-1">
              <ImageDropzoneUploader
                label="Fotografia do Local / Evidência (Opcional)"
                preset="geral"
                value={fotoUrl}
                aspectRatio="video"
                onChange={(caminho, previewUrl) => {
                  setFotoUrl(previewUrl || caminho);
                }}
                onRemove={() => setFotoUrl('')}
                helpText="A fotografia é automaticamente otimizada e comprimida para WebP antes do envio para poupar dados móveis."
              />
            </div>

            {/* Identificação */}
            <div className="grid grid-cols-1 gap-4 pt-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">Nome do Comunicante</label>
                <input 
                  type="text" 
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 text-xs text-[#0f172a] placeholder-[#64748b] focus:outline-none focus:border-[#1e3a8a]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">Telefone Principal</label>
                <input 
                  type="tel" 
                  required
                  value={contacto}
                  onChange={(e) => setContacto(e.target.value)}
                  placeholder="+244 9XX XXX XXX"
                  className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 text-xs text-[#0f172a] placeholder-[#64748b] focus:outline-none focus:border-[#1e3a8a]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input 
                  id="urgente-check"
                  type="checkbox" 
                  checked={urgente}
                  onChange={(e) => setUrgente(e.target.checked)}
                  className="rounded text-red-600 focus:ring-red-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="urgente-check" className="text-xs font-bold text-red-700 cursor-pointer select-none">
                  Marcar como Risco Imediato de Vida / Urgência Crítica
                </label>
              </div>

              <Button type="submit" variant="danger" className="text-xs px-6 font-bold uppercase tracking-wide">
                Enviar Ocorrência
              </Button>
            </div>

          </form>
        )}
      </div>

    </div>
  );
};
