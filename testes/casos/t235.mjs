// Pedido do Vitor em 22/12/2026: "Cliente não pagou" ganha "Adiar a
// parcela". Ela fica como não paga no mês dela (a referência) e o que
// faltava nela vira uma parcela nova no fim do combinado: o prazo cresce e
// o total não muda. Sem atraso e sem juros nela. Dá para desfazer.
import { chromium, dir, ENDERECO, irParaClientes } from '../comum.mjs';
import { execSync } from 'node:child_process';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, acceptDownloads: true });
const page = await ctx.newPage();
const erros = [];
page.on('pageerror', e => { erros.push(e.message); console.log('PAGEERROR:', e.message); });
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const parcelas = () => page.$$eval('#folha .lista-parcelas .linha', ns => ns.map(n => n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim()));

await page.clock.setFixedTime(new Date(2026, 10, 23, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('finanz.cofre.auto', 'senha-do-cofre-123'); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t235-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

// Reforma Exemplo de R$ 6.000,00 em 6x de R$ 1.000,00, de agosto a janeiro,
// com 2% de juros ao mês. As duas primeiras pagas; a 4 com R$ 400,00 dentro.
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const cli = m + 'cli', sv = m + 'sv';
  const P = (n, venc) => ({ id: m + 'p' + n, clienteId: cli, servicoId: sv, numero: n, total: 6, valor: 100000, vencimento: venc, minimo: 0, jurosAtraso: 2, quitadaEm: n <= 2 ? venc : '', pagamentoId: '', criadoEm: n });
  const dados = {
    perfil: { nome: 'Fulana' },
    contas: [{ id: m + 'cc', nome: 'Banco Exemplo', tipo: 'Conta corrente', saldoInicial: 0 }],
    clientes: [{ id: cli, nome: 'Cliente Exemplo', telefones: [{ numero: '51999998888', whats: true }] }],
    servicos: [{ id: sv, clienteId: cli, nome: 'Reforma Exemplo', tipo: 'Serviço', valor: 600000, data: '2026-07-17', obs: '' }],
    parcelas: [P(1, '2026-08-10'), P(2, '2026-09-10'), P(3, '2026-10-10'), P(4, '2026-11-10'), P(5, '2026-12-10'), P(6, '2027-01-10')],
    pagamentos: [{ id: m + 'g1', clienteId: cli, servicoId: sv, valor: 100000, data: '2026-08-10', parcelaId: m + 'p1' },
                 { id: m + 'g2', clienteId: cli, servicoId: sv, valor: 100000, data: '2026-09-10', parcelaId: m + 'p2' },
                 { id: m + 'g3', clienteId: cli, servicoId: sv, valor: 40000, data: '2026-11-12', parcelaId: m + 'p4' }] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

const fecharTudo = async () => { for (let i = 0; i < 5 && (await page.locator('#cortina.aberta').count()); i++) { await page.goBack().catch(() => {}); await page.waitForTimeout(600); } };
const abrirFicha = async () => {
  await fecharTudo(); await irParaClientes(page);
  await page.click('#telaInicio .linha-alvo:has-text("Cliente Exemplo")'); await page.waitForTimeout(1000);
  if (await page.locator('#folha button:has-text("Abrir a ficha do cliente")').count()) { await page.click('#folha button:has-text("Abrir a ficha do cliente")'); await page.waitForTimeout(1000); }
  const aba = page.locator('#folha .aba-cliente button:has-text("Parcelas"), #folha button.aba-cliente:has-text("Parcelas")');
  if (await aba.count()) { await aba.first().click(); await page.waitForTimeout(800); }
};
const abrirParcela = async (n) => { await page.click('#folha .lista-parcelas .linha:has-text("Parcela ' + n + ' de ")'); await page.waitForTimeout(900); };

await abrirFicha();
let ls = await parcelas();
console.log('antes:', ls.join(' | '));
const atrasoAntes = limpo(await page.textContent('#folha .nota-atraso').catch(() => ''));
conferir('1. começa com 6 parcelas e duas em atraso', ls.length === 6 && /^2 parcelas em atraso/.test(atrasoAntes), atrasoAntes);

// ---- o "i" da parcela e a opção nova ----
await abrirParcela(3);
const temI = await page.locator('#folha [data-dica^="clientes.parcela"]').count();
conferir('2. a parcela em aberto tem o seu "i"', temI === 1, temI);
await page.click('#folha [data-dica^="clientes.parcela"]'); await page.waitForTimeout(500);
const dica = limpo(await page.textContent('.dica-pop').catch(() => ''));
conferir('3. o "i" explica o "Adiar a parcela"', /adiar a parcela \(ela fica como não paga no mês dela e o valor vai para uma parcela nova no fim do combinado/.test(dica), dica.slice(0, 160));
await page.mouse.click(8, 830); await page.waitForTimeout(400);
await page.click('#folha .botao-nao-pagou'); await page.waitForTimeout(700);
const ops = limpo(await page.textContent('#escolhaLista').catch(() => ''));
conferir('4. "Cliente não pagou" oferece "Adiar a parcela"', /Adiar a parcela\s*Fica como não paga neste mês e o valor vai para uma parcela nova no fim do combinado\./.test(ops) && /Cobrar juros ou multa/.test(ops) && /Não vai pagar/.test(ops), ops);
await page.screenshot({ path: dir + '/z235-opcoes.png' });
await page.click('#escolhaLista .escolha-item:has-text("Adiar a parcela")'); await page.waitForTimeout(1200);
const perg = limpo(await page.textContent('#dialogoFundo').catch(() => ''));
conferir('5. confirma dizendo o mês, o valor, o fim novo e o plano maior',
  /Adiar a parcela 3 de 6\?/.test(perg) && /fica como não paga em outubro de 2026, sem atraso e sem juros/.test(perg) &&
  /Os R\$ 1\.000,00 que faltavam nela vão para o fim do combinado, que passa a terminar em 10\/02\/2027/.test(perg) &&
  /O plano passa de 6 para 7 parcelas/.test(perg) && /de juros de atraso deixam de contar/.test(perg), perg.slice(0, 400));
await page.screenshot({ path: dir + '/z235-confirmar.png' });
await page.click('#dialogoAcoes button:has-text("Adiar")'); await page.waitForTimeout(1800);

await abrirFicha();
ls = await parcelas();
console.log('depois de adiar a 3:', ls.join(' | '));
const atrasoDepois = limpo(await page.textContent('#folha .nota-atraso').catch(() => ''));
conferir('6. a 3 fica como não paga em outubro, adiada, com o valor riscado',
  ls.some(l => /Parcela 3 de 7.*Vencimento 10\/10\/2026.*Não paga · adiada para o fim.*R\$ 1\.000,00/.test(l)), ls.join(' | '));
conferir('7. nasce a parcela 7, de R$ 1.000,00, em 10/02/2027', ls.length === 7 && ls.some(l => /Parcela 7 de 7.*Vence em 10\/02\/2027.*R\$ 1\.000,00/.test(l)), ls.join(' | '));
conferir('8. sai do atraso: só a parcela 4 continua atrasada', /^1 parcela em atraso/.test(atrasoDepois), atrasoDepois);
const riscado = await page.$eval('#folha .parcela-adiada .linha-valor', n => getComputedStyle(n).textDecorationLine).catch(() => '');
conferir('9. o valor da adiada aparece riscado', /line-through/.test(riscado), riscado);
await page.screenshot({ path: dir + '/z235-lista.png' });

// ---- continua adiada depois de recarregar (o campo é guardado) ----
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(2500);
await abrirFicha();
ls = await parcelas();
conferir('10. depois de recarregar, continua adiada e com 7 parcelas', ls.length === 7 && ls.some(l => /Parcela 3 de 7.*adiada/.test(l)), ls.join(' | '));

// ---- tocar na adiada: o que houve e o desfazer ----
await page.click('#folha .parcela-adiada'); await page.waitForTimeout(900);
const folhaAd = limpo(await page.textContent('#folha'));
conferir('11. a folha da adiada diz para onde foi o valor e tem "Desfazer o adiamento"',
  /Adiada/.test(folhaAd) && /Foi para o fim\s*R\$ 1\.000,00/.test(folhaAd) && /Adiada em\s*23\/11\/2026/.test(folhaAd) &&
  (await page.locator('#folha .btn-desfazer-adiamento').count()) === 1 && (await page.locator('#folha [data-dica^="clientes.parcelaAdiada"]').count()) === 1, folhaAd.slice(0, 260));
await page.screenshot({ path: dir + '/z235-adiada.png' });
await page.click('#folha .btn-desfazer-adiamento'); await page.waitForTimeout(800);
const pd = limpo(await page.textContent('#dialogoFundo').catch(() => ''));
conferir('12. desfazer avisa que volta vencida e que sai do fim', /volta a ficar em aberto, vencendo em 10\/10\/2026 \(já vencida/.test(pd) && /os R\$ 1\.000,00 saem do fim do combinado/.test(pd), pd.slice(0, 240));
await page.click('#dialogoAcoes button:has-text("Desfazer")'); await page.waitForTimeout(1500);
await abrirFicha();
ls = await parcelas();
console.log('depois de desfazer:', ls.join(' | '));
conferir('13. desfeito: volta a 6 parcelas, a 3 em aberto e vencida', ls.length === 6 && ls.some(l => /Parcela 3 de 6.*Venceu em 10\/10\/2026/.test(l)) && !ls.some(l => /adiada/.test(l)), ls.join(' | '));

// ---- adiar a 4, que já tem R$ 400,00 dentro: só os R$ 600,00 vão ----
await abrirParcela(4);
await page.click('#folha .botao-nao-pagou'); await page.waitForTimeout(700);
await page.click('#escolhaLista .escolha-item:has-text("Adiar a parcela")'); await page.waitForTimeout(1200);
const perg2 = limpo(await page.textContent('#dialogoFundo').catch(() => ''));
conferir('14. com parte paga, só o que faltava vai para o fim', /Os R\$ 600,00 que faltavam nela vão para o fim do combinado, que passa a terminar em 10\/02\/2027/.test(perg2), perg2.slice(0, 300));
await page.click('#dialogoAcoes button:has-text("Adiar")'); await page.waitForTimeout(1800);
await abrirFicha();
ls = await parcelas();
console.log('depois de adiar a 4:', ls.join(' | '));
conferir('15. a 4 mostra o que entrou nela, e a última nova é de R$ 600,00',
  ls.some(l => /Parcela 4 de 7.*adiada para o fim · R\$ 400,00 recebidos.*R\$ 600,00/.test(l)) && ls.some(l => /Parcela 7 de 7.*10\/02\/2027.*R\$ 600,00/.test(l)), ls.join(' | '));
const nota = limpo(await page.textContent('#folha .grupo-parcelas').catch(() => ''));
conferir('16. a nota do registro não conta a adiada como paga', /2 de 7 paga\(s\) · 1 adiada/.test(nota) || nota === '', nota);

// ---- link e PDF: a adiada aparece embaixo das próximas ----
await page.click('#folha .btn-para-cliente'); await page.waitForTimeout(900);
await page.click('#folha .linha-chave:has-text("Próximas parcelas")'); await page.waitForTimeout(300);
const [baixa] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#folha button:has-text("Gerar PDF")')]);
const caminho = dir + '/z235-pdf.pdf';
await baixa.saveAs(caminho);
const txt = limpo(execSync('pdftotext -layout ' + JSON.stringify(caminho) + ' -').toString());
conferir('17. o PDF lista a adiada com o mês dela', /10\/11\/2026 R\$ 600,00 Parcela 4 de 7 · adiada, o valor foi para o fim/.test(txt) && /10\/02\/2027 R\$ 600,00 Parcela 7 de 7/.test(txt), txt.slice(-300));
await page.click('#folha button:has-text("Criar o link")'); await page.waitForTimeout(2500);
const url = limpo(await page.textContent('#folha .link-cliente-endereco').catch(() => ''));
const cliente = await (await browser.newContext({ viewport:{width:390,height:844} })).newPage();
cliente.on('pageerror', e => { erros.push('cliente: ' + e.message); });
await cliente.goto(url, { waitUntil:'networkidle' }); await cliente.waitForTimeout(1500);
const vê = limpo(await cliente.textContent('#pagina').catch(() => ''));
conferir('18. o cliente vê a adiada embaixo das próximas', /Próximas parcelas.*10\/02\/2027\s*Parcela 7 de 7\s*R\$\s*600,00.*10\/11\/2026\s*Parcela 4 de 7 · adiada, o valor foi para o fim\s*R\$\s*600,00/.test(vê), vê.slice(0, 500));
await cliente.screenshot({ path: dir + '/z235-cliente.png', fullPage: true });

conferir('19. nenhum erro na página', erros.length === 0, erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
