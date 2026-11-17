import React, { useState, useRef } from 'react';
import { 
  Bus, 
  AlertTriangle, 
  FileSignature, 
  MessageSquareWarning, 
  Send, 
  CheckCircle2, 
  Clock, 
  Copy, 
  Search, 
  ArrowRight,
  ShieldCheck,
  Building2,
  MapPin,
  Phone,
  User,
  FileText,
  AlertCircle
} from 'lucide-react';
import { 
  TipoPedidoTransporte, 
  createTransportRequest, 
  getStoredTransportRequests,
  TransportRequestItem 
} from '../data/municipalStore';
import { scrollToInvalidFormField } from '../utils/formValidation';

interface TransportesPublicSectionProps {
  onShowFeedback?: (msg: string) => void;
}

export const TransportesPublicSection: React.FC<TransportesPublicSectionProps> = ({ onShowFeedback }) => {
  const [selectedChannel, setSelectedChannel] = useState<TipoPedidoTransporte>('Pedidos de Transporte');
  const [activeTab, setActiveTab] = useState<'formulario' | 'consultar'>('formulario');

  // Campos do formulário
  const [nomeCidadao, setNomeCidadao] = useState('');
  const [telefone, setTelefone] = useState('');
  const [distrito, setDistrito] = useState('Cacuaco Sede');
  const [localidade, setLocalidade] = useState('');
  const [descricao, setDescricao] = useState('');

  const formRef = useRef<HTMLFormElement | null>(null);
  const [formErro, setFormErro] = useState<string | null>(null);
  const [invalidFieldKey, setInvalidFieldKey] = useState<string | undefined>(undefined);

  // Estado pós-submissão
  const [protocoloGerado, setProtocoloGerado] = useState<TransportRequestItem | null>(null);
  const [copiado, setCopiado] = useState(false);

  // Consulta de protocolo
  const [buscaProtocolo, setBuscaProtocolo] = useState('');
  const [resultadoBusca, setResultadoBusca] = useState<TransportRequestItem | null | 'nao_encontrado'>(null);

  const canais = [
    {
      tipo: 'Pedidos de Transporte' as TipoPedidoTransporte,
      label: 'Pedidos de Transporte',
      descricao: 'Solicitação de reforço de rotas de táxi coletivo, novas paragens ou transporte comunitário.',
      icon: Bus,
      badge: 'Mobilidade'
    },
    {
      tipo: 'Comunicar Problema de Trânsito' as TipoPedidoTransporte,
      label: 'Comunicar Problema de Trânsito',
      descricao: 'Alerta sobre semáforos inoperantes, buracos na via, sinalização danificada ou congestionamentos.',
      icon: AlertTriangle,
      badge: 'Alerta Rápido'
    },
    {
      tipo: 'Solicitar Autorização' as TipoPedidoTransporte,
      label: 'Solicitar Autorização',
      descricao: 'Licença para carga e descarga de mercadorias pesadas, corte temporário ou circulação especial.',
      icon: FileSignature,
      badge: 'Licenciamento'
    },
    {
      tipo: 'Fazer Reclamação' as TipoPedidoTransporte,
      label: 'Fazer Reclamação',
      descricao: 'Denúncia de encurtamento de rota, tarifas abusivas ou má conduta no transporte público.',
      icon: MessageSquareWarning,
      badge: 'Fiscalização'
    }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErro(null);
    setInvalidFieldKey(undefined);

    const failValidation = (fieldKey: string, message: string) => {
      setInvalidFieldKey(fieldKey);
      setFormErro(message);
      scrollToInvalidFormField(formRef.current, fieldKey);
    };

    if (!nomeCidadao.trim()) {
      failValidation('nome', 'Por favor, informe o Nome do Cidadão / Requerente.');
      return;
    }
    if (!telefone.trim()) {
      failValidation('telefone', 'Por favor, informe o Telefone / WhatsApp de Contacto.');
      return;
    }
    if (!localidade.trim()) {
      failValidation('localidade', 'Por favor, informe o Bairro / Localidade / Ponto de Referência.');
      return;
    }
    if (!descricao.trim()) {
      failValidation('descricao', 'Por favor, descreva a sua solicitação ou ocorrência.');
      return;
    }

    const novoPedido = createTransportRequest({
      tipo: selectedChannel,
      nomeCidadao: nomeCidadao.trim(),
      telefone: telefone.trim(),
      distrito,
      localidade: localidade.trim(),
      descricao: descricao.trim()
    });

    setProtocoloGerado(novoPedido);
    if (onShowFeedback) {
      onShowFeedback(`Pedido registado com sucesso! Protocolo Oficial: ${novoPedido.protocolo}`);
    }
  };

  const handleCopiarProtocolo = (proto: string) => {
    navigator.clipboard.writeText(proto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleConsultar = (e: React.FormEvent) => {
    e.preventDefault();
    const termo = buscaProtocolo.trim().toUpperCase();
    if (!termo) return;

    const pedidos = getStoredTransportRequests();
    const encontrado = pedidos.find(p => p.protocolo.toUpperCase() === termo || p.telefone.includes(termo));
    setResultadoBusca(encontrado || 'nao_encontrado');
  };

  const resetForm = () => {
    setNomeCidadao('');
    setTelefone('');
    setLocalidade('');
    setDescricao('');
    setFormErro(null);
    setInvalidFieldKey(undefined);
    setProtocoloGerado(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* NAVEGAÇÃO SUPERIOR DO CANAL DE TRANSPORTES */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('formulario')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'formulario'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Registar Solicitação Online</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('consultar')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'consultar'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Consultar Estado do Pedido</span>
          </button>
        </div>

        <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline-block">
          Atendimento Direto • Transportes e Mobilidade
        </span>
      </div>

      {activeTab === 'formulario' ? (
        <>
          {protocoloGerado ? (
            /* TELA DE SUCESSO E PROTOCOLO GERADO */
            <div className="bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-xs animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl mx-auto flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700">
                  Pedido Registado com Sucesso
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                  {protocoloGerado.tipo}
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  A sua solicitação foi encaminhada para a Direção Municipal de Transportes, Tráfego e Mobilidade.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 max-w-md mx-auto space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-500">Nº de Protocolo Oficial:</span>
                  <span className="font-mono text-sm font-black text-[#0F52BA] bg-blue-50 px-2.5 py-0.5 rounded-lg">
                    {protocoloGerado.protocolo}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Requerente:</span>
                  <span className="font-bold text-slate-800">{protocoloGerado.nomeCidadao}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Distrito / Local:</span>
                  <span className="font-bold text-slate-800">{protocoloGerado.distrito} • {protocoloGerado.localidade}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Estado Inicial:</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-100 text-[#0F52BA]">
                    {protocoloGerado.estado}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleCopiarProtocolo(protocoloGerado.protocolo)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-slate-500" />
                  <span>{copiado ? 'Protocolo Copiado!' : 'Copiar Protocolo'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <span>Fazer Novo Pedido</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* FORMULÁRIO SIMPLES E OBJETIVO */
            <div className="space-y-6">
              {/* SELEÇÃO DOS 4 TIPOS DE PEDIDOS */}
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                  1. Selecione o Tipo de Solicitação:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {canais.map((c) => {
                    const IconComp = c.icon;
                    const isSelected = selectedChannel === c.tipo;
                    return (
                      <button
                        key={c.tipo}
                        type="button"
                        onClick={() => setSelectedChannel(c.tipo)}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-blue-50/70 border-[#0F52BA] ring-2 ring-[#0F52BA]/20 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className={`p-2.5 rounded-xl ${
                              isSelected ? 'bg-[#0F52BA] text-white' : 'bg-slate-100 text-slate-700'
                            }`}>
                              <IconComp className="w-5 h-5" />
                            </div>
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              isSelected ? 'bg-[#0F52BA] text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {c.badge}
                            </span>
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 leading-snug">
                              {c.label}
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed line-clamp-2">
                              {c.descricao}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold">
                          <span className={isSelected ? 'text-[#0F52BA]' : 'text-slate-400'}>
                            {isSelected ? 'Selecionado' : 'Clique para escolher'}
                          </span>
                          <span className={`w-3 h-3 rounded-full border ${
                            isSelected ? 'bg-[#0F52BA] border-[#0F52BA]' : 'border-slate-300'
                          }`} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* FORMULÁRIO DE DADOS */}
              <form ref={formRef} onSubmit={handleSubmit} noValidate className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#0F52BA] text-white text-xs font-black flex items-center justify-center">
                      2
                    </span>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900">
                      Preencha os Detalhes do Pedido ({selectedChannel})
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold hidden sm:inline">
                    * Campos Obrigatórios
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div data-field-key="nome">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Nome do Cidadão / Requerente *
                    </label>
                    <input
                      type="text"
                      value={nomeCidadao}
                      onChange={(e) => {
                        setNomeCidadao(e.target.value);
                        if (invalidFieldKey === 'nome') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      placeholder="Ex: Manuel Domingos"
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all ${
                        invalidFieldKey === 'nome' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-slate-200'
                      }`}
                    />
                  </div>

                  <div data-field-key="telefone">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      Telefone / WhatsApp de Contacto *
                    </label>
                    <input
                      type="text"
                      value={telefone}
                      onChange={(e) => {
                        setTelefone(e.target.value);
                        if (invalidFieldKey === 'telefone') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      placeholder="Ex: +244 923 000 000"
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all ${
                        invalidFieldKey === 'telefone' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-slate-200'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      Distrito Urbano *
                    </label>
                    <select
                      value={distrito}
                      onChange={(e) => setDistrito(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all cursor-pointer font-medium"
                    >
                      <option value="Cacuaco Sede">Cacuaco Sede</option>
                      <option value="Kikolo">Kikolo</option>
                      <option value="Mulenvos">Mulenvos</option>
                    </select>
                  </div>

                  <div data-field-key="localidade">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      Bairro / Localidade / Ponto de Referência *
                    </label>
                    <input
                      type="text"
                      value={localidade}
                      onChange={(e) => {
                        setLocalidade(e.target.value);
                        if (invalidFieldKey === 'localidade') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      placeholder="Ex: Paragem da Boa Esperança, Rua Principal"
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all ${
                        invalidFieldKey === 'localidade' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-slate-200'
                      }`}
                    />
                  </div>
                </div>

                <div data-field-key="descricao">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    Descrição Clara da Solicitação ou Ocorrência *
                  </label>
                  <textarea
                    rows={4}
                    value={descricao}
                    onChange={(e) => {
                      setDescricao(e.target.value);
                      if (invalidFieldKey === 'descricao') {
                        setInvalidFieldKey(undefined);
                        setFormErro(null);
                      }
                    }}
                    placeholder="Descreva com clareza o pedido, o problema na via, a autorização pretendida ou o motivo da reclamação..."
                    className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all resize-none ${
                      invalidFieldKey === 'descricao' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                </div>

                {formErro && (
                  <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{formErro}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Geração automática de protocolo oficial para acompanhamento municipal.</span>
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-3 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submeter e Gerar Protocolo</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      ) : (
        /* CONSULTAR ESTADO DE PROTOCOLO */
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="max-w-md mx-auto text-center space-y-2">
            <div className="w-12 h-12 bg-blue-50 text-[#0F52BA] rounded-2xl mx-auto flex items-center justify-center font-bold">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-slate-900">
              Consultar Tramitação do Pedido
            </h3>
            <p className="text-xs text-slate-500">
              Digite o número do protocolo (Ex: TR-2026-0042) ou o telefone do requerente.
            </p>
          </div>

          <form onSubmit={handleConsultar} noValidate className="max-w-md mx-auto flex gap-2">
            <input
              type="text"
              value={buscaProtocolo}
              onChange={(e) => setBuscaProtocolo(e.target.value)}
              placeholder="Ex: TR-2026-0042"
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Consultar</span>
            </button>
          </form>

          {resultadoBusca === 'nao_encontrado' && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center text-xs text-amber-800 max-w-md mx-auto">
              Nenhum pedido de transporte localizado com os dados informados. Verifique o número do protocolo.
            </div>
          )}

          {resultadoBusca && resultadoBusca !== 'nao_encontrado' && (
            <div className="max-w-lg mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Protocolo</span>
                  <span className="font-mono text-xs font-black text-[#0F52BA]">{resultadoBusca.protocolo}</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                  resultadoBusca.estado === 'Concluído' ? 'bg-emerald-100 text-emerald-800' :
                  resultadoBusca.estado === 'Encaminhado' ? 'bg-indigo-100 text-indigo-800' :
                  resultadoBusca.estado === 'Em Análise' ? 'bg-amber-100 text-amber-800' :
                  resultadoBusca.estado === 'Rejeitado' ? 'bg-rose-100 text-rose-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {resultadoBusca.estado}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="text-slate-900 font-bold">{resultadoBusca.tipo}</p>
                <p className="text-slate-600"><span className="text-slate-400">Requerente:</span> {resultadoBusca.nomeCidadao}</p>
                <p className="text-slate-600"><span className="text-slate-400">Local:</span> {resultadoBusca.distrito} ({resultadoBusca.localidade})</p>
                <p className="text-slate-600"><span className="text-slate-400">Data de Entrada:</span> {resultadoBusca.dataCriacao} às {resultadoBusca.horaCriacao}</p>
                <p className="text-slate-700 bg-white p-3 rounded-xl border border-slate-200 text-xs italic">
                  "{resultadoBusca.descricao}"
                </p>
                {resultadoBusca.encaminhadoPara && (
                  <p className="text-indigo-700 font-medium text-[11px] pt-1">
                    ↳ Encaminhado para: <strong>{resultadoBusca.encaminhadoPara}</strong>
                  </p>
                )}
                {resultadoBusca.notaDespacho && (
                  <p className="text-emerald-700 font-medium text-[11px]">
                    ↳ Parecer / Despacho: <strong>{resultadoBusca.notaDespacho}</strong>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
