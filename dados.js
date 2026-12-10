import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  // Pega a senha de conexão que você vai cadastrar na Vercel
  const sql = neon(process.env.DATABASE_URL);

  try {
    // Se o site pedir para LER os dados (GET)
    if (req.method === 'GET') {
      const configRows = await sql`SELECT * FROM configuracao_loja WHERE id = 1`;
      const colabRows = await sql`SELECT id, nome, sexo, setor, ciclo FROM colaboradores ORDER BY nome ASC`;

      return res.status(200).json({
        config: configRows[0] || null,
        colaboradores: colabRows || []
      });
    }

    // Se o site pedir para SALVAR os dados (POST)
    if (req.method === 'POST') {
      const { config, colaboradores } = req.body;

      // 1. Atualiza a configuração da loja
      if (config) {
        await sql`
          INSERT INTO configuracao_loja (id, nome_loja, horario_abertura, horario_fechamento, minimos_setor, atualizado_em)
          VALUES (1, ${config.nome_loja}, ${config.horario_abertura}, ${config.horario_fechamento}, ${JSON.stringify(config.minimos_setor)}, NOW())
          ON CONFLICT (id) DO UPDATE SET
            nome_loja = EXCLUDED.nome_loja,
            horario_abertura = EXCLUDED.horario_abertura,
            horario_fechamento = EXCLUDED.horario_fechamento,
            minimos_setor = EXCLUDED.minimos_setor,
            atualizado_em = NOW()
        `;
      }

      // 2. Sincroniza a lista de colaboradores
      if (Array.isArray(colaboradores)) {
        await sql`DELETE FROM colaboradores`;
        for (const c of colaboradores) {
          await sql`
            INSERT INTO colaboradores (id, nome, sexo, setor, ciclo, atualizado_em)
            VALUES (${c.id}, ${c.nome}, ${c.sexo}, ${c.setor}, ${JSON.stringify(c.ciclo)}, NOW())
          `;
        }
      }

      return res.status(200).json({ ok: true, mensagem: 'Dados salvos no Neon com sucesso.' });
    }

    return res.status(405).json({ erro: 'Método não permitido' });
  } catch (error) {
    console.error('Erro no banco Neon:', error);
    return res.status(500).json({ erro: 'Erro ao conectar no banco de dados.' });
  }
}