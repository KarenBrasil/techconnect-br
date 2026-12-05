import { ScrollViewStyleReset } from 'expo-router/html';

// This file is web-only and used to configure the root HTML for every
// web page during static rendering.
// The contents of this function only run in Node.js environments and
// do not have access to the DOM or browser APIs.
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        {/* Prévia do link (LinkedIn, WhatsApp, Google) */}
        <meta name="description" content={SITE.description} />
        <meta name="author" content={SITE.author} />
        <meta property="article:author" content={SITE.author} />
        <meta name="publish_date" property="og:publish_date" content={SITE.publishedAt} />
        <meta property="article:published_time" content={SITE.publishedAt} />
        <meta name="theme-color" content="#7AE04A" />
        <link rel="canonical" href={SITE.url} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="TechConnect" />
        <meta property="og:locale" content="pt_BR" />
        <meta property="og:url" content={SITE.url} />
        <meta property="og:title" content={SITE.title} />
        <meta property="og:description" content={SITE.description} />
        <meta property="og:image" content={SITE.image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="TechConnect: vagas de tecnologia em um só lugar" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={SITE.title} />
        <meta name="twitter:description" content={SITE.description} />
        <meta name="twitter:image" content={SITE.image} />

        {/* 
          Disable body scrolling on web. This makes ScrollView components work closer to how they do on native. 
          However, body scrolling is often nice to have for mobile web. If you want to enable it, remove this line.
        */}
        <ScrollViewStyleReset />

        {/* Using raw CSS styles as an escape-hatch to ensure the background color never flickers in dark-mode. */}
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
        {/* Add any additional <head> elements that you want globally available on web... */}
      </head>
      <body>{children}</body>
    </html>
  );
}

const SITE = {
  url: 'https://techconnect-br.vercel.app',
  title: 'TechConnect | Vagas de tecnologia em um só lugar',
  description:
    'Vagas de tecnologia do GitHub, Remotive, RemoteOK e Arbeitnow em um só app, com busca, filtros (remoto, CLT, PJ, freelance) e vagas exclusivas de recrutadores e empresas.',
  image: 'https://techconnect-br.vercel.app/og-image.png',
  author: 'Karen Brasil',
  publishedAt: '2026-09-19T00:00:00-03:00',
};

const responsiveBackground = `
body {
  background-color: #fff;
}
@media (prefers-color-scheme: dark) {
  body {
    background-color: #000;
  }
}`;
