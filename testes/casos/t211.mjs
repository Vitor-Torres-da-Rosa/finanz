// Transferência pela metade (pedido do Vitor em 30/11/2026): tirando o
// extrato de um lado, o outro ficava com a marca de transferência
// apontando para o nada. Sumia da aba de Transferências e não podia ser
// juntado de novo com o lado reimportado. Agora a marca morta sai sozinha:
// volta a ser despesa e o par com o lado novo volta a ser sugerido.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 10, 20, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t211-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas: [{ id: m + 'c6', nome: 'C6 Bank', tipo: 'Conta corrente', saldoInicial: 500000 },
                           { id: m + 'it', nome: 'Itaú', tipo: 'Conta corrente', saldoInicial: 0 }],
    lancamentos: [
      // A perna do C6, ainda marcada com o lado do Itaú que foi apagado.
      { id: m + 's', tipo: 'saida', valor: 182496, descricao: 'Pix enviado para FULANO', categoria: 'Outros', data: '2026-11-18', contaId: m + 'c6', parTransferencia: m + 'apagado' },
      // A entrada do Itaú, reimportada (nova, sem marca).
      { id: m + 'e', tipo: 'entrada', valor: 182496, descricao: 'PIX RECEBIDO FULANO', categoria: 'Outros', data: '2026-11-18', contaId: m + 'it' }
    ] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#dialogoAcoes button').catch(() => {}); await page.waitForTimeout(800);

await page.click('#navegacao button:has-text("Transações")'); await page.waitForTimeout(1500);
const lista = limpo(await page.textContent('#telaTransacoes'));
conferir('1. a perna do C6 volta a ser uma saída comum (sem a etiqueta de transferência)', /Pix enviado para FULANO/.test(lista) && !/transferência com/.test(lista), (lista.match(/Pix enviado para FULANO.{0,80}/) || [''])[0]);
await page.click('#telaTransacoes button:has-text("Transferências")'); await page.waitForTimeout(1200);
const aba = limpo(await page.textContent('#telaTransacoes'));
conferir('2. na aba de Transferências, o par com a entrada reimportada volta a ser sugerido', /C6 Bank → Itaú/.test(aba) && /ainda não juntada/.test(aba), aba.slice(0, 200));
await page.screenshot({ path: dir + '/z211-transferencia-orfa.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
