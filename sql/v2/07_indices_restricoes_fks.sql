-- =====================================================================
-- CACUACO DIGITAL — ETAPA 07: ÍNDICES, RESTRIÇÕES E CHAVES ESTRANGEIRAS
-- Dependência: executar após 06_tabelas_historico_auditoria_notificacoes.sql
-- Sem necessidade de desligar FOREIGN_KEY_CHECKS.
-- Executar uma única vez em instalação limpa.
-- =====================================================================

-- Índices operacionais (sem duplicar colunas já UNIQUE)
CREATE INDEX `idx_perfis_ativo` ON `perfis_acesso` (`ativo`);
CREATE INDEX `idx_modulos_grupo_ativo` ON `modulos_sistema` (`grupo`, `ativo`);
CREATE INDEX `idx_usr_perfil_estado` ON `utilizadores` (`perfil_id`, `estado`);
CREATE INDEX `idx_usr_ambito_dir` ON `utilizadores` (`ambito`, `direcao_id`);
CREATE INDEX `idx_usr_ambito_inst` ON `utilizadores` (`ambito`, `instituicao_id`);
CREATE INDEX `idx_usr_eliminado` ON `utilizadores` (`eliminado_em`);
CREATE INDEX `idx_sess_usr_rev` ON `utilizador_sessoes` (`utilizador_id`, `revogada_em`);
CREATE INDEX `idx_sess_expira` ON `utilizador_sessoes` (`expira_em`);
CREATE INDEX `idx_docs_checksum` ON `documentos` (`checksum_sha256`);
CREATE INDEX `idx_docs_vis_estado` ON `documentos` (`visibilidade`, `estado`);
CREATE INDEX `idx_docs_cat` ON `documentos` (`categoria_doc`);
CREATE INDEX `idx_cfg_publica` ON `configuracoes_sistema` (`publica`);
CREATE INDEX `idx_dir_ativo_ordem` ON `direcoes` (`ativo`, `ordem`);
CREATE INDEX `idx_membros_ativo_ordem` ON `membros_governo` (`ativo`, `ordem`);
CREATE INDEX `idx_inst_cat_aprov` ON `instituicoes` (`categoria_id`, `estado_aprovacao`);
CREATE INDEX `idx_inst_dir_ativo` ON `instituicoes` (`direcao_id`, `ativo`);
CREATE INDEX `idx_inst_dist_bairro` ON `instituicoes` (`distrito_id`, `bairro_id`);
CREATE INDEX `idx_inst_nome` ON `instituicoes` (`nome`);
CREATE INDEX `idx_inst_eliminado` ON `instituicoes` (`eliminado_em`);
CREATE INDEX `idx_edu_nivel_ano` ON `instituicao_detalhes_educacao` (`nivel_ensino`, `ano_letivo`);
CREATE INDEX `idx_saude_tipo_24h` ON `instituicao_detalhes_saude` (`tipologia_saude`, `atendimento_24h`);
CREATE INDEX `idx_prot_estado_dir` ON `protocolos` (`estado`, `direcao_atual_id`);
CREATE INDEX `idx_prot_estado_inst` ON `protocolos` (`estado`, `instituicao_id`);
CREATE INDEX `idx_prot_tipo_canal` ON `protocolos` (`tipo_servico`, `canal_origem`);
CREATE INDEX `idx_prot_submissao` ON `protocolos` (`data_submissao`);
CREATE INDEX `idx_prot_bi` ON `protocolos` (`requerente_bi_nif`);
CREATE INDEX `idx_prot_eliminado` ON `protocolos` (`eliminado_em`);
CREATE INDEX `idx_pconv_prot_estado` ON `protocolo_convocatorias` (`protocolo_id`, `estado`);
CREATE INDEX `idx_pconv_data` ON `protocolo_convocatorias` (`data_comparecencia`);
CREATE INDEX `idx_cad_nif` ON `cadastramentos_comerciais` (`nif`);
CREATE INDEX `idx_cad_alvara_dist` ON `cadastramentos_comerciais` (`alvara_status`, `distrito_id`);
CREATE INDEX `idx_transp_estado_tipo` ON `pedidos_transporte` (`estado`, `tipo_pedido`);
CREATE INDEX `idx_agend_data_estado` ON `agendamentos` (`data_agendada`, `estado`);
CREATE INDEX `idx_com_canal_estado` ON `comunicados` (`canal`, `estado`);
CREATE INDEX `idx_com_criado` ON `comunicados` (`criado_em`);
CREATE INDEX `idx_cd_usr_estado` ON `comunicado_destinatarios` (`utilizador_id`, `estado_leitura`);
CREATE INDEX `idx_cd_dir_estado` ON `comunicado_destinatarios` (`direcao_id`, `estado_leitura`);
CREATE INDEX `idx_cd_inst_estado` ON `comunicado_destinatarios` (`instituicao_id`, `estado_leitura`);
CREATE INDEX `idx_docv_entidade` ON `documento_vinculos` (`entidade_tipo`, `entidade_id`, `papel_anexo`, `ordem`);
CREATE INDEX `idx_fa_entidade` ON `fluxo_aprovacoes` (`entidade_tipo`, `entidade_id`);
CREATE INDEX `idx_fa_estado_data` ON `fluxo_aprovacoes` (`estado`, `submetido_em`);
CREATE INDEX `idx_not_estado_data` ON `noticias` (`estado`, `data_publicacao`);
CREATE INDEX `idx_ev_estado_data` ON `eventos` (`estado`, `data_evento`);
CREATE INDEX `idx_gal_estado_cat` ON `galeria_itens` (`estado`, `categoria`);
CREATE INDEX `idx_car_ativo_ordem` ON `carrossel_slides` (`ativo`, `ordem`);
CREATE INDEX `idx_faq_estado_cat_ordem` ON `faqs` (`estado`, `categoria`, `ordem`);
CREATE INDEX `idx_lsd_grupo_ativo_ordem` ON `links_servicos_digitais` (`grupo`, `ativo`, `ordem`);
CREATE INDEX `idx_prog_dir_area_estado` ON `programas_setoriais` (`direcao_id`, `area_tematica`, `estado`);
CREATE INDEX `idx_acao_dir_tipo_estado` ON `acoes_operacoes_setoriais` (`direcao_id`, `tipo_operacao`, `estado`);
CREATE INDEX `idx_aviso_dir_est_vis` ON `avisos_setoriais` (`direcao_id`, `estado`, `visibilidade`);
CREATE INDEX `idx_ind_dir_vis` ON `indicadores_municipais` (`direcao_id`, `visibilidade`);
CREATE INDEX `idx_cons_oc_filtro` ON `conselhos_ocorrencias` (`conselho_id`, `estado`, `prioridade`);
CREATE INDEX `idx_phist_prot_data` ON `protocolo_historico` (`protocolo_id`, `criado_em`);
CREATE INDEX `idx_aud_entidade` ON `auditoria_logs` (`entidade_tipo`, `entidade_id`);
CREATE INDEX `idx_aud_usr_data` ON `auditoria_logs` (`utilizador_id`, `criado_em`);
CREATE INDEX `idx_aud_data` ON `auditoria_logs` (`criado_em`);
CREATE INDEX `idx_notif_usr_lida` ON `notificacoes` (`utilizador_id`, `lida`, `criado_em`);
CREATE INDEX `idx_notif_entidade` ON `notificacoes` (`entidade_tipo`, `entidade_id`);

