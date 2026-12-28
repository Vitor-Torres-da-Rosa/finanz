// Finanz PRO (pedido de 27/12/2026): aba no Mais com grátis × PRO a
// R$ 19,90/mês (pagamento ainda sendo configurado). A conta grátis usa o
// app inteiro e o chat; só as fotos no chat têm limite (5 por mês).
// Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
import { createHash } from 'node:crypto';
import pg from 'pg';
import path from 'path';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch: true })).newPage();
// O chat mostra o anel por meio segundo antes de cada resposta.
const semAnel = () => page.waitForFunction(() => !document.querySelector('#folha .cv-pensando'), null, { timeout: 4000 }).catch(() => {});
const erros = [];
page.on('pageerror', e => { erros.push(e.message); console.log('PAGEERROR:', e.message); });
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 11, 27, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
// O PRO está oculto por enquanto (28/12/2026): só a conta staff vê.
const emailStaff = 't243-' + Date.now() + '-' + process.pid + '@exemplo.com';
const db = new pg.Client({ host: '/tmp', port: 55433, user: 'postgres', database: 'caixa_app' });
await db.connect();
await db.query('insert into public.staff (email_hash) values ($1) on conflict do nothing', [createHash('sha256').update(emailStaff.toLowerCase()).digest('hex')]);
await db.end();
await c.nth(0).fill('Fulana'); await c.nth(1).fill(emailStaff); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(4000);
// A staff testa como conta grátis (preço, limite de fotos, "Assinar").
await page.evaluate(() => localStorage.setItem('finanz.pro.verGratis', '1'));

await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const nu = m + 'nu', ca = m + 'ca', c6 = m + 'c6', cli = m + 'cl', sv = m + 'sv';
  const parcelas = [];
  for (let i = 0; i < 3; i++) parcelas.push({ id: m + 'p' + i, clienteId: cli, servicoId: sv, numero: i + 1, total: 3, valor: 50000, vencimento: '2026-' + String(10 + i).padStart(2, '0') + '-10', minimo: 0, jurosAtraso: 0, quitadaEm: '', pagamentoId: '' });
  const dados = {
    contas: [{ id: nu, nome: 'Nubank Exemplo', tipo: 'Conta corrente', saldoInicial: 100000 },
             { id: ca, nome: 'Carteira', tipo: 'Dinheiro físico', saldoInicial: 20000 },
             { id: c6, nome: 'Cartão C6', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 5, vencimento: 12 }],
    lancamentos: [{ id: m + 'a', tipo: 'saida', valor: 30000, descricao: 'Supermercado Exemplo', categoria: 'Alimentação', subcategoria: 'Mercado', data: '2026-12-03', contaId: nu }],
    clientes: [{ id: cli, nome: 'Cliente Exemplo', telefone: '(51) 90000-0000', endereco: '', obs: '', whatsapp: true }],
    servicos: [{ id: sv, clienteId: cli, nome: 'Serviço Exemplo', tipo: 'Serviço', valor: 150000, data: '2026-09-20', obs: '', despesas: [] }],
    parcelas, pagamentos: [] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);



const foto = path.join(dir, 't243-nota.jpg');
{ const p = await browser.newPage({ viewport: { width: 560, height: 760 }, deviceScaleFactor: 1.5 });
  await p.goto('file://' + path.join(path.dirname(dir), 'amostras', 'nota-mercado.html'));
  await p.screenshot({ path: foto, type: 'jpeg', quality: 70 }); await p.close(); }
