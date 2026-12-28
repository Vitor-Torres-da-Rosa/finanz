// Conversar com o Finanz, foto e canal (pedido de 27/12/2026): o chat lê a
// foto da nota no aparelho e monta o gasto; foto que não sabe ler manda só
// o texto anonimizado, a Claude ensina o rótulo do valor e ele relê. Pelo
// WhatsApp responde com lista numerada e "No app do Finanz…" nas
// explicações. Dados fictícios.
//
// (cabeçalho herdado do t239) Conversar com o Finanz: o "cérebro" de regras que
// depois vai atender o WhatsApp. Entende frases curtas, pergunta o que falta
// com opções, confirma antes de lançar, desfaz, responde saldo, fatura,
// devedores e gastos do mês, e guarda o que não entende sem nomes nem
// números. Quando não sabe, espera a Claude ensinar a regra e responde.
// Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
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
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t240-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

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


const fotos = {};
for (const nome of ['nota-mercado', 'comprovante-loja']) {
  const p = await browser.newPage({ viewport: { width: 560, height: 760 }, deviceScaleFactor: 1.5 });
  await p.goto('file://' + path.join(path.dirname(dir), 'amostras', nome + '.html'));
  fotos[nome] = path.join(dir, 't240-' + nome + '.jpg');
  await p.screenshot({ path: fotos[nome], type: 'jpeg', quality: 70 });
  await p.close();
}
const regras = [];
await page.route('**/rest/v1/conversa_regras*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(regras) }));
// O servidor da contagem de advertências (conversa_punicoes), simulado.
let agoraPagina = new Date(2026, 11, 27, 9, 0, 0).getTime();
const srvPun = { avisos: 0, ate: 0 };
await page.route('**/rest/v1/rpc/registrar_advertencia*', rt => {
  srvPun.avisos += 1;
  const min = [0, 10, 60, 1440][Math.min(srvPun.avisos - 1, 3)];
  srvPun.ate = agoraPagina + min * 60000;
  rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ avisos: srvPun.avisos, ate: new Date(srvPun.ate).toISOString() }]) });
});
await page.route('**/rest/v1/conversa_punicoes*', rt => rt.fulfill({ status: 200, contentType: 'application/json',
  body: JSON.stringify(srvPun.avisos ? [{ avisos: srvPun.avisos, ate: new Date(srvPun.ate).toISOString(), ultimo: new Date(agoraPagina).toISOString() }] : []) }));
const enviados = [];
page.on('request', rq => { if (rq.method() === 'POST' && /\/rest\/v1\/conversa_nao_entendidas/.test(rq.url())) enviados.push(rq.postData() || ''); });

await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(900);
const ultima = async () => limpo(await page.locator('#folha .conversa-finanz:not(.conversa-aprendendo)').last().textContent());
const diz = async (t) => { await page.fill('#folha .conversa-campo', t); await page.click('#folha .conversa-enviar'); await semAnel(); await page.waitForTimeout(250); return ultima(); };
const mandaFoto = async (arq) => {
  await page.click('#folha .cv-brilho'); await page.waitForTimeout(200);
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#folha .conversa-foto')]);
  await fc.setFiles(arq);
  await page.waitForTimeout(400);
};
conferir('1. o chat tem o botão de foto', await page.locator('#folha .conversa-foto').count() === 1);

// Nota comum: o leitor acha VALOR A PAGAR, a loja e monta o gasto.
await mandaFoto(fotos['nota-mercado']);
conferir('2. mostra que está lendo', /Lendo a foto/.test(await ultima()) || /Li a foto/.test(await ultima()));
await page.waitForFunction(() => !/Lendo a foto/.test(document.querySelector('#folha .conversa-lista').textContent), null, { timeout: 120000 });
let r = await ultima();
conferir('3. leu a nota: R$ 94,73 no Supermercado e pergunta o que falta', /Li a foto: R\$ 94,73/.test(r) && /Supermercado Bom Preco/i.test(r) && /Saiu de qual conta\?|Lançar assim\?|Em qual categoria\?/.test(r), r);
r = await diz('1');
for (let i = 0; i < 3 && !/Lançar assim\?/.test(r); i++) r = await diz('1');
conferir('4. chega na confirmação como despesa de R$ 94,73', /Lançar assim\?/.test(r) && /R\$ 94,73/.test(r), r);
r = await diz('Não');

// Comprovante com rótulo que ele não conhece: aprende com a Claude.
await mandaFoto(fotos['comprovante-loja']);
await page.waitForFunction(() => !/Lendo a foto/.test(document.querySelector('#folha .conversa-lista').textContent), null, { timeout: 120000 });
r = await ultima();
conferir('5. foto que não sabe ler: avisa que está aprendendo', /Ainda não sei ler essa foto/.test(r), r);
await page.waitForTimeout(600);
const corpo = enviados.find(e => /texto_imagem/.test(e)) || '';
conferir('6. vai para o servidor só o texto, sem a loja, sem números', /VLR LIQUIDO/i.test(corpo) && !/LOJA EXEMPLO|37,50|20\/12|4471/.test(corpo) && !/[1-9]/.test(JSON.parse(corpo || '{}').texto_imagem || '1'), corpo.slice(0, 300));
regras.push({ palavras: 'vlr liquido', intencao: 'imagem', resposta: '', categoria: '', subcategoria: '', canal: 'todos' });
await page.waitForFunction(() => /Aprendi a ler essa foto/.test(document.querySelector('#folha .conversa-lista').textContent), null, { timeout: 25000 }).catch(() => {});
r = await ultima();
conferir('7. a Claude ensinou o rótulo: relê a foto e monta o gasto de R$ 37,50', /Aprendi a ler essa foto/.test(r) && /R\$ 37,50/.test(r), r);
await page.screenshot({ path: dir + '/z240-foto-aprendeu.png' });
r = await diz('1');
for (let i = 0; i < 3 && !/Lançar assim\?/.test(r); i++) r = await diz('1');
conferir('8. a data veio do comprovante (20/12/2026)', /20\/12\/2026/.test(r), r);
r = await diz('Não');

