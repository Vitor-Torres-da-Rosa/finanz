// Fatura do Inter com só o cartão do C6 cadastrado (pedido do Vitor em
// 01/12/2026): o app reconhecia o Inter mas punha tudo no C6 Bank. O
// cartão tem de ser do banco da fatura; se não existe, importar cria.
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t215-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-inter', nome:'Banco Inter', tipo:'Conta corrente', saldoInicial:0 },
                          { id: m + '-cartao', nome:'C6 Bank', tipo:'Cartão de crédito', saldoInicial:0,
                            banco:'c6', fechamento:3, vencimento:10, limite:1000000 }], lancamentos:[] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

page.on('filechooser', async fc => { await fc.setFiles(amostras + '/inter-fatura-deb-parcial.pdf'); });
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
await page.click('#telaMais .linha:has-text("Importar extrato")');
await page.waitForSelector('#folha .item-extrato', { timeout: 60000 }); await page.waitForTimeout(800);
const sel = await page.evaluate(() => { const s = document.querySelector('#folha .selecao .rotulo-valor'); return s ? s.textContent : ''; });
conferir('1. o cartão escolhido não é o do C6 nem a conta corrente do Inter: é criar o cartão do Inter', /^\+ Criar o cartão Banco Inter$/.test(sel), sel);
const nota = limpo(await page.textContent('#folha'));
conferir('1b. a folha explica que o cartão nasce ao importar, vencendo no dia impresso',
  /Você ainda não tem o cartão Banco Inter no app: ele é criado ao importar, vencendo todo dia 10\. Tudo entra na fatura de \S+ de 2026, que vence em 10\/09\/2026\./.test(nota),
  (nota.match(/Você ainda.{0,260}/) || [''])[0]);
await page.click('#folha .selecao'); await page.waitForTimeout(600);
const ops = await page.evaluate(() => [...document.querySelectorAll('#escolhaLista .escolha-item')].map(o => o.textContent.replace(/\s+/g, ' ').trim()).filter(t => t && t !== 'Cancelar'));
conferir('1c. na lista da fatura só aparecem cartões de crédito (e criar o do Inter)', ops.length >= 2 && ops.every(o => /Cartão de crédito/.test(o)), ops.join(' | '));
await page.screenshot({ path: dir + '/z215-escolha.png' });
await page.goBack(); await page.waitForTimeout(600);
await page.click('#folha button:has-text("Importar")'); await page.waitForTimeout(700);
const pergunta = limpo(await page.textContent('#dialogoTexto'));
conferir('2. a pergunta avisa que cria a conta', /"Banco Inter \(cartão\)" \(Cartão de crédito\)\. Essa conta ainda não existe: eu crio agora\./.test(pergunta), pergunta.slice(0, 200));
await page.click('#dialogoAcoes button:has-text("Sim, pode lançar")'); await page.waitForTimeout(2000);
await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(1200);
const ini = limpo(await page.textContent('#telaInicio'));
conferir('3. o cartão do Inter foi criado com a compra, e o do C6 ficou sem nada', /Banco Inter \(cartão\)/.test(ini) && /C6 Bank\s*Sem gastos ainda/.test(ini), (ini.match(/Cartões.{0,200}/) || [''])[0]);
await page.screenshot({ path: dir + '/z215-cartao-inter.png' });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