await page.route('**/rest/v1/conversa_regras*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
await page.route('**/rest/v1/conversa_punicoes*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));

const rpcs = [];
page.on('request', rq => { if (/rpc\/marcar_interesse_pro/.test(rq.url())) rpcs.push(rq.postData() || ''); });
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
conferir('0. no Mais fica só o botão do PRO (a tabela abre ao tocar)', await page.locator('#telaMais #blocoPro').count() === 0 &&
  await page.locator('#telaMais > *').nth(1).evaluate(n => n.classList.contains('pp-entrada')) && /19,90 por mês/.test(limpo(await page.textContent('#telaMais .pp-entrada'))));
await page.click('#telaMais .pp-entrada'); await page.waitForTimeout(900);
const bloco = async () => limpo(await page.textContent('#blocoPro'));
let tb = await bloco();
conferir('1. ao tocar, abre o Finanz PRO: preço e frases', /Finanz PRO/.test(tb) && /19,90/.test(tb) && /Desbloqueie todo o poder/.test(tb) &&
  await page.locator('#folha.aberta #blocoPro').count() === 1, tb.slice(0, 120));
conferir('2. tabela Free × PRO com os 9 recursos e o "i"', /Recursos/.test(tb) && /Free/.test(tb) && /Premium/.test(tb) && await page.locator('#blocoPro .pp-item').count() === 9 &&
  await page.locator('#blocoPro .dica-i-botao[data-dica="pro.v3"]').count() === 1);
conferir('3. cada recurso tem "ver detalhes" e o check no PRO', await page.locator('#blocoPro .pp-ver').count() === 9 && await page.locator('#blocoPro .pp-marca').count() === 9);
const frees = await page.$$eval('#blocoPro .pp-item .pp-tc-free', ns => ns.map(n => n.textContent.trim()));
conferir('4. a coluna Free mostra o que o grátis tem', frees[0] === '5/mês' && frees.includes('Manual') && frees.includes('Básicos') && frees.filter(f => !f).length === 6, frees.join('|'));
conferir('4b. conta grátis vê o limite de fotos', /5\/mês/.test(tb));
await page.screenshot({ path: dir + '/t243-pro.png' });
await page.locator('#blocoPro .pp-item-whatsapp .pp-ver').click(); await page.waitForTimeout(800);
conferir('5. "ver detalhes" abre a explicação e conta o interesse', /Em breve/.test(limpo(await page.textContent('#blocoPro .pp-item-whatsapp .pp-det'))) && rpcs.some(r => /whatsapp/.test(r)), rpcs.join(','));
await page.click('#blocoPro .pp-assinar'); await page.waitForTimeout(500);
conferir('6. "Assinar" diz que o pagamento está sendo configurado', /configurando o pagamento/.test(limpo(await page.textContent('#blocoPro .pp-aviso'))) && rpcs.some(r => /assinar/.test(r)));

await page.goBack(); await page.waitForTimeout(600);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(900);
const ultima = async () => limpo(await page.locator('#folha .conversa-finanz:not(.conversa-aprendendo)').last().textContent());
await page.click('#folha .cv-brilho'); await page.waitForTimeout(200);
conferir('5b. o ✦ mostra o contador de fotos', /5 de 5 grátis/.test(limpo(await page.textContent('#folha .conversa-foto'))));
const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#folha .conversa-foto')]);
await fc.setFiles(foto); await page.waitForTimeout(400);
for (let i = 0; i < 60 && /Lendo a foto/.test(await ultima()); i++) await page.waitForTimeout(500);
conferir('6b. a foto grátis funciona', /Li a foto: R\$ 94,73/.test(await ultima()), await ultima());
await page.fill('#folha .conversa-campo', 'não'); await page.click('#folha .conversa-enviar'); await semAnel(); await page.waitForTimeout(300);
await page.evaluate(() => { for (let k = 0; k < localStorage.length; k++) { const c = localStorage.key(k); if (c.startsWith('finanz.pro.fotos:')) localStorage.setItem(c, '5'); } });
await page.click('#folha .cv-brilho'); await page.waitForTimeout(200);
await page.click('#folha .conversa-foto').catch(() => {}); await page.waitForTimeout(500);
conferir('7. passou do limite: avisa sem abrir a câmera e oferece o PRO', /já usou as 5 fotos grátis/.test(await ultima()) &&
  (await page.$$eval('#folha .conversa-opcao', ns => ns.map(n => n.textContent.trim()))).includes('Conhecer o PRO'), await ultima());
await page.screenshot({ path: dir + '/t243-limite.png' });
await page.fill('#folha .conversa-campo', 'gastei 30 de gasolina'); await page.click('#folha .conversa-enviar'); await semAnel(); await page.waitForTimeout(400);
conferir('8. o resto do chat continua liberado', !/fotos grátis/.test(await ultima()) && /30,00|conta|Qual/.test(await ultima()), await ultima());
await page.click('#folha .cv-pro'); await page.waitForTimeout(1200);
conferir('9. a coroa abre o PRO por cima do chat, sem sair dele', await page.locator('#folha .cv-pro-folha #blocoPro').isVisible() && await page.locator('#folha .conversa-campo').count() === 1);
await page.click('#folha .cv-pro-voltar'); await page.waitForTimeout(300);
conferir('9b. "Voltar ao chat" volta para a conversa', !(await page.locator('#folha .cv-pro-folha').count()) && await page.locator('#folha .conversa-campo').isVisible());
// A engrenagem abre o menu mesmo com a conversa rolada até embaixo.
for (let i = 0; i < 8; i++) { await page.fill('#folha .conversa-campo', 'saldo'); await page.click('#folha .conversa-enviar'); await semAnel(); await page.waitForTimeout(150); }
await page.click('#folha .cv-config'); await page.waitForTimeout(300);
const caixaMenu = await page.locator('#folha .cv-topo .cv-menu.aberto').boundingBox();
conferir('9c. com a conversa longa, o menu da engrenagem aparece na tela', !!caixaMenu && caixaMenu.y >= 0 && caixaMenu.y < 400 && await page.locator('#folha .conversa-sair').isVisible(), JSON.stringify(caixaMenu));
conferir('10. sem erro na página', !erros.length, erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