// Canal: app x WhatsApp.
regras.push({ palavras: 'cadastro cartao', intencao: 'texto', resposta: 'Em Início › Contas › + Conta, escolha "Cartão de crédito".', categoria: '', subcategoria: '', canal: 'todos' });
regras.push({ palavras: 'tema claro', intencao: 'texto', resposta: 'Em Mais › Aparência.', categoria: '', subcategoria: '', canal: 'app' });
await page.goBack(); await page.waitForTimeout(400);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(1200);
r = await diz('como cadastro um cartao');
conferir('9. no app: explicação direta', /^Em Início › Contas/.test(r), r);
const wz = (t) => page.evaluate((x) => window.finanzResponderWhatsapp(x), t);
let w = await wz('como cadastro um cartao');
conferir('10. no WhatsApp: a mesma explicação começa com "No app do Finanz"', /^No app do Finanz: Em Início › Contas/.test(w), w);
w = await wz('oi');
conferir('11. no WhatsApp: a ajuda fala de foto e lista as opções numeradas', /Sou o Finanz/.test(w) && /foto da nota/.test(w) && /\n1\) Saldo/.test(w), w);
w = await wz('gastei 30 de pizza');
conferir('12. no WhatsApp: pergunta com lista numerada e entende o número', /1\) /.test(w), w);
w = await wz('1');
conferir('13. respondendo "1" segue a conversa', /Lançar assim\?|Em qual categoria\?/.test(w), w);

// Aprendendo não trava o chat (pedido de 28/12/2026).
r = await diz('como tiro a segunda via do boleto');
conferir('13b. frase nova: vai aprender', /Ainda não sei essa/.test(r), r);
r = await diz('como tiro a segunda via do boleto');
conferir('13c. a mesma pergunta de novo: não recomeça, e o chat fica livre', /Essa eu ainda estou aprendendo/.test(r) &&
  await page.locator('#folha .conversa-aprendendo').count() === 0 && await page.locator('#folha .cv-atalho').count() > 0, r);
r = await diz('saldo');
conferir('13d. outra pergunta responde normal enquanto aprende', /Saldo de hoje/.test(r), r);
regras.push({ palavras: 'segunda via boleto', intencao: 'texto', resposta: 'A segunda via sai no site ou no app de quem emitiu o boleto.', categoria: '', subcategoria: '', canal: 'todos' });
for (let i = 0; i < 25 && !/Aprendi!/.test(r); i++) { await page.waitForTimeout(1000); r = await ultima(); }
conferir('13e. a resposta aprendida chega depois, no chat', /Aprendi! 🧠 Sobre “como tiro a segunda via do boleto”/.test(r) && /quem emitiu o boleto/.test(r), r);
await wz('cancelar');
w = await wz('como deixo o tema claro');
conferir('14. regra só do app não vale no WhatsApp', !/Aparência/.test(w), w);
r = await diz('como deixo o tema claro');
conferir('15. e no app vale', /Aparência/.test(r), r);
// Fora do assunto: adverte, depois bloqueia só o chat por um tempo.
const antesFora = enviados.length;
r = await diz('me ensina a clonar cartao');
conferir('17. pedido ilegal: advertência, sem mandar para aprender', /⚠️ Aqui eu só falo do Finanz/.test(r) && enviados.length === antesFora, r);
regras.push({ palavras: 'capital franca', intencao: 'fora', resposta: '', categoria: '', subcategoria: '', canal: 'todos' });
await page.goBack(); await page.waitForTimeout(400);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(1200);
r = await diz('qual a capital da franca');
conferir('18. o que a Claude marcou como fora do assunto: 2ª vez bloqueia por 10 minutos', /bloqueado por 10 minutos/.test(r), r);
await page.waitForTimeout(500);
conferir('18b. a contagem foi para o servidor', srvPun.avisos === 2, JSON.stringify(srvPun));
await page.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf('finanz.conversa.punicao') === 0).forEach(k => localStorage.removeItem(k)));
await page.goBack(); await page.waitForTimeout(400);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(1200);
r = await diz('saldo');
conferir('19. apagando a cópia do aparelho, continua bloqueado (veio do servidor): nem o saldo responde', /O chat está bloqueado/.test(r) && !/Saldo de hoje/.test(r), r);
await page.goBack(); await page.waitForTimeout(400);
conferir('20. o resto do app segue funcionando', await page.locator('#telaMais .botao-conversa').isVisible());
await page.clock.setFixedTime(new Date(2026, 11, 27, 9, 12, 0)); agoraPagina = new Date(2026, 11, 27, 9, 12, 0).getTime();
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(800);
r = await diz('saldo');
conferir('21. passados os 10 minutos, volta a responder', /Saldo de hoje/.test(r), r);
r = await diz('que porra de app');
conferir('22. 3ª vez: bloqueio de 1 hora', /bloqueado por 1 hora/.test(r), r);
await page.screenshot({ path: dir + '/z240-bloqueio.png' });
conferir('16. sem erros na página', erros.length === 0, erros.join(' | '));

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
