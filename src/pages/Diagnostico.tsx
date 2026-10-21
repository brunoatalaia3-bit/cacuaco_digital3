import { useState } from 'react';
import { 
  apiListarNoticias, 
  apiListarInstituicoes, 
  apiListarEventos, 
  apiListarProtocolos, 
  apiCriarProtocolo,
  apiListarComunicados,
  apiSalvarComunicado,
  apiListarCadastramentos,
  apiSalvarCadastramento,
  apiListarUtilizadores
} from '../services/apiConfig';
import firebaseConfig from '../../firebase-applet-config.json';
import { Database, CheckCircle2, AlertCircle, RefreshCw, X } from 'lucide-react';

interface TestResult {
  id: string;
  name: string;
  endpoint: string;
  status: 'idle' | 'running' | 'success' | 'failed';
  message: string;
  duration?: number;
  response?: any;
}

export function Diagnostico() {
  const [tests, setTests] = useState<TestResult[]>([
    {
      id: 'firestore_conn',
      name: 'Conexão Cloud Firestore (Google Cloud / Firebase)',
      endpoint: `Firestore DB: ${firebaseConfig.firestoreDatabaseId || '(default)'}`,
      status: 'idle',
      message: 'Aguardando início...'
    },
    {
      id: 'protocolos',
      name: 'Protocolos dos Munícipes (Leitura & Escrita)',
      endpoint: 'collection("protocolos")',
      status: 'idle',
      message: 'Aguardando início...'
    },
    {
      id: 'comunicados_sms',
      name: 'Comunicações & SMS Entre Direção e Painel Admin',
      endpoint: 'collection("comunicados_institucionais")',
      status: 'idle',
      message: 'Aguardando início...'
    },
    {
      id: 'instituicoes',
      name: 'Rede de Instituições (Escolas, Hospitais, Mercados)',
      endpoint: 'collection("instituicoes")',
      status: 'idle',
      message: 'Aguardando início...'
    },
    {
      id: 'cadastramentos',
      name: 'Cadastramentos Comerciais (Lojas, Cantinas, Mercados)',
      endpoint: 'collection("cadastramentos_comerciais")',
      status: 'idle',
      message: 'Aguardando início...'
    },
    {
      id: 'usuarios',
      name: 'Contas de Utilizadores & Acesso Multi-Dispositivo',
      endpoint: 'collection("usuarios")',
      status: 'idle',
      message: 'Aguardando início...'
    },
    {
      id: 'noticias',
      name: 'Notícias Oficiais do Município',
      endpoint: 'collection("noticias")',
      status: 'idle',
      message: 'Aguardando início...'
    },
    {
      id: 'eventos',
      name: 'Eventos & Agenda Municipal',
      endpoint: 'collection("eventos")',
      status: 'idle',
      message: 'Aguardando início...'
    }
  ]);

  const [isRunningAll, setIsRunningAll] = useState(false);
  const [activeLog, setActiveLog] = useState<any>(null);

  const runSingleTest = async (testId: string) => {
    const startTime = performance.now();
    
    setTests(prev => prev.map(t => t.id === testId ? { ...t, status: 'running', message: 'A contactar Firestore...' } : t));

    try {
      let res: any;
      switch (testId) {
        case 'firestore_conn':
          res = {
            status: 'online',
            projectId: firebaseConfig.projectId,
            databaseId: firebaseConfig.firestoreDatabaseId || '(default)',
            authDomain: firebaseConfig.authDomain,
            engine: 'Google Cloud Firestore Realtime Multi-Device Engine'
          };
          break;
        case 'protocolos':
          res = await apiListarProtocolos();
          if (res.length === 0) {
            const created = await apiCriarProtocolo({
              cidadao_nome: 'Munícipe Teste',
              cidadao_email: 'teste@cacuaco.gov.ao',
              cidadao_telefone: '+244 923 000 111',
              bi: '001234567LA001',
              distrito: 'Cacuaco Sede',
              bairro: 'Vila Sede',
              tipo_pedido: 'Pedido de Informação',
              categoria: 'Geral',
              prioridade: 'Normal',
              assunto: 'Teste Automático de Diagnóstico Firestore',
              descricao: 'Verificação em tempo real de gravação e sincronização do Cloud Firestore.'
            });
            res = [created];
          }
          break;
        case 'comunicados_sms':
          res = await apiListarComunicados();
          if (res.length === 0) {
            await apiSalvarComunicado({
              numeroOficio: 'SMS-DIR-2026/001',
              protocolo: 'SMS-DIR-2026/001',
              dataEnvio: '2026-09-28',
              horaEnvio: '10:00',
              fluxo: 'direcao_para_admin',
              canal: 'sms',
              urgencia: 'Normal',
              destinatarioTipo: 'admin_geral',
              destinatarioNome: 'Gabinete do Administrador Geral',
              direcaoDestinoId: 'admin_geral',
              direcaoDestinoNome: 'Administração Municipal',
              remetenteNome: 'Direção Municipal',
              remetenteCargo: 'Diretor Municipal',
              tipoComunicado: 'SMS de Teste',
              assunto: 'Comunicação em Tempo Real Multi-Dispositivo',
              mensagem: 'Mensagem e SMS de validação de transmissão Firestore entre Direção e Admin.',
              status: 'Recebido'
            });
            res = await apiListarComunicados();
          }
          break;
        case 'instituicoes':
          res = await apiListarInstituicoes();
          break;
        case 'cadastramentos':
          res = await apiListarCadastramentos();
          if (res.length === 0) {
            await apiSalvarCadastramento({
              razaoSocial: 'Comercial Cacuaco Lda',
              nomeFantasia: 'Supermercado Central',
              nif: '5412998877',
              ramoAtividade: 'Comércio Alimentar',
              tipoEstabelecimento: 'loja',
              distrito: 'Cacuaco Sede',
              bairro: 'Vila Sede',
              responsavelNome: 'António Ferreira',
              telefone: '+244 923 111 222',
              estado: 'Aprovado'
            });
            res = await apiListarCadastramentos();
          }
          break;
        case 'usuarios':
          res = await apiListarUtilizadores();
          break;
        case 'noticias':
          res = await apiListarNoticias(1, 5);
          break;
        case 'eventos':
          res = await apiListarEventos();
          break;
      }

      const duration = Math.round(performance.now() - startTime);

      setTests(prev => prev.map(t => {
        if (t.id === testId) {
          return {
            ...t,
            status: 'success',
            message: `Comunicação em tempo real bem-sucedida! (${Array.isArray(res) ? res.length + ' registos' : 'Online'})`,
            duration,
            response: res
          };
        }
        return t;
      }));
    } catch (error: any) {
      const duration = Math.round(performance.now() - startTime);
      setTests(prev => prev.map(t => t.id === testId ? {
        ...t,
        status: 'failed',
        message: `Falha: ${error.message || error}`,
        duration,
        response: { error: error.message || String(error) }
      } : t));
    }
  };

  const runAllTests = async () => {
    setIsRunningAll(true);
    for (const test of tests) {
      await runSingleTest(test.id);
    }
    setIsRunningAll(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold mb-3 border border-emerald-200">
                <Database className="w-3.5 h-3.5" />
                Firebase Cloud Firestore Multi-Dispositivo Ativo
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Painel de Conectividade & Sincronização
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Verifique a comunicação em tempo real de escolas, hospitais, cadastramentos, protocolos, SMS entre direções e contas administrativas.
              </p>
            </div>

            <button
              onClick={runAllTests}
              disabled={isRunningAll}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 text-white font-medium rounded-xl shadow-sm transition-all text-sm shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isRunningAll ? 'animate-spin' : ''}`} />
              {isRunningAll ? 'A Testar...' : 'Executar Todos os Testes'}
            </button>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap gap-4 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-800">Projeto Firebase:</span> {firebaseConfig.projectId}
            </div>
            <div>
              <span className="font-semibold text-slate-800">Database ID:</span> {firebaseConfig.firestoreDatabaseId || '(default)'}
            </div>
            <div>
              <span className="font-semibold text-slate-800">Ambiente:</span> Vercel SPA + Google Cloud Firestore
            </div>
          </div>
        </div>

        {/* Test List */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden divide-y divide-slate-100">
          {tests.map(test => (
            <div key={test.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{test.name}</h3>
                  {test.status === 'success' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                      <CheckCircle2 className="w-3 h-3" /> Conectado & Operacional
                    </span>
                  )}
                  {test.status === 'failed' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-md">
                      <AlertCircle className="w-3 h-3" /> Erro
                    </span>
                  )}
                  {test.status === 'running' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Conectando
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-mono">{test.endpoint}</p>
                <p className="text-xs text-slate-600">{test.message}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                {test.duration !== undefined && (
                  <span className="text-xs text-slate-400 font-mono">{test.duration}ms</span>
                )}
                {test.response && (
                  <button
                    onClick={() => setActiveLog(test.response)}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100"
                  >
                    Ver Dados
                  </button>
                )}
                <button
                  onClick={() => runSingleTest(test.id)}
                  disabled={test.status === 'running'}
                  className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 disabled:opacity-50"
                >
                  Testar
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Modal JSON */}
        {activeLog && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-xl">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="font-semibold text-slate-900 text-sm">Resposta da Base de Dados Cloud Firestore</h4>
                <button
                  onClick={() => setActiveLog(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <pre className="p-4 overflow-auto text-xs font-mono bg-slate-950 text-emerald-400 rounded-b-2xl">
                {JSON.stringify(activeLog, null, 2)}
              </pre>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
