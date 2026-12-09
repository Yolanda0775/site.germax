# GERMAX — Site institucional + painel de cotações

Projeto full-stack em Node.js/Express com SQLite.

## O que está incluído
- Site responsivo alinhado ao briefing: preto `#111111`, dourado `#B78A3C`, marfim `#F6F2EA`, títulos Cormorant Garamond e interface Manrope.
- Oito categorias: Automóvel, Motocicleta, Vida, Residencial, Empresarial, Saúde, Rural/Agronegócio e Outros.
- Formulário funcional que grava solicitações no SQLite.
- Painel privado em `/admin`, com busca, filtros, mudança de status e exportação CSV.
- Login com sessão HttpOnly, hash de senha com bcrypt, limite de tentativas e headers de segurança.
- Página inicial de Política de Privacidade para revisão.
- Logo extraída da imagem enviada. Para publicação, substitua pelo arquivo-mestre oficial em alta resolução/vetor, conforme o briefing.

## Requisitos
Node.js 18 ou superior.

## Executar localmente
```bash
npm install
cp .env.example .env
npm start
```
Abra `http://localhost:3000`. O painel fica em `http://localhost:3000/admin`.

## Acesso inicial solicitado
- E-mail: `germax@gmail.com`
- Senha: `germax123`

A conta é criada na primeira inicialização do banco. Configure as variáveis `GERMAX_ADMIN_EMAIL`, `GERMAX_ADMIN_PASSWORD` e `SESSION_SECRET` no `.env` antes de colocar online. Se o banco já tiver sido criado, altere a senha por um procedimento administrativo seguro ou recrie o banco apenas se não houver cotações que precisem ser preservadas.

## Banco de dados
O SQLite é criado automaticamente em `data/germax.db`. Faça backup regular desse arquivo. Não coloque a pasta `data` em repositório público.

## Publicação
1. Use hospedagem Node.js com armazenamento persistente para o SQLite (ou migre para PostgreSQL gerenciado).
2. Ative HTTPS e defina `NODE_ENV=production`.
3. Troque a senha inicial e o `SESSION_SECRET` por valores fortes e exclusivos.
4. Restrinja o acesso ao painel e habilite MFA na infraestrutura, se disponível.
5. Revise a Política de Privacidade, aviso de cookies, denominação comercial, enquadramento e registro/número SUSEP com o responsável técnico. O briefing informa que o número SUSEP e o texto legal definitivo estão pendentes.
6. Substitua a foto de marca recortada do print pela logomarca original fornecida em arquivo-mestre.
7. A seção “20+ anos” e o texto institucional refletem o briefing; confirme os fatos antes de publicar.

## Observações
- O painel começa vazio: ele mostra as cotações reais enviadas pelo formulário, não uma lista fictícia de clientes.
- Nenhum preço, cobertura, aprovação ou indenização é prometido. As condições dependem do produto, análise e contrato.
- A política de privacidade é um rascunho funcional, não aconselhamento jurídico.
