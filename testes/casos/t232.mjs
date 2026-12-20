// Pedido do Vitor em 19/12/2026: tocar numa parcela já paga abre a lista
// dos pagamentos dela, com as datas, e "+ Acrescentar pagamento".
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


// Parcela 1 paga com um pagamento só (o valor que já vem preenchido).
await page.click('#folha .linha:has-text("Parcela 1 de 12")'); await page.waitForTimeout(900);
await page.click('#folha .btn-ouro:has-text("Registrar pagamento")'); await page.waitForTimeout(1100);
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1400);

await page.click('#folha .linha:has-text("Parcela 1 de 12")'); await page.waitForTimeout(1000);
let titulo = limpo(await page.textContent('#folhaTitulo'));
let pags = await page.$$eval('#folha .pagamentos-da-parcela .linha', l => l.length).catch(() => 0);
const bAcr = limpo(await page.textContent('#folha .btn-acrescentar-pg').catch(() => ''));
conferir('1. tocar na parcela paga abre a lista dos pagamentos dela (e não um pagamento só)', titulo === 'Parcela 1 de 12' && pags === 1, titulo + ' · ' + pags);
conferir('2. com o botão "+ Acrescentar pagamento"', bAcr === '+ Acrescentar pagamento', bAcr);
const cab = limpo(await page.textContent('#folha .cartao').catch(() => ''));
conferir('3. mostra o vencimento, o valor, o recebido e quando foi paga', /Vencimento/.test(cab) && /Valor da parcela\s*R\$ 1\.083,3\d/.test(cab) && /Recebido/.test(cab) && /Paga em/.test(cab), cab);
conferir('4. o cartão dos pagamentos tem o seu "i"', await page.$('#folha .pagamentos-da-parcela .dica-i-botao, #folha .pagamentos-da-parcela [data-dica]') !== null);

await page.click('#folha .btn-acrescentar-pg'); await page.waitForTimeout(1200);
const t2 = limpo(await page.textContent('#folhaTitulo'));
const par2 = limpo(await page.textContent('#folha').catch(() => ''));
conferir('5. abre "Registrar pagamento" já na mesma parcela', t2 === 'Registrar pagamento' && /Parcela 1 de 12/.test(par2), t2 + ' · ' + par2.slice(0, 160));
await page.evaluate(() => { const i = document.querySelector('#folha .valor-grande'); i.value = 'R$ 200,00'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(300);
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1500);

await page.click('#folha .linha:has-text("Parcela 1 de 12")'); await page.waitForTimeout(1000);
pags = await page.$$eval('#folha .pagamentos-da-parcela .linha', l => l.length).catch(() => 0);
const lista = limpo(await page.textContent('#folha .pagamentos-da-parcela').catch(() => ''));
conferir('6. os dois pagamentos aparecem com as datas e a soma', pags === 2 && /R\$ 200,00/.test(lista) && /soma R\$ 1\.283,3\d/.test(lista), lista);
await page.screenshot({ path: dir + '/z232-pagamentos-parcela.png' });
await page.click('#folha .pagamentos-da-parcela .linha >> nth=1'); await page.waitForTimeout(1000);
conferir('7. tocar num pagamento abre ele para editar', limpo(await page.textContent('#folhaTitulo')) === 'Editar pagamento');

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
