# Controle de Certificação · Empalux

Plataforma web para acompanhar a certificação dos produtos de cada fornecedor (fábrica):
em produção, no laboratório e com certificado emitido.

- **Visão geral:** acumulado da Empalux e resumo por fábrica, com gráficos.
- **Fornecedores:** produtos agrupados por família. O status muda direto na tabela, e cada mudança fica no histórico do produto.
- **Busca:** procura em todas as fábricas. Ao clicar num produto, abre o fornecedor e a família onde ele está.
- **Exportar:** gera o PDF do relatório e um texto pronto para colar no e-mail.
- **Importar planilha:** lê .xlsx ou .csv, cria o que falta e atualiza o que já existe, sem duplicar.
- **Acesso:** só entra quem for convidado. O login é por link enviado ao e-mail, sem senha.

Sem configuração, o app abre em **modo demonstração**, com dados de exemplo guardados só no navegador.

---

## Como colocar no ar (uma vez só, cerca de 20 minutos)

São três serviços:

- **GitHub:** guarda o código.
- **Supabase:** banco de dados e login.
- **Cloudflare Pages:** publica o site.

### 1. Banco de dados (Supabase)

1. Entre em <https://supabase.com> com sua conta do GitHub e clique em **New project**.
   - Nome: `certificacao`.
   - Região: **South America (São Paulo)**.
   - Crie uma senha forte para o banco e guarde-a. O app não usa essa senha.
2. Abra o projeto, vá em **SQL Editor › New query** e cole todo o conteúdo do arquivo [`supabase/schema.sql`](supabase/schema.sql). Depois clique em **Run**.
3. Em **Authentication › Sign In / Providers**, deixe **Email** ligado e **desligue "Allow new users to sign up"**. Assim ninguém se cadastra sozinho.
4. Em **Authentication › Users › Invite user**, convide cada pessoa da equipe pelo e-mail. Comece por você.
5. Copie dois valores para usar no passo 2:
   - a **Project URL**: `https://<id-do-projeto>.supabase.co` (o id aparece no endereço do painel);
   - a **Publishable key** (começa com `sb_publishable_`), em **Project Settings › API Keys**. **Nunca** use a *Secret key*.

### 2. Site (Cloudflare Pages)

1. Entre em <https://dash.cloudflare.com>, vá em **Workers & Pages › Create › Pages › Connect to Git** e escolha o repositório `certificacoes`.
2. Configure o build:
   - Framework preset: **React (Vite)**.
   - Build command: `npm run build`.
   - Build output directory: `dist`.
3. Em **Environment variables**, adicione:
   - `VITE_SUPABASE_URL`, com a Project URL.
   - `VITE_SUPABASE_PUBLISHABLE_KEY`, com a Publishable key.
4. Clique em **Save and Deploy**. No fim aparece o endereço do site, algo como `https://certificacoes.pages.dev`.
5. Volte no Supabase, em **Authentication › URL Configuration**:
   - Em **Site URL**, coloque esse endereço.
   - Em **Redirect URLs**, adicione o mesmo endereço com `/**` no final.

Pronto. A partir daqui, toda mudança enviada para o GitHub vai ao ar sozinha em 1 ou 2 minutos.

> A *Publishable key* pode aparecer no site sem problema: ela só permite o que as regras do banco liberam, e o banco só libera para quem está logado. A senha do banco e a *Secret key* **nunca** devem ir para o código.

### 3. Primeiro uso

1. Abra o site, digite seu e-mail e clique no link que chegar.
2. Em **Fornecedores › Importar planilha Excel**, envie a planilha atual. O botão **Baixar planilha modelo** mostra o formato esperado.

---

## Identidade visual

O app segue o Design System Empalux: azuis da marca, amarelo só como destaque, neutros cinza-azulados, Montserrat no texto, Montserrat Alternates nos números e etiquetas, e Univia Pro nos títulos. As cores e medidas ficam no início de `src/styles.css`.

Para completar com os arquivos da marca (eles não vêm no repositório):

- **Logotipo e mascote Lux:** veja `public/marca/LEIA-ME.md`.
- **Fonte Univia Pro:** veja `public/fonts/LEIA-ME.md`.

---

## Planilha de importação

| Coluna | Obrigatória | Exemplos aceitos |
|---|---|---|
| Fornecedor (ou Fábrica) | sim* | Suktop |
| Família | não (vira "Geral") | Família 01 |
| Código (ou Produto, Referência, Modelo) | **sim** | SK-101 |
| Descrição | não | Luminária LED 18W |
| Status | não (vira "Em produção") | Em produção, Laboratório, Enviado ao laboratório, Certificado, Emitido |
| Prioridade | não (vira "Média") | Alta, Média, Baixa |
| Data | não | 16/12/2026 |
| Observação | não | Email enviado |

\* Se a planilha não tiver coluna de fornecedor, o app pergunta para qual fornecedor importar.

Um produto é considerado **o mesmo** quando tem o mesmo fornecedor, a mesma família e o mesmo código. Importar de novo **atualiza** esse produto, sem duplicar.

Os nomes de coluna aceitos ficam em `src/lib/planilha.ts`.

---

## Para quem for mexer no código

```bash
npm install
cp .env.example .env.local   # preencha com os dados do Supabase (ou deixe sem, para o modo demonstração)
npm run dev                  # abre em http://localhost:5173
npm run build                # confere se compila
```

| Pasta | O que tem |
|---|---|
| `supabase/schema.sql` | Tabelas, histórico automático, regras de acesso |
| `src/lib/api.ts` | Leitura e gravação no banco |
| `src/lib/resumo.ts` | Cálculo de porcentagens e totais |
| `src/lib/exportar.ts` | PDF e texto do e-mail |
| `src/lib/planilha.ts` | Leitura da planilha Excel/CSV |
| `src/pages/` | Telas: Login, Visão geral, Fornecedores |
| `src/components/` | Gráficos e janelas (produto, fornecedor, exportar, importar) |

Tecnologias: React + TypeScript (Vite), Supabase, jsPDF e read-excel-file.
