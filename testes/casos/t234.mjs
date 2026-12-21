// Pedido do Vitor em 21/12/2026: no fim do combinado, todas as parcelas
// abertas ficam cheias e só a última fica quebrada (nada de 4.015 + 1.500).
import { chromium, dir, ENDERECO, irParaClientes } from '../comum.mjs';
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true, isMobile:true })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('dbg-' + Date.now() + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await irParaClientes(page);
await page.click('#telaInicio .cartao-acao:has-text("+ Novo")'); await page.waitForTimeout(800);
await page.locator('#folha input.entrada[type=text]').first().fill('Cliente Exemplo');
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1200);
await page.click('#telaInicio .linha-alvo:has-text("Cliente Exemplo")'); await page.waitForTimeout(900);
await page.click('#folha .btn-ouro:has-text("Nova venda ou serviço")'); await page.waitForTimeout(1000);
await page.locator('#folha .campo:has-text("Valor combinado") input').fill('1300000');
await page.locator('#folha input.entrada[type=text]').first().fill('Obra');
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1800);
await page.click('#dialogoAcoes button:has-text("Combinar parcelas")'); await page.waitForTimeout(1400);
await page.click('#folha .campo:has-text("Em quantas vezes") .selecao'); await page.waitForTimeout(600);
await page.click('#escolhaLista .escolha-item:has-text("12x")'); await page.waitForTimeout(800);
await page.click('#folha .btn-ouro:has-text("Confirmar parcelamento")'); await page.waitForTimeout(900);
await page.click('#dialogoAcoes button:has-text("Confirmar")'); await page.waitForTimeout(1800);
await page.click('#folha .aba-cliente button:has-text("Parcelas")'); await page.waitForTimeout(800);



const valores = async () => (await page.$$eval('#folha .lista-parcelas .linha', ls => ls.map(l => l.textContent.replace(/\s+/g, ' ').trim())));
const faltaTopo = async () => limpo(await page.textContent('#folha')).match(/Falta\s*R\$ ([\d.,]+)/)?.[1];


const fechar = async (n, valor) => {
  await page.click('#folha .linha:has-text("Parcela ' + n + ' de")'); await page.waitForTimeout(900);
  await page.click('#folha .btn-ouro:has-text("Registrar pagamento")'); await page.waitForTimeout(1100);
  await page.evaluate((v) => { const i = document.querySelector('#folha .valor-grande'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, valor); await page.waitForTimeout(300);
  await page.click('#folha .escolha-falta button:has-text("Fechar a parcela")'); await page.waitForTimeout(300);
  await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1500);
};
await fechar(1, 'R$ 500,00');
const f1 = await faltaTopo();
await fechar(2, 'R$ 300,00');
const f2 = await faltaTopo();
const vs = await valores();
console.log(f1, f2, vs.slice(-3));
const abertas = vs.filter(t => !/^✓/.test(t)).map(t => t.match(/R\$ ([\d.,]+)$/)[1]);
const meio = abertas.slice(0, -1);
conferir('1. todas as abertas ficam cheias, só a última quebrada', meio.every(v => /^1\.083,3\d$/.test(v)) && /^283,\d\d$/.test(abertas[abertas.length - 1]), abertas.join(' | '));
const num = (t) => Number(String(t).replace(/\./g, '').replace(',', '.'));
conferir('2. o total que falta não muda com a arrumação', Math.abs(num(f1) - num(f2) - 300) < 0.2, f1 + ' → ' + f2);
await page.screenshot({ path: dir + '/z234-ponta.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
