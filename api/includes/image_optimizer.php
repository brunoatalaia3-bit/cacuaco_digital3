<?php
/**
 * Otimizador de Imagens Automático para Servidor PHP / MySQL - Portal de Cacuaco
 * 100% Compatível com Hospedagem InfinityFree (Usa estritamente GD Library, sem Imagick)
 * 
 * Regras implementadas:
 * 1. Converte automaticamente imagens (JPEG, PNG, GIF, WebP) para WebP (ou JPEG se WebP indisponível na GD).
 * 2. Redimensiona proporcionalmente de acordo com o preset (sem deformar).
 * 3. Comprime mantendo alta nitidez e reduzindo o peso em até 85%.
 * 4. Salva o arquivo na pasta uploads/{subpasta}/ com nome sanitizado e único.
 * 5. Retorna o caminho relativo para gravação exclusiva no MySQL (nunca Base64).
 */

function getPresetConfig($preset = 'geral') {
    $presets = [
        'noticia'     => ['maxWidth' => 1280, 'maxHeight' => 800,  'quality' => 82, 'subpasta' => 'noticias'],
        'noticias'    => ['maxWidth' => 1280, 'maxHeight' => 800,  'quality' => 82, 'subpasta' => 'noticias'],
        'banner'      => ['maxWidth' => 1920, 'maxHeight' => 900,  'quality' => 82, 'subpasta' => 'banners'],
        'banners'     => ['maxWidth' => 1920, 'maxHeight' => 900,  'quality' => 82, 'subpasta' => 'banners'],
        'galeria'     => ['maxWidth' => 1600, 'maxHeight' => 1060, 'quality' => 85, 'subpasta' => 'galeria'],
        'instituicao' => ['maxWidth' => 1024, 'maxHeight' => 768,  'quality' => 82, 'subpasta' => 'instituicoes'],
        'instituicoes'=> ['maxWidth' => 1024, 'maxHeight' => 768,  'quality' => 82, 'subpasta' => 'instituicoes'],
        'avatar'      => ['maxWidth' => 600,  'maxHeight' => 600,  'quality' => 85, 'subpasta' => 'perfis'],
        'perfil'      => ['maxWidth' => 600,  'maxHeight' => 600,  'quality' => 85, 'subpasta' => 'perfis'],
        'perfis'      => ['maxWidth' => 600,  'maxHeight' => 600,  'quality' => 85, 'subpasta' => 'perfis'],
        'evento'      => ['maxWidth' => 1200, 'maxHeight' => 800,  'quality' => 82, 'subpasta' => 'eventos'],
        'eventos'     => ['maxWidth' => 1200, 'maxHeight' => 800,  'quality' => 82, 'subpasta' => 'eventos'],
        'documento'   => ['maxWidth' => 1600, 'maxHeight' => 1600, 'quality' => 80, 'subpasta' => 'documentos'],
        'documentos'  => ['maxWidth' => 1600, 'maxHeight' => 1600, 'quality' => 80, 'subpasta' => 'documentos'],
        'geral'       => ['maxWidth' => 1200, 'maxHeight' => 800,  'quality' => 82, 'subpasta' => 'geral']
    ];

    return $presets[$preset] ?? $presets['geral'];
}

