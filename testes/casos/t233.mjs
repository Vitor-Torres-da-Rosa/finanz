// Pedido do Vitor em 21/12/2026: pagamento acrescentado numa parcela que
// foi fechada com menos soma nela até o valor dela; só o que passar abate
// as próximas.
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

// Parcela 1 (R$ 1.083,34) fechada com R$ 500: os 583,34 vão para o fim.
await page.click('#folha .linha:has-text("Parcela 1 de 12")'); await page.waitForTimeout(900);
await page.click('#folha .btn-ouro:has-text("Registrar pagamento")'); await page.waitForTimeout(1100);
await page.evaluate(() => { const i = document.querySelector('#folha .valor-grande'); i.value = 'R$ 500,00'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(300);
await page.click('#folha .escolha-falta button:has-text("Fechar a parcela")'); await page.waitForTimeout(300);
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1500);
const antes = await valores(); const faltaAntes = await faltaTopo();
console.log('ANTES', faltaAntes, JSON.stringify(antes.slice(0, 3)), antes.slice(-2));

await page.click('#folha .linha:has-text("Parcela 1 de")'); await page.waitForTimeout(1000);
const folhaP = limpo(await page.textContent('#folha .cartao'));
conferir('1. a parcela fechada com menos mostra quanto falta para completar', /Falta para completar\s*R\$ 583,34/.test(folhaP), folhaP);
await page.click('#folha .btn-acrescentar-pg'); await page.waitForTimeout(1200);
await page.evaluate(() => { const i = document.querySelector('#folha .valor-grande'); i.value = 'R$ 300,00'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(400);
const nota = limpo(await page.textContent('#folha .nota-fechada').catch(() => ''));
conferir('2. a tela diz que soma nesta parcela (e não que abate as próximas)', /Soma nesta parcela, que fica com R\$ 800,00 de R\$ 1\.083,34/.test(nota), nota);
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1500);
const depois = await valores(); const faltaDepois = await faltaTopo();
console.log('DEPOIS', faltaDepois, JSON.stringify(depois.slice(0, 3)), depois.slice(-2));
conferir('3. a parcela 1 fica com os R$ 800,00', /Parcela 1 de \d+.*R\$ 800,00/.test(depois[0]), depois[0]);
conferir('4. a parcela 2 continua inteira (nada abatido dela)', /Parcela 2 de \d+.*R\$ 1\.083,3\d/.test(depois[1]), depois[1]);
const num = (t) => Number(String(t).replace(/\./g, '').replace(',', '.'));
conferir('5. o que falta no total cai os R$ 300,00', Math.abs(num(faltaAntes) - num(faltaDepois) - 300) < 0.02, faltaAntes + ' → ' + faltaDepois);

// Passando do valor da parcela, só o excedente abate a próxima.
await page.click('#folha .linha:has-text("Parcela 1 de")'); await page.waitForTimeout(1000);
await page.click('#folha .btn-acrescentar-pg'); await page.waitForTimeout(1200);
await page.evaluate(() => { const i = document.querySelector('#folha .valor-grande'); i.value = 'R$ 483,34'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(400);
const nota2 = limpo(await page.textContent('#folha .nota-fechada').catch(() => ''));
conferir('6. passando do valor, só o que passa abate as próximas', /chega a R\$ 1\.083,34 e os R\$ 200,00 que passaram abatem as próximas/.test(nota2), nota2);
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1500);
const fim = await valores(); const faltaFim = await faltaTopo();
conferir('7. a parcela 1 fica com tudo o que entrou nela, e o total que falta cai o valor pago', /Parcela 1 de \d+.*R\$ 1\.283,34/.test(fim[0]) && Math.abs(num(faltaDepois) - num(faltaFim) - 483.34) < 0.2, fim[0] + ' · ' + faltaDepois + ' → ' + faltaFim);
await page.screenshot({ path: dir + '/z233-parcela-fechada.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
