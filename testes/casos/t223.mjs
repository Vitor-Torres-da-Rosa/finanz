// Link do cliente e PDF (pedido do Vitor em 10/12/2026): uma área à parte,
// aberta por link, onde o cliente vê as datas e os pagamentos que já fez;
// botões para ligar e desligar o que aparece; e o PDF do que já foi pago
// com as mesmas escolhas. O que o cliente vê sobe cifrado: a chave fica só
// no link, depois do "#".
import { chromium, dir, ENDERECO, irParaClientes } from '../comum.mjs';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, acceptDownloads: true })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 11, 10, 10, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('finanz.cofre.auto', 'senha-do-cofre-123'); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t223-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const cl = m + 'cl';
  const dados = { perfil: { nome: 'Vitor' }, contas: [{ id: m + 'cc', nome: 'Banco Inter', tipo: 'Conta corrente', saldoInicial: 0 }], lancamentos: [],
    clientes: [{ id: cl, nome: 'Cliente Exemplo', telefone: '', obs: 'nota interna que o cliente não vê' }],
    servicos: [{ id: m + 's1', clienteId: cl, nome: 'Reforma da cozinha', tipo: 'Serviço', valor: 300000, data: '2026-11-01' }],
    pagamentos: [{ id: m + 'p1', clienteId: cl, servicoId: m + 's1', valor: 100000, data: '2026-11-05', obs: 'entrada em dinheiro' },
                 { id: m + 'p2', clienteId: cl, servicoId: m + 's1', valor: 50000, data: '2026-12-05' }],
    parcelas: [{ id: m + 'q3', clienteId: cl, servicoId: m + 's1', numero: 3, total: 3, valor: 150000, vencimento: '2027-01-05' }] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await irParaClientes(page); await page.waitForTimeout(900);
await page.click('#telaInicio .linha-alvo:has-text("Cliente Exemplo")'); await page.waitForTimeout(1200);
await page.click('#folha .btn-para-cliente'); await page.waitForTimeout(900);

const chaves = await page.$$eval('#folha .linha-chave', ns => ns.map(n => n.querySelector('.linha-titulo').textContent + '=' + n.getAttribute('aria-checked')));
conferir('1. os botões do que aparece, com o padrão: nome, pagamentos e total pago ligados', chaves.join('|') ===
  'Meu nome=true|Pagamentos recebidos=true|Total já pago=true|Quanto falta pagar=false|Próximas parcelas=false|O que foi contratado=false|Observações dos pagamentos=false', chaves.join(' | '));
await page.click('#folha .linha-chave:has-text("Próximas parcelas")'); await page.waitForTimeout(300);

// PDF antes do link: com as escolhas, sem internet
const [baixa] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#folha button:has-text("Gerar PDF")')]);
const caminho = dir + '/z223-pagamentos.pdf';
await baixa.saveAs(caminho);
const txt = limpo(execSync('pdftotext -layout ' + JSON.stringify(caminho) + ' -').toString());
conferir('2. o PDF traz os pagamentos, o total pago e as próximas parcelas, e não o que está desligado',
  /Cliente Exemplo/.test(txt) && /05\/11\/2026 R\$ 1\.000,00/.test(txt) && /05\/12\/2026 R\$ 500,00/.test(txt) && /Já pago R\$ 1\.500,00/.test(txt) &&
  /PRÓXIMAS PARCELAS/.test(txt) && /05\/01\/2027 R\$ 1\.500,00/.test(txt) && !/Reforma/.test(txt) && !/entrada em dinheiro/.test(txt) && !/Falta pagar/.test(txt), txt.slice(0, 400));

await page.click('#folha button:has-text("Criar o link")'); await page.waitForTimeout(2500);
const url = limpo(await page.textContent('#folha .link-cliente-endereco').catch(() => ''));
conferir('3. o link aparece, com a chave depois do #', /cliente\.html#[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{40,}$/.test(url), url);
await page.screenshot({ path: dir + '/z223-folha.png', fullPage: true });

// o cliente abre, sem conta
const cliente = await (await browser.newContext({ viewport:{width:390,height:844} })).newPage();
cliente.on('pageerror', e => console.log('PAGEERROR cliente:', e.message));
await cliente.goto(url, { waitUntil:'networkidle' }); await cliente.waitForTimeout(1500);
let vê = limpo(await cliente.textContent('#pagina'));
conferir('4. o cliente vê o nome de quem mandou, o total pago, os pagamentos e as próximas parcelas',
  /Cliente Exemplo/.test(vê) && /Pagamentos com Vitor/.test(vê) && /Já pago\s*R\$\s*1\.500,00/.test(vê) &&
  /05\/12\/2026\s*R\$\s*500,00/.test(vê) && /05\/11\/2026\s*R\$\s*1\.000,00/.test(vê) && /Próximas parcelas\s*05\/01\/2027\s*Parcela 3 de 3\s*R\$\s*1\.500,00/.test(vê), vê.slice(0, 400));
conferir('5. e não vê o que está desligado nem a nota interna', !/Reforma/.test(vê) && !/entrada em dinheiro/.test(vê) && !/Falta pagar/.test(vê) && !/nota interna/.test(vê));
await cliente.screenshot({ path: dir + '/z223-cliente.png', fullPage: true });

// o servidor só tem texto cifrado
const doServidor = await cliente.evaluate(async (id) => {
  const cfg = window.FINANZ_CONFIG;
  const r = await fetch(cfg.supabaseUrl + '/rest/v1/rpc/ver_link_cliente', { method: 'POST',
    headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_id: id }) });
  return await r.json();
}, url.split('#')[1].split('.')[0]);
conferir('6. no servidor fica só texto cifrado', /^link1:/.test(doServidor.dados) && !/Exemplo|Vitor|1500|2026/.test(doServidor.dados), String(doServidor.dados).slice(0, 40));

// ligando mais uma coisa, o link se atualiza sozinho
await page.click('#folha .linha-chave:has-text("O que foi contratado")'); await page.waitForTimeout(3500);
await cliente.reload({ waitUntil:'networkidle' }); await cliente.waitForTimeout(1500);
vê = limpo(await cliente.textContent('#pagina'));
conferir('7. ligando "O que foi contratado", o cliente passa a ver o registro', /O que foi contratado\s*Reforma da cozinha\s*01\/11\/2026\s*R\$\s*3\.000,00/.test(vê), vê.slice(-260));

// desligando o link, ele para de abrir
await page.click('#folha button:has-text("Desligar o link")'); await page.waitForTimeout(600);
await page.click('#dialogoAcoes button:has-text("Desligar")'); await page.waitForTimeout(2500);
await cliente.reload({ waitUntil:'networkidle' }); await cliente.waitForTimeout(1500);
vê = limpo(await cliente.textContent('#pagina'));
conferir('8. desligado, o link não abre mais', /Este link foi desligado/.test(vê), vê.slice(0, 120));
conferir('9. e a folha volta a oferecer "Criar o link"', await page.locator('#folha button:has-text("Criar o link")').count() === 1);

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
