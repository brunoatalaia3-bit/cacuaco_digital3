<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
require_once __DIR__ . '/../config/database.php';

$erro = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = trim($_POST['email'] ?? '');
    $senha = trim($_POST['senha'] ?? '');

    if (empty($email) || empty($senha)) {
        $erro = "Por favor preencha o e-mail e a palavra-passe.";
    } else {
        try {
            $db = getDatabaseConnection();
            $stmt = $db->prepare("SELECT * FROM usuarios_admin WHERE email = :email AND ativo = 1 LIMIT 1");
            $stmt->execute([':email' => $email]);
            $user = $stmt->fetch();

            if ($user && password_verify($senha, $user['senha_hash'])) {
                $_SESSION['usuario_id']    = $user['id'];
                $_SESSION['usuario_nome']  = $user['nome'];
                $_SESSION['usuario_email'] = $user['email'];
                $_SESSION['usuario_cargo'] = $user['cargo'];
                $_SESSION['usuario_nivel'] = $user['nivel_acesso'];

                // Atualiza último login
                $update = $db->prepare("UPDATE usuarios_admin SET ultimo_login = NOW() WHERE id = :id");
                $update->execute([':id' => $user['id']]);

                header('Location: index.php');
                exit;
            } else {
                $erro = "E-mail ou palavra-passe incorretos.";
            }
        } catch (Exception $e) {
            $erro = "Erro ao autenticar: " . $e->getMessage();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="pt-AO">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Acesso Restrito - Painel Administrativo de Cacuaco</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Inter', sans-serif; }
    </style>
</head>
<body class="bg-slate-900 text-slate-100 min-h-screen flex items-center justify-center p-4">

    <div class="w-full max-w-md bg-slate-800 rounded-2xl p-8 border border-slate-700 shadow-2xl">
        
        <div class="text-center mb-8">
            <div class="w-16 h-16 rounded-2xl bg-[#1054A3] flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4 shadow-lg">
                <i class="fa-solid fa-landmark"></i>
            </div>
            <h1 class="text-2xl font-black text-white">CACUACO <span class="text-blue-400">DIGITAL</span></h1>
            <p class="text-xs text-slate-400 mt-1 font-medium">Painel de Gestão e Controlo Administrativo</p>
        </div>

        <?php if ($erro): ?>
            <div class="mb-6 p-4 rounded-xl bg-red-950/80 border border-red-800 text-red-200 text-xs font-medium flex items-center gap-2">
                <i class="fa-solid fa-circle-exclamation text-red-400 text-base"></i>
                <span><?php echo htmlspecialchars($erro); ?></span>
            </div>
        <?php endif; ?>

        <form action="login.php" method="POST" class="space-y-4">
            <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">E-mail Institucional</label>
                <div class="relative">
                    <input type="email" name="email" required placeholder="admin@cacuaco.gov.ao" value="admin@cacuaco.gov.ao" class="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-blue-500 outline-none pl-10">
                    <i class="fa-solid fa-envelope absolute left-3.5 top-3.5 text-slate-500 text-sm"></i>
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Palavra-passe</label>
                <div class="relative">
                    <input type="password" name="senha" required placeholder="••••••••" value="admin123" class="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-blue-500 outline-none pl-10">
                    <i class="fa-solid fa-lock absolute left-3.5 top-3.5 text-slate-500 text-sm"></i>
                </div>
            </div>

            <button type="submit" class="w-full py-3.5 rounded-xl bg-[#1054A3] hover:bg-blue-600 text-white font-bold text-sm shadow-lg transition-colors flex items-center justify-center gap-2">
                <i class="fa-solid fa-right-to-bracket"></i> Iniciar Sessão
            </button>
        </form>

        <div class="mt-6 pt-6 border-t border-slate-700/60 text-center text-xs text-slate-500">
            <p>Acesso exclusivo para funcionários autorizados da Administração Municipal de Cacuaco.</p>
            <a href="../index.php" class="text-blue-400 hover:underline mt-2 inline-block font-medium">&larr; Voltar ao Portal Público</a>
        </div>

    </div>

</body>
</html>
