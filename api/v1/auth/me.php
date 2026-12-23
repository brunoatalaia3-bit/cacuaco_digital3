<?php
/**
 * DADOS DO UTILIZADOR AUTENTICADO E PERMISSÕES EFETIVAS
 * GET /api/v1/auth/me.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);

sendJsonResponse(true, 'Sessão válida.', [
    'id'                           => $user['id'],
    'nome'                         => $user['nome_completo'],
    'email'                        => $user['email'],
    'cargo'                        => $user['cargo'],
    'perfil'                       => $user['perfil_codigo'],
    'perfilNome'                   => $user['perfil_nome'],
    'ambito'                       => $user['ambito'],
    'direcaoId'                    => $user['direcao_id'],
    'departamentoId'               => $user['departamento_id'],
    'instituicaoId'                => $user['instituicao_id'],
    'coordenadorInstituicaoAtivaId'=> $user['coordenador_instituicao_ativa_id'],
    'mustChangePassword'           => $user['must_change_password'],
    'permissoes'                   => $user['permissoes'],
]);
