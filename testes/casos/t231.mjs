// Pedido do Vitor em 18/12/2026: (1) a lista de parcelas tem de deixar ver
// até a última; (2) no pagamento de uma parcela paga em parte, dá para
// lançar o outro pagamento dela dali mesmo, já com o que falta.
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

const rola = await page.$eval('#folha .lista-parcelas', el => ({ classe: el.className, ob: getComputedStyle(el).overscrollBehaviorY, mh: el.clientHeight }));
conferir('1. a lista rola, mas chegando ao fim a folha continua rolando (sem "contain")', /com-rolagem/.test(rola.classe) && rola.ob !== 'contain' && rola.mh <= 844 * 0.55 + 1, JSON.stringify(rola));
// No fim da folha a última parcela aparece inteira.
const fim = await page.evaluate(() => { const f = document.getElementById('folha'); const l = f.querySelector('.lista-parcelas'); l.scrollTop = 1e6; f.scrollTop = 1e6;
  const u = [...l.querySelectorAll('.linha')].pop().getBoundingClientRect(); return u.bottom <= innerHeight; });
conferir('2. rolando tudo, a última parcela fica à vista', fim);

await page.click('#folha .linha:has-text("Parcela 1 de 12")'); await page.waitForTimeout(900);
await page.click('#folha .btn-ouro:has-text("Registrar pagamento")'); await page.waitForTimeout(1100);
await page.evaluate(() => { const i = document.querySelector('#folha .valor-grande'); i.value = 'R$ 500,00'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(300);
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1400);
await page.click('#folha :text("Histórico de pagamentos")'); await page.waitForTimeout(600);
await page.click('#folha .linha:has-text("R$ 500,00") >> nth=-1'); await page.waitForTimeout(1000);
const titulo = limpo(await page.textContent('#folhaTitulo'));
const bOutro = limpo(await page.textContent('#folha .btn-outro-pg-parcela').catch(() => ''));
conferir('3. editando o pagamento da parcela paga em parte, aparece o botão do outro pagamento com o que falta', titulo === 'Editar pagamento' && /\+ Outro pagamento nesta parcela · falta R\$ 583,34/.test(bOutro), titulo + ' · ' + bOutro);
await page.click('#folha .btn-outro-pg-parcela'); await page.waitForTimeout(1200);
const t2 = limpo(await page.textContent('#folhaTitulo'));
const v2 = limpo(await page.inputValue('#folha .valor-grande'));
const par2 = limpo(await page.textContent('#folha').catch(() => ''));
conferir('4. abre "Registrar pagamento" da mesma parcela, já com o que falta', t2 === 'Registrar pagamento' && v2 === 'R$ 583,34' && /Parcela 1 de 12/.test(par2), t2 + ' · ' + v2 + ' · ' + par2.slice(0, 200));
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1400);
const ficha = limpo(await page.textContent('#folha'));
conferir('5. a parcela 1 fica paga com os dois pagamentos', /Obra · 1 de 12 paga\(s\)/.test(ficha), (ficha.match(/Obra ·.{0,40}/) || [''])[0]);

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
