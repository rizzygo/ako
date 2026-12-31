// Gera as imagens de compartilhamento (Open Graph, 1200x630) do Ako, dos Favos e das lições.
// Uso, na raiz do repositório: node icones/og/gerar.js
// Precisa do Playwright com Chromium. A fonte Outfit vem do Google Fonts.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const raiz = path.join(__dirname, '..', '..');
const zumi = (nome) => 'data:image/png;base64,' + fs.readFileSync(path.join(raiz, 'zumi', nome)).toString('base64');

const IMAGENS = [
  { arquivo: 'ako.png', rotulo: 'Rizzygo Ako', titulo: 'Sua trilha em TI, montada com você.',
    apoio: 'Primeiros passos em TI e Platform Engineering. Em português, gratuito e sem cadastro.', zumi: 'abelha-estudando-fundo-escuro.png' },
  { arquivo: 'favos.png', z: true, rotulo: 'Favos', titulo: 'Skills abertas para a sua IA de código.',
    apoio: 'A IA explica antes de mudar, ensina perguntando e segue as trilhas do Ako.', zumi: 'abelha-ideia-fundo-escuro.png' },
  { arquivo: 'licoes.png', rotulo: 'Lições do Ako', titulo: 'Lições práticas em português.',
    apoio: 'Terminal, Linux, redes, Git, IA, SRE e plataforma, com exercícios.', zumi: 'abelha-ola-fundo-escuro.png' },
];

// Símbolo de cada imagem: a abelha (Z) do app; `z: true` mantém o Z da Rizzygo.
const Z = '<svg viewBox="0 0 64 64"><path d="M13 14L32 32" fill="none" stroke="#F5A524" stroke-width="8" stroke-linecap="round"/><path d="M13 14H51L13 50H51" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 27L32 32" fill="none" stroke="#F5A524" stroke-width="8" stroke-linecap="round"/></svg>';
const ABELHA = '<svg viewBox="0 0 64 64"><g transform="translate(-10.142 -15.305) scale(0.21071)"><path fill="#FFFFFF" d="M118.96 290.85L236.00 222.00L123.85 222.00C138.25 194.65 166.94 176.00 200.00 176.00C237.38 176.00 269.18 199.84 281.04 233.15L164.00 302.00L276.15 302.00C261.75 329.35 233.06 348.00 200.00 348.00C162.62 348.00 130.82 324.16 118.96 290.85Z"/><path fill="#FFFFFF" d="M216.34 146.18C213.14 144.42 209.62 143.16 205.90 142.51Q209.28 128.38 216.27 119.98Q222.20 112.87 231.40 109.04C232.69 104.40 236.95 101.00 242.00 101.00C248.08 101.00 253.00 105.92 253.00 112.00C253.00 118.08 248.08 123.00 242.00 123.00C238.98 123.00 236.24 121.78 234.26 119.81Q228.47 122.53 224.73 127.02Q219.10 133.77 216.34 146.18ZM183.66 146.18Q180.90 133.77 175.27 127.02Q171.53 122.53 165.74 119.81C163.76 121.78 161.02 123.00 158.00 123.00C151.92 123.00 147.00 118.08 147.00 112.00C147.00 105.92 151.92 101.00 158.00 101.00C163.05 101.00 167.31 104.40 168.60 109.04Q177.80 112.87 183.73 119.98Q190.72 128.38 194.10 142.51C190.38 143.16 186.86 144.42 183.66 146.18Z"/><path fill="#F5A524" d="M347.97 115.03C359.68 133.76 344.11 164.61 313.20 183.92C301.08 191.49 288.41 196.17 276.78 197.93C265.16 184.01 249.83 173.31 232.30 167.33C234.01 150.20 248.36 130.10 270.80 116.08C301.72 96.76 336.26 96.29 347.97 115.03ZM123.22 197.93C111.59 196.17 98.92 191.49 86.80 183.92C55.89 164.61 40.32 133.76 52.03 115.03C63.74 96.29 98.28 96.76 129.20 116.08C151.64 130.10 165.99 150.20 167.70 167.33C150.17 173.31 134.84 184.01 123.22 197.93Z"/><path fill="#FFFFFF" d="M233.45 169.86C223.01 166.07 211.75 164.00 200.00 164.00C188.25 164.00 176.99 166.07 166.55 169.86C169.45 154.01 183.32 142.00 200.00 142.00C216.68 142.00 230.55 154.01 233.45 169.86Z"/></g></svg>';

const html = (i) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&display=swap">
<style>
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;overflow:hidden;font-family:Outfit,sans-serif;color:#fff;background:#0B1B3A;position:relative}
  .brilho{position:absolute;right:-160px;top:-200px;width:760px;height:760px;border-radius:50%;
    background:radial-gradient(circle,rgba(31,79,216,.55),rgba(31,79,216,0) 65%)}
  .casca{position:relative;height:100%;padding:64px 72px;display:flex;flex-direction:column;max-width:800px}
  .marca{display:flex;align-items:center;gap:14px;font-weight:700;font-size:30px}
  .marca svg{width:44px;height:44px}
  .marca b{font-weight:400;color:#AEB9D3}
  .rotulo{align-self:flex-start;margin-top:auto;background:#F5A524;color:#0B1B3A;font-weight:700;font-size:24px;padding:8px 20px;border-radius:999px}
  h1{font-weight:800;font-size:72px;line-height:1.05;letter-spacing:-.02em;margin-top:20px}
  p{margin-top:22px;font-size:29px;line-height:1.3;color:#AEB9D3}
  .zumi{position:absolute;right:56px;bottom:70px;width:340px;height:340px;object-fit:contain}
  .traco{position:absolute;left:72px;bottom:0;width:180px;height:10px;background:#F5A524}
  .site{position:absolute;right:72px;bottom:28px;font-size:22px;color:#AEB9D3;font-weight:600}
</style></head><body>
<div class="brilho"></div>
<img class="zumi" src="${zumi(i.zumi)}" alt="">
<div class="casca">
  <div class="marca">${i.z ? Z : ABELHA}Rizzygo <b>Ako</b></div>
  <span class="rotulo">${i.rotulo}</span>
  <h1>${i.titulo}</h1>
  <p>${i.apoio}</p>
</div>
<div class="traco"></div><div class="site">ako.rizzygo.com.br</div>
</body></html>`;

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
  for (const i of IMAGENS) {
    await pagina.setContent(html(i), { waitUntil: 'networkidle' });
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.screenshot({ path: path.join(__dirname, i.arquivo) });
    console.log('ok', 'icones/og/' + i.arquivo);
  }
  await navegador.close();
})();