function otimizarEGuardarImagem($file, $subpasta = 'geral', $maxWidth = 1200, $maxHeight = 1200, $quality = 82) {
    if (!isset($file) || !is_array($file) || $file['error'] !== UPLOAD_ERR_OK) {
        return ['sucesso' => false, 'erro' => 'Nenhum ficheiro válido recebido.'];
    }

    if (!is_uploaded_file($file['tmp_name'])) {
        return ['sucesso' => false, 'erro' => 'Origem de ficheiro inválida.'];
    }

    // Aumentar temporariamente o limite de memória para processamento de fotos de alta resolução
    @ini_set('memory_limit', '256M');

    // Identificação do MIME-type com fallbacks seguros para InfinityFree
    $mimeType = null;
    if (class_exists('finfo')) {
        try {
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $mimeType = $finfo->file($file['tmp_name']);
        } catch (Exception $e) {
            $mimeType = null;
        }
    }
    if (!$mimeType && function_exists('mime_content_type')) {
        $mimeType = @mime_content_type($file['tmp_name']);
    }
    if (!$mimeType && function_exists('getimagesize')) {
        $imgInfo = @getimagesize($file['tmp_name']);
        if ($imgInfo && isset($imgInfo['mime'])) {
            $mimeType = $imgInfo['mime'];
        }
    }
    if (!$mimeType) {
        $mimeType = $file['type'] ?? 'image/jpeg';
    }

    $mimesPermitidos = ['image/jpeg', 'image/pjpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!in_array($mimeType, $mimesPermitidos)) {
        return ['sucesso' => false, 'erro' => 'Formato não suportado. Envie imagens JPG, PNG, GIF ou WebP.'];
    }

    $tamanhoOriginal = filesize($file['tmp_name']) ?: ($file['size'] ?? 0);

    // Carregar imagem na biblioteca GD nativa (sem dependência de Imagick)
    $img = null;
    switch ($mimeType) {
        case 'image/jpeg':
        case 'image/pjpeg':
            $img = @imagecreatefromjpeg($file['tmp_name']);
            break;
        case 'image/png':
            $img = @imagecreatefrompng($file['tmp_name']);
            break;
        case 'image/webp':
            if (function_exists('imagecreatefromwebp')) {
                $img = @imagecreatefromwebp($file['tmp_name']);
            }
            break;
        case 'image/gif':
            $img = @imagecreatefromgif($file['tmp_name']);
            break;
    }

    if (!$img) {
        return ['sucesso' => false, 'erro' => 'Não foi possível ler os dados gráficos da imagem.'];
    }

    $origWidth = imagesx($img);
    $origHeight = imagesy($img);

    // Calcular novas dimensões mantendo a proporção exata
    $newWidth = $origWidth;
    $newHeight = $origHeight;

    if ($origWidth > $maxWidth || $origHeight > $maxHeight) {
        $ratio = min($maxWidth / $origWidth, $maxHeight / $origHeight);
        $newWidth = max(1, (int)round($origWidth * $ratio));
        $newHeight = max(1, (int)round($origHeight * $ratio));
    }

    $novaImg = imagecreatetruecolor($newWidth, $newHeight);

    // Preservar transparência no canal Alfa (PNG e WebP)
    imagealphablending($novaImg, false);
    imagesavealpha($novaImg, true);
    $transparente = imagecolorallocatealpha($novaImg, 255, 255, 255, 127);
    imagefilledrectangle($novaImg, 0, 0, $newWidth, $newHeight, $transparente);

    // Reamostragem bilinear suave
    imagecopyresampled($novaImg, $img, 0, 0, 0, 0, $newWidth, $newHeight, $origWidth, $origHeight);

    // Localizar pasta uploads no servidor (suporta public_html/uploads e backend/uploads)
    $subpastaLimpa = preg_replace('/[^a-zA-Z0-9_\-]/', '', $subpasta);
    if (empty($subpastaLimpa)) {
        $subpastaLimpa = 'geral';
    }

    // Procura a pasta uploads relativa à raiz do servidor
    $baseUploads = null;
    $caminhosPossiveis = [
        dirname(__DIR__) . '/uploads',
        __DIR__ . '/../uploads',
        dirname(__DIR__, 2) . '/uploads'
    ];

    foreach ($caminhosPossiveis as $caminho) {
        if (is_dir($caminho)) {
            $baseUploads = $caminho;
            break;
        }
    }

    if (!$baseUploads) {
        $baseUploads = dirname(__DIR__) . '/uploads';
        @mkdir($baseUploads, 0755, true);
    }

    $pastaDestino = $baseUploads . '/' . $subpastaLimpa;
    if (!is_dir($pastaDestino)) {
        @mkdir($pastaDestino, 0755, true);
    }

    // Nome único sanitizado
    $nomeOriginalLimpo = pathinfo($file['name'], PATHINFO_FILENAME);
    $nomeOriginalLimpo = strtolower(preg_replace('/[^a-z0-9_-]/i', '_', $nomeOriginalLimpo));
    $nomeOriginalLimpo = substr($nomeOriginalLimpo, 0, 20);
    if (empty($nomeOriginalLimpo)) {
        $nomeOriginalLimpo = 'foto';
    }

    $nomeArquivo = $nomeOriginalLimpo . '_' . date('Ymd_His') . '_' . bin2hex(random_bytes(3));

    // Preferência por WebP (GD), com fallback automático para JPEG caso WebP não esteja ativo
    if (function_exists('imagewebp')) {
        $ext = '.webp';
        $caminhoFisico = $pastaDestino . '/' . $nomeArquivo . $ext;
        imagewebp($novaImg, $caminhoFisico, $quality);
    } else {
        $ext = '.jpg';
        $caminhoFisico = $pastaDestino . '/' . $nomeArquivo . $ext;
        imagejpeg($novaImg, $caminhoFisico, $quality);
    }

    imagedestroy($img);
    imagedestroy($novaImg);

    $caminhoRelativo = 'uploads/' . $subpastaLimpa . '/' . $nomeArquivo . $ext;
    $tamanhoFinal = file_exists($caminhoFisico) ? filesize($caminhoFisico) : 0;
    $reducaoPercentual = $tamanhoOriginal > 0 
        ? max(0, round((($tamanhoOriginal - $tamanhoFinal) / $tamanhoOriginal) * 100))
        : 0;

    return [
        'sucesso' => true,
        'caminho' => $caminhoRelativo,
        'url' => '/' . $caminhoRelativo,
        'largura' => $newWidth,
        'altura' => $newHeight,
        'tamanho' => $tamanhoFinal,
        'tamanhoOriginal' => $tamanhoOriginal,
        'reducaoPercentual' => $reducaoPercentual,
        'formato' => ltrim($ext, '.')
    ];
}
