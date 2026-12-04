# TechConnect

<p align="center">
  <img src="public/og-image.png" alt="TechConnect: vagas de tecnologia em um só lugar" width="720" />
</p>

App de vagas de tecnologia que reúne oportunidades de várias fontes em um só lugar e permite que recrutadores e freelancers publiquem vagas direto na plataforma.

**Acesse:** https://techconnect-br.vercel.app

## O que o app faz

- Junta vagas de APIs públicas: GitHub Vagas BR (frontendbr e backend-br), Remotive, RemoteOK e Arbeitnow
- Publicação de vagas pela comunidade: cada pessoa edita e exclui só as próprias vagas
- Busca por texto e filtros por remoto, CLT, PJ e freelance
- Favoritos salvos por usuário
- Login com e-mail ou conta Google
- Tema claro e escuro
- Painel administrativo com acessos, cadastros, vagas e avaliações em tempo real

## Como publicar uma vaga

1. Entre com sua conta (e-mail ou Google).
2. Abra a aba **Publicar** e preencha título, empresa, tipo de contrato e descrição.
3. Informe um contato (e-mail ou link) para os candidatos falarem com você.
4. A vaga aparece para toda a comunidade. Você pode editar ou excluir quando quiser.

## Tecnologias

React Native · Expo (Expo Router) · TypeScript · Firebase Authentication · Cloud Firestore · Recharts · Vercel

## Rodar localmente

```bash
npm install
npx expo start --web
```

O build de produção (`npm run build`) gera a versão web em `dist/`, publicada automaticamente na Vercel a cada push na branch `master`.

## Segurança dos dados

As regras do Firestore ficam em [`firestore.rules`](firestore.rules): vagas são públicas para leitura, favoritos e cadastros são privados de cada pessoa, e respostas de avaliação e métricas de acesso só podem ser lidas pela administradora.

## Créditos das vagas

As vagas externas pertencem às fontes originais e sempre levam ao anúncio no site de origem: [GitHub frontendbr/vagas](https://github.com/frontendbr/vagas), [GitHub backend-br/vagas](https://github.com/backend-br/vagas), [Remotive](https://remotive.com), [RemoteOK](https://remoteok.com) e [Arbeitnow](https://www.arbeitnow.com).

---

Projeto extensionista do curso de Análise e Desenvolvimento de Sistemas (Estácio), desenvolvido por [Karen Brasil](https://github.com/KarenBrasil).
