/**
 * EXPORTADOR SOMENTE LEITURA DE ARMAZENAMENTO LOCAL + INDEXEDDB (CONSOLE DO NAVEGADOR)
 * NÃO modifica nem elimina qualquer dado no navegador.
 *
 * Cole na consola DevTools do portal atual para descarregar:
 *   1. browser_localstorage.json
 *   2. browser_indexeddb.json
 */
(async () => {
  const downloadJson = (filename, data) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  // 1. localStorage (exclui chaves de sessão/token por segurança)
  const lsExport = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    if (/session|token/i.test(key)) continue;
    const raw = localStorage.getItem(key);
    try { lsExport[key] = JSON.parse(raw); } catch { lsExport[key] = raw; }
  }
  downloadJson('browser_localstorage.json', lsExport);

  // 2. IndexedDB (CacuacoMunicipalAttachmentsDB -> anexos_documentos)
  try {
    const req = indexedDB.open('CacuacoMunicipalAttachmentsDB', 1);
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('anexos_documentos')) {
        downloadJson('browser_indexeddb.json', { anexos_documentos: [] });
        return;
      }
      const tx = db.transaction('anexos_documentos', 'readonly');
      const getAll = tx.objectStore('anexos_documentos').getAll();
      getAll.onsuccess = () => {
        downloadJson('browser_indexeddb.json', { anexos_documentos: getAll.result || [] });
        console.log('[Exportação concluída]', {
          chaves_localstorage: Object.keys(lsExport).length,
          anexos_indexeddb: (getAll.result || []).length
        });
      };
    };
    req.onerror = () => console.warn('Não foi possível abrir IndexedDB.');
  } catch (e) {
    console.warn('Erro ao exportar IndexedDB:', e);
  }
})();