-- Chaves estrangeiras (100% ON UPDATE RESTRICT; ON DELETE RESTRICT exceto utilizador_sessoes)
ALTER TABLE `utilizadores`
  ADD CONSTRAINT `fk_usr_perfil` FOREIGN KEY (`perfil_id`) REFERENCES `perfis_acesso` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_usr_direcao` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_usr_departamento` FOREIGN KEY (`departamento_id`) REFERENCES `departamentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_usr_instituicao` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_usr_foto` FOREIGN KEY (`foto_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_usr_aprovado` FOREIGN KEY (`aprovado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_usr_criado` FOREIGN KEY (`criado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_usr_atualizado` FOREIGN KEY (`atualizado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `utilizador_sessoes`
  ADD CONSTRAINT `fk_sess_utilizador` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT;

ALTER TABLE `documentos`
  ADD CONSTRAINT `fk_docs_enviado_por` FOREIGN KEY (`enviado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_docs_substitui` FOREIGN KEY (`substitui_documento_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `configuracoes_sistema`
  ADD CONSTRAINT `fk_cfg_atualizado` FOREIGN KEY (`atualizado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `distritos`
  ADD CONSTRAINT `fk_dist_membro` FOREIGN KEY (`administrador_membro_id`) REFERENCES `membros_governo` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_dist_imagem` FOREIGN KEY (`imagem_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `bairros`
  ADD CONSTRAINT `fk_bairros_distrito` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `direcoes`
  ADD CONSTRAINT `fk_dir_capa` FOREIGN KEY (`imagem_capa_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `departamentos`
  ADD CONSTRAINT `fk_dept_direcao` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `membros_governo`
  ADD CONSTRAINT `fk_membros_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_membros_usr` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_membros_foto` FOREIGN KEY (`foto_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `categorias_instituicao`
  ADD CONSTRAINT `fk_cat_inst_dir` FOREIGN KEY (`direcao_padrao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `instituicoes`
  ADD CONSTRAINT `fk_inst_cat` FOREIGN KEY (`categoria_id`) REFERENCES `categorias_instituicao` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_bairro` FOREIGN KEY (`bairro_id`) REFERENCES `bairros` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_foto_fach` FOREIGN KEY (`foto_fachada_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_foto_dir` FOREIGN KEY (`foto_director_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_prot_orig` FOREIGN KEY (`protocolo_origem_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_subm` FOREIGN KEY (`submetido_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_aprov` FOREIGN KEY (`aprovado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_criado` FOREIGN KEY (`criado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_inst_atualiz` FOREIGN KEY (`atualizado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `instituicao_detalhes_educacao`
  ADD CONSTRAINT `fk_edu_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `instituicao_detalhes_saude`
  ADD CONSTRAINT `fk_saude_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `instituicao_atributos`
  ADD CONSTRAINT `fk_iattr_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `servicos_catalogo`
  ADD CONSTRAINT `fk_serv_cat` FOREIGN KEY (`categoria_id`) REFERENCES `categorias_instituicao` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `infraestruturas_catalogo`
  ADD CONSTRAINT `fk_infra_cat` FOREIGN KEY (`categoria_id`) REFERENCES `categorias_instituicao` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `conselhos_municipais`
  ADD CONSTRAINT `fk_conselho_dir` FOREIGN KEY (`direcao_tutela_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `protocolos`
  ADD CONSTRAINT `fk_prot_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_bairro` FOREIGN KEY (`bairro_id`) REFERENCES `bairros` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_dir` FOREIGN KEY (`direcao_atual_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_dept` FOREIGN KEY (`departamento_atual_id`) REFERENCES `departamentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_resp` FOREIGN KEY (`responsavel_atual_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_criado` FOREIGN KEY (`criado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_pai` FOREIGN KEY (`protocolo_pai_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prot_ficha` FOREIGN KEY (`ficha_oficial_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `protocolo_convocatorias`
  ADD CONSTRAINT `fk_pconv_prot` FOREIGN KEY (`protocolo_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_pconv_emit` FOREIGN KEY (`emitida_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `protocolo_entidade_rascunhos`
  ADD CONSTRAINT `fk_per_prot` FOREIGN KEY (`protocolo_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_per_cat` FOREIGN KEY (`categoria_proposta_id`) REFERENCES `categorias_instituicao` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_per_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_per_bairro` FOREIGN KEY (`bairro_id`) REFERENCES `bairros` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_per_inst_criada` FOREIGN KEY (`instituicao_criada_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `cadastramentos_comerciais`
  ADD CONSTRAINT `fk_cad_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cad_bairro` FOREIGN KEY (`bairro_id`) REFERENCES `bairros` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cad_prot` FOREIGN KEY (`protocolo_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cad_valid` FOREIGN KEY (`validado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `pedidos_transporte`
  ADD CONSTRAINT `fk_transp_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_transp_prot` FOREIGN KEY (`protocolo_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_transp_dir` FOREIGN KEY (`direcao_responsavel_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_transp_resp` FOREIGN KEY (`responsavel_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `agendamentos`
  ADD CONSTRAINT `fk_agend_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_agend_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_agend_prot` FOREIGN KEY (`protocolo_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_agend_atend` FOREIGN KEY (`atendido_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `comunicados`
  ADD CONSTRAINT `fk_com_rem_usr` FOREIGN KEY (`remetente_utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_com_rem_dir` FOREIGN KEY (`remetente_direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_com_rem_inst` FOREIGN KEY (`remetente_instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_com_prot` FOREIGN KEY (`protocolo_relacionado_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_com_pai` FOREIGN KEY (`comunicado_pai_id`) REFERENCES `comunicados` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `noticias`
  ADD CONSTRAINT `fk_not_capa` FOREIGN KEY (`imagem_capa_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_not_dir` FOREIGN KEY (`direcao_origem_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_not_autor` FOREIGN KEY (`autor_utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_not_aprov` FOREIGN KEY (`aprovado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `eventos`
  ADD CONSTRAINT `fk_ev_img` FOREIGN KEY (`imagem_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ev_dir` FOREIGN KEY (`direcao_origem_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ev_subm` FOREIGN KEY (`submetido_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ev_aprov` FOREIGN KEY (`aprovado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `galeria_itens`
  ADD CONSTRAINT `fk_gal_img` FOREIGN KEY (`imagem_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_gal_dir` FOREIGN KEY (`direcao_origem_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_gal_subm` FOREIGN KEY (`submetido_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_gal_aprov` FOREIGN KEY (`aprovado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `carrossel_slides`
  ADD CONSTRAINT `fk_car_img` FOREIGN KEY (`imagem_doc_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_car_atualiz` FOREIGN KEY (`atualizado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `faqs`
  ADD CONSTRAINT `fk_faq_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_faq_atualiz` FOREIGN KEY (`atualizado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `links_servicos_digitais`
  ADD CONSTRAINT `fk_lsd_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_lsd_atualiz` FOREIGN KEY (`atualizado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `programas_setoriais`
  ADD CONSTRAINT `fk_prog_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prog_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_prog_resp` FOREIGN KEY (`responsavel_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `acoes_operacoes_setoriais`
  ADD CONSTRAINT `fk_acao_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_acao_prog` FOREIGN KEY (`programa_id`) REFERENCES `programas_setoriais` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_acao_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_acao_bairro` FOREIGN KEY (`bairro_id`) REFERENCES `bairros` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_acao_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_acao_cad` FOREIGN KEY (`cadastramento_id`) REFERENCES `cadastramentos_comerciais` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_acao_resp` FOREIGN KEY (`responsavel_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `avisos_setoriais`
  ADD CONSTRAINT `fk_aviso_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_aviso_criado` FOREIGN KEY (`criado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `indicadores_municipais`
  ADD CONSTRAINT `fk_ind_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ind_atualiz` FOREIGN KEY (`atualizado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `conselhos_ocorrencias`
  ADD CONSTRAINT `fk_cons_oc_conselho` FOREIGN KEY (`conselho_id`) REFERENCES `conselhos_municipais` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cons_oc_dir` FOREIGN KEY (`direcao_tutela_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cons_oc_dist` FOREIGN KEY (`distrito_id`) REFERENCES `distritos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cons_oc_bairro` FOREIGN KEY (`bairro_id`) REFERENCES `bairros` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cons_oc_prot` FOREIGN KEY (`protocolo_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cons_oc_resp` FOREIGN KEY (`responsavel_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `perfil_permissoes`
  ADD CONSTRAINT `fk_pp_perfil` FOREIGN KEY (`perfil_id`) REFERENCES `perfis_acesso` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_pp_modulo` FOREIGN KEY (`modulo_id`) REFERENCES `modulos_sistema` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `utilizador_permissoes_override`
  ADD CONSTRAINT `fk_ovr_usr` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ovr_mod` FOREIGN KEY (`modulo_id`) REFERENCES `modulos_sistema` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ovr_def` FOREIGN KEY (`definido_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `instituicao_coordenador_ativo`
  ADD CONSTRAINT `fk_ica_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ica_usr` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ica_atrib` FOREIGN KEY (`atribuido_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `instituicao_servicos`
  ADD CONSTRAINT `fk_is_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_is_serv` FOREIGN KEY (`servico_id`) REFERENCES `servicos_catalogo` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `instituicao_infraestruturas`
  ADD CONSTRAINT `fk_ii_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_ii_infra` FOREIGN KEY (`infraestrutura_id`) REFERENCES `infraestruturas_catalogo` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `documento_vinculos`
  ADD CONSTRAINT `fk_docv_doc` FOREIGN KEY (`documento_id`) REFERENCES `documentos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_docv_usr` FOREIGN KEY (`vinculado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `comunicado_destinatarios`
  ADD CONSTRAINT `fk_cd_com` FOREIGN KEY (`comunicado_id`) REFERENCES `comunicados` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cd_usr` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cd_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_cd_inst` FOREIGN KEY (`instituicao_id`) REFERENCES `instituicoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `fluxo_aprovacoes`
  ADD CONSTRAINT `fk_fa_subm` FOREIGN KEY (`submetido_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_fa_dir` FOREIGN KEY (`direcao_origem_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_fa_rev` FOREIGN KEY (`revisado_por_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_fa_com` FOREIGN KEY (`comunicado_id`) REFERENCES `comunicados` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `protocolo_historico`
  ADD CONSTRAINT `fk_phist_prot` FOREIGN KEY (`protocolo_id`) REFERENCES `protocolos` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_phist_dir_orig` FOREIGN KEY (`direcao_origem_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_phist_dir_dest` FOREIGN KEY (`direcao_destino_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_phist_usr` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `auditoria_logs`
  ADD CONSTRAINT `fk_aud_usr` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `notificacoes`
  ADD CONSTRAINT `fk_notif_usr` FOREIGN KEY (`utilizador_id`) REFERENCES `utilizadores` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_notif_dir` FOREIGN KEY (`direcao_id`) REFERENCES `direcoes` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_notif_perfil` FOREIGN KEY (`perfil_id`) REFERENCES `perfis_acesso` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
