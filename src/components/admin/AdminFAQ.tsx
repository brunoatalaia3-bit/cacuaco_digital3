import React, { useState, useEffect } from 'react';
import { HelpCircle, Plus, Edit3, Trash2, CheckCircle2, Tag, Search, Eye, X } from 'lucide-react';
import { getStoredFaqs, saveFaqsList, StoredFAQItem } from '../../data/municipalStore';

interface AdminFAQProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
}

export const AdminFAQ: React.FC<AdminFAQProps> = ({ onShowFeedback, userRole }) => {
  const [faqList, setFaqList] = useState<StoredFAQItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCat, setSelectedCat] = useState('Todas');
  
  // Modal / Form States
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState('Atendimento & Documentos');

  const loadFaqs = () => {
    setFaqList(getStoredFaqs());
  };

  useEffect(() => {
    loadFaqs();
    window.addEventListener('municipal_faqs_changed', loadFaqs);
    window.addEventListener('municipal_data_changed', loadFaqs);
    return () => {
      window.removeEventListener('municipal_faqs_changed', loadFaqs);
      window.removeEventListener('municipal_data_changed', loadFaqs);
    };
  }, []);

  const handleOpenAddModal = () => {
    setEditingId(null);
    setQuestion('');
    setAnswer('');
    setCategory('Atendimento & Documentos');
    setShowModal(true);
  };

  const handleOpenEditModal = (item: StoredFAQItem) => {
    setEditingId(item.id);
    setQuestion(item.question);
    setAnswer(item.answer);
    setCategory(item.category || 'Atendimento & Documentos');
    setShowModal(true);
  };

  const handleSaveFaq = (e: React.FormEvent) => {
    e.preventDefault();

    if (userRole === 'visualizador') {
      onShowFeedback('Ação Bloqueada: O perfil Visualizador não pode alterar FAQs.');
      return;
    }

    if (!question.trim() || !answer.trim()) {
      alert('Por favor preencha a pergunta e a resposta.');
      return;
    }

    let updated: StoredFAQItem[];
    if (editingId) {
      updated = faqList.map(f => {
        if (f.id === editingId) {
          return {
            ...f,
            question: question.trim(),
            answer: answer.trim(),
            category
          };
        }
        return f;
      });
    } else {
      const newItem: StoredFAQItem = {
        id: 'faq-' + Date.now(),
        question: question.trim(),
        answer: answer.trim(),
        category,
        status: 'Publicado'
      };
      updated = [newItem, ...faqList];
    }

    saveFaqsList(updated);
    onShowFeedback(editingId ? 'Pergunta Frequente atualizada!' : 'Nova Pergunta Frequente publicada no Portal Público!');
    setQuestion('');
    setAnswer('');
    setEditingId(null);
    setShowModal(false);
  };

  const handleDeleteFaq = (id: string) => {
    if (userRole === 'visualizador') {
      onShowFeedback('Ação Bloqueada: O perfil Visualizador não pode eliminar FAQs.');
      return;
    }

    if (confirm('Tem a certeza que deseja eliminar esta pergunta frequente? Ela deixará de aparecer no Portal Público.')) {
      const updated = faqList.filter(f => f.id !== id);
      saveFaqsList(updated);
      onShowFeedback('Pergunta eliminada com sucesso.');
    }
  };

  // Filtragem
  const filteredFaqs = faqList.filter(f => {
    const matchSearch = f.question.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        f.answer.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = selectedCat === 'Todas' || f.category === selectedCat;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Cabeçalho */}
      <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#1054A3]" />
              <h3 className="text-base font-extrabold text-[#1054A3] uppercase tracking-wide">
                Gestão de Perguntas Frequentes (FAQ do Cidadão)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Respostas oficiais às dúvidas mais recorrentes dos munícipes. Sincronizado instantaneamente com o Portal Público.
            </p>
          </div>

          <button 
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-[#1054A3] hover:bg-blue-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Nova Pergunta</span>
          </button>
        </div>

        {/* Filtros */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            {['Todas', 'Atendimento & Documentos', 'Educação & Ensino', 'Saúde', 'Obras & Urbanismo', 'Geral'].map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  selectedCat === cat
                    ? 'bg-[#1054A3] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input 
              type="text" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por pergunta ou resposta..."
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Form Modal de FAQ */}
      {showModal && (
        <form onSubmit={handleSaveFaq} className="bg-white border-2 border-[#1054A3] rounded-2xl p-6 shadow-xl space-y-4 animate-in slide-in-from-top-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide flex items-center gap-2">
              <HelpCircle className="w-4 h-4" />
              <span>{editingId ? 'Editar Pergunta Frequente' : 'Publicar Nova Pergunta Frequente'}</span>
            </h4>
            <button 
              type="button" 
              onClick={() => setShowModal(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Categoria *</label>
              <select 
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
              >
                <option value="Atendimento & Documentos">Atendimento & Documentos</option>
                <option value="Educação & Ensino">Educação & Ensino</option>
                <option value="Saúde">Saúde & Cuidados</option>
                <option value="Obras & Urbanismo">Obras & Urbanismo</option>
                <option value="Geral">Geral</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Pergunta do Cidadão *</label>
            <input 
              type="text" 
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex: Como posso solicitar o Atestado de Residência no Portal do Cacuaco?"
              required
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-bold"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Resposta Esclarecedora Oficial *</label>
            <textarea 
              rows={4}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Descreva detalhadamente os procedimentos, documentos necessários e prazos..."
              required
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer shadow-sm flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              <span>{editingId ? 'Atualizar FAQ' : 'Guardar e Publicar no Portal'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Lista de FAQs */}
      {filteredFaqs.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 space-y-2">
          <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-600">Nenhuma pergunta encontrada para esta seleção.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFaqs.map((faq) => (
            <div key={faq.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs hover:border-blue-300 transition-all space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs">
                <span className="px-2.5 py-0.5 bg-blue-50 text-[#1054A3] font-bold text-[10px] rounded-md uppercase">
                  {faq.category || 'Geral'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded border border-emerald-200">
                    {faq.status || 'Publicado'}
                  </span>
                  <button
                    onClick={() => handleOpenEditModal(faq)}
                    className="p-1 text-amber-700 hover:bg-amber-50 rounded cursor-pointer"
                    title="Editar Pergunta"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteFaq(faq.id)}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    title="Eliminar Pergunta"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h4 className="font-extrabold text-xs text-slate-900 leading-snug">
                {faq.question}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-normal bg-slate-50 p-3 rounded-xl">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
