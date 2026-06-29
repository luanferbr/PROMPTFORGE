# PromptForge

Gerador de prompts profissionais para ChatGPT, Claude, Cowork e Codex. Interface multilíngue (detecta o idioma do navegador) e prompt gerado no idioma de quem escreve. A chave do Gemini fica protegida no servidor; os usuários finais não precisam de chave.

Para mudar o nome do produto, edite a palavra `PromptForge` em `index.html` (aparece no `<title>`, no `.brand` e no rodapé).

---

## 1. Gerar a chave do Gemini (gratuita, sem cartão)

1. Acesse https://aistudio.google.com
2. Clique em **Get API key** e depois em **Create API key**.
3. Copie a chave. Guarde com cuidado; ela não deve ir para o código nem para o navegador.

Limite do nível gratuito: cerca de 1.500 requisições por dia no Gemini Flash. Suficiente para uso pessoal e tráfego baixo.

---

## 2. Publicar na Vercel

A forma mais simples, sem terminal:

1. Crie um repositório no GitHub com estes arquivos (`index.html`, `api/generate.js`, `package.json`).
2. Em https://vercel.com, clique em **Add New > Project**, importe o repositório e clique em **Deploy**.

Alternativa por terminal (opcional): instale o CLI com `npm i -g vercel`, entre na pasta do projeto e rode `vercel`. Siga as perguntas.

A Vercel detecta sozinha o site estático (`index.html`) e a função em `api/`. Nenhuma configuração extra é necessária.

---

## 3. Conectar a chave (passo obrigatório)

1. No painel da Vercel, abra o projeto e vá em **Settings > Environment Variables**.
2. Adicione:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** a chave que você copiou do AI Studio
3. Salve e, em **Deployments**, clique em **Redeploy** para a variável entrar em vigor.

Sem essa variável, o site abre mas a geração retorna erro.

---

## 4. Domínio próprio (www.seudominio.com)

1. No projeto da Vercel, vá em **Settings > Domains** e adicione `www.seudominio.com` (e, se quiser, o domínio sem www).
2. A Vercel mostra os registros de DNS a configurar. No painel do seu registrador (onde comprou o domínio), crie:
   - Para `www`: um registro **CNAME** apontando para `cname.vercel-dns.com`.
   - Para o domínio raiz (sem www): um registro **A** apontando para `76.76.21.21`.
   - Alternativa: trocar os **nameservers** do domínio pelos da Vercel, que ela informa na mesma tela.
3. A propagação leva de alguns minutos a algumas horas. A Vercel emite o certificado HTTPS automaticamente.

---

## 5. Privacidade e limites

No nível gratuito, o Google pode usar os prompts enviados para treinar seus modelos. Para uso geral isso é irrelevante, mas evite inserir dados sigilosos. Se precisar de sigilo, migre para o nível pago via Vertex AI (que não treina com seus dados) ou faça cada usuário inserir a própria chave.

O nível gratuito não tem garantia de disponibilidade (SLA). Para tráfego alto, ative a cobrança na Vercel e no Google e considere um limite de orçamento.

---

## Estrutura

```
promptforge/
  index.html        interface (HTML, CSS, JS, traduções)
  api/generate.js   função serverless que chama o Gemini
  package.json
  README.md
```

O comportamento de cada modo (ChatGPT, Claude, Cowork, Codex) está nas instruções de sistema dentro de `api/generate.js`, na constante `STRUCT`. Edite ali para ajustar a estrutura dos prompts gerados.
