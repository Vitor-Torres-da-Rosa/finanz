// Revisão geral de 22/12/2026, segunda leva:
//  - o "Saldo atual" da conta é o de hoje: lançamento agendado para depois
//    de hoje (parcela, conta "Fixa mensal") só entra no dia dele, e uma nota
//    diz como a conta fica depois; corrigir o saldo pelo do banco não cria
//    ajuste falso e volta para a conta;
//  - o ativo ganha "+ Aporte" e "Resgate", com a conta opcional;
//  - os "i" que a varredura funda achou faltando.
// Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch: true })).newPage();
const erros = [];
page.on('pageerror', e => { erros.push(e.message); console.log('PAGEERROR:', e.message); });
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const valor = async (v) => { await page.locator('#folha .valor-grande').first().evaluate((n, v) => { n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); }, v); await page.waitForTimeout(200); };
const fecharTudo = async () => { for (let i = 0; i < 5 && (await page.locator('#cortina.aberta').count()); i++) { await page.goBack().catch(() => {}); await page.waitForTimeout(600); } };

await page.clock.setFixedTime(new Date(2026, 11, 22, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t238-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const banco = m + 'bc', cart = m + 'ct';
  const L = (id, tipo, valor, descricao, data, cat) => ({ id: m + id, tipo, valor, descricao, categoria: cat || 'Outros', data, contaId: banco });
  const dados = {
    contas: [{ id: banco, nome: 'Banco Exemplo', tipo: 'Conta corrente', saldoInicial: 100000 },
             { id: cart, nome: 'Cartão Exemplo', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 5, vencimento: 12, limite: 500000 }],
    // O salário já entrou; o aluguel de janeiro e o de fevereiro estão
    // agendados.
    lancamentos: [L('a', 'entrada', 300000, 'SALARIO EXEMPLO', '2026-12-05', 'Trabalho'),
                  L('b', 'saida', 120000, 'ALUGUEL EXEMPLO', '2027-01-10', 'Moradia'),
                  L('c', 'saida', 120000, 'ALUGUEL EXEMPLO', '2027-02-10', 'Moradia')],
    ativos: [{ id: m + 'at', nome: 'Tesouro Selic Exemplo', classe: 'Renda Fixa', aplicado: 500000, historico: [{ data: '2026-09-01', valor: 500000 }, { data: '2026-12-01', valor: 520000 }] }] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(1000);

// ================= saldo de hoje =================
const linhaConta = limpo(await page.textContent('#telaInicio .linha-alvo:has-text("Banco Exemplo")'));
conferir('1. no Início, a conta mostra o saldo de hoje (R$ 4.000,00), sem os aluguéis agendados', /R\$ 4\.000,00/.test(linhaConta), linhaConta);
await page.click('#telaInicio .linha-alvo:has-text("Banco Exemplo")'); await page.waitForTimeout(1400);
const saldo = async () => limpo(await page.textContent('#folha .saldo-editavel').catch(() => ''));
const topo = limpo(await page.textContent('#folha .cartao >> nth=0'));
conferir('2. no extrato, "Saldo atual" é R$ 4.000,00', /R\$ 4\.000,00/.test(await saldo()), await saldo());
conferir('3. e a nota diz que, com os 2 agendados, fica R$ 1.600,00 em 10/02/2027', /2 lançamentos agendados para depois de hoje\. Com eles, fica R\$ 1\.600,00 em 10\/02\/2027\./.test(topo), topo.slice(0, 220));
conferir('4. os agendados continuam na lista', (await page.locator('#folha .linha:has-text("ALUGUEL EXEMPLO")').count()) === 2);
conferir('5. o saldo tem o seu "i"', (await page.locator('#folha [data-dica="conta.saldo"]').count()) === 1);
await page.locator('#folha .cartao').first().screenshot({ path: dir + '/z238-saldo-agendado.png' });

// Corrigir pelo saldo do banco (o mesmo de hoje): nada a ajustar.
await page.click('#folha .saldo-editavel'); await page.waitForTimeout(500);
await page.locator('#folha .campo-saldo-certo').evaluate((n) => { n.value = 'R$ 4.000,00'; n.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(300);
const dif = limpo(await page.textContent('#folha .diferenca-ajuste'));
conferir('6. o saldo do banco igual ao de hoje não pede ajuste', /^Igual ao do app/.test(dif), dif);
// Agora o banco diz R$ 4.100,00: sobra R$ 100,00, vira uma receita, e
// salvando volta para a conta.
await page.locator('#folha .campo-saldo-certo').evaluate((n) => { n.value = 'R$ 4.100,00'; n.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(300);
await page.click('#folha .botao-saldo-continuar'); await page.waitForTimeout(1100);
let titulo = limpo(await page.textContent('#folhaTitulo'));
conferir('7. "Continuar" abre a receita de R$ 100,00 nesta conta', titulo === 'Nova receita' && /R\$\s*100,00/.test(await page.locator('#folha .valor-grande').first().inputValue()), titulo);
await page.click('#folha .acoes .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1600);
titulo = limpo(await page.textContent('#folhaTitulo').catch(() => ''));
conferir('8. salvando, volta para a conta com R$ 4.100,00', titulo === 'Banco Exemplo' && /R\$ 4\.100,00/.test(await saldo()), titulo + ' · ' + (await saldo()));
await fecharTudo();

// ================= aporte e resgate =================
await page.click('#navegacao button:has-text("Investir")'); await page.waitForTimeout(1000);
await page.click('#telaInvestimentos button:has-text("Ativos")'); await page.waitForTimeout(700);
await page.click('#telaInvestimentos .linha:has-text("Tesouro Selic Exemplo")'); await page.waitForTimeout(900);
const botoesAtivo = await page.$$eval('#folha .acoes-ativo .btn', ns => ns.map(n => n.textContent.trim()));
conferir('9. o ativo tem "+ Aporte" e "Resgate"', botoesAtivo.join('|') === '+ Aporte|Resgate', botoesAtivo.join(' | '));
await page.click('#folha .btn-aporte'); await page.waitForTimeout(900);
conferir('10. o aporte abre com o "i" e diz quanto o ativo vale', limpo(await page.textContent('#folhaTitulo')) === 'Aporte' &&
  (await page.locator('#folha [data-dica="investir.movimento"]').count()) === 1 && /Hoje ele vale R\$ 5\.200,00, com R\$ 5\.000,00 aplicados\./.test(limpo(await page.textContent('#folha'))));
await valor('1.000,00');
await page.click('#folha .conta-movimento'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("Banco Exemplo")'); await page.waitForTimeout(500);
const notaA = limpo(await page.textContent('#folha .nota-movimento'));
conferir('11. a nota mostra como fica e onde lança', /Fica valendo R\$ 6\.200,00, com R\$ 6\.000,00 aplicados\. A saída entra no extrato de Banco Exemplo, em Financeiro · Investimento\./.test(notaA), notaA);
await page.screenshot({ path: dir + '/z238-aporte.png' });
await page.click('#folha .btn-salvar-movimento'); await page.waitForTimeout(1400);
titulo = limpo(await page.textContent('#folhaTitulo').catch(() => ''));
const campos = await page.$$eval('#folha .forma input, #folha input', ns => ns.map(n => n.value));
conferir('12. salvando, volta para o ativo com R$ 6.000,00 aplicados e R$ 6.200,00 hoje', titulo === 'Editar ativo' && campos.some(v => /6\.000,00/.test(v)) && campos.some(v => /6\.200,00/.test(v)), titulo + ' · ' + campos.join(' | '));

// Resgate de R$ 3.100,00 (metade): o aplicado cai pela metade, sem conta.
await page.click('#folha .btn-resgate'); await page.waitForTimeout(900);
await valor('7.000,00');
const notaMais = limpo(await page.textContent('#folha .nota-movimento'));
conferir('13. resgate maior que o ativo avisa', /O resgate passa do que o ativo vale hoje \(R\$ 6\.200,00\)/.test(notaMais), notaMais);
await page.click('#folha .btn-salvar-movimento'); await page.waitForTimeout(600);
conferir('14. e não deixa salvar', limpo(await page.textContent('#folhaTitulo')) === 'Resgate');
await valor('3.100,00');
const notaR = limpo(await page.textContent('#folha .nota-movimento'));
conferir('15. metade do ativo: o aplicado cai pela metade, e nada vai para as contas', /Fica valendo R\$ 3\.100,00, com R\$ 3\.000,00 aplicados\. Nada é lançado nas contas\./.test(notaR), notaR);
await page.click('#folha .btn-salvar-movimento'); await page.waitForTimeout(1400);
await fecharTudo();
await page.click('#navegacao button:has-text("Investir")'); await page.waitForTimeout(900);
const totalInv = limpo(await page.textContent('#telaInvestimentos .cartao:has-text("Total investido") >> nth=0'));
conferir('16. o total investido fica em R$ 3.100,00, rendendo 3,33% sobre R$ 3.000,00', /R\$ 3\.100,00/.test(totalInv) && /3,33%/.test(totalInv) && /sobre R\$ 3\.000,00/.test(totalInv), totalInv.slice(0, 200));
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(900);
const linhaConta2 = limpo(await page.textContent('#telaInicio .linha-alvo:has-text("Banco Exemplo")'));
conferir('17. só o aporte saiu do Banco Exemplo (R$ 4.100,00 − R$ 1.000,00 = R$ 3.100,00)', /R\$ 3\.100,00/.test(linhaConta2), linhaConta2);
await page.click('#telaInicio .linha-alvo:has-text("Banco Exemplo")'); await page.waitForTimeout(1300);
conferir('18. e o aporte aparece no extrato', /Aporte em Tesouro Selic Exemplo/.test(limpo(await page.textContent('#folha'))));
await fecharTudo();

// ================= os "i" =================
let n = 18;
async function info(onde, chave, titulo) {
  n += 1;
  const b = page.locator('[data-dica="' + chave + '"]:visible').first();
  if (!(await page.locator('[data-dica="' + chave + '"]').count())) { conferir(n + '. ' + onde + ': tem o "i" ' + chave, false, 'não achou'); return; }
  await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(700);
  const pop = limpo(await page.textContent('.dica-pop').catch(() => ''));
  const caixa = await b.boundingBox();
  const cabe = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  conferir(n + '. ' + onde + ': o "i" abre "' + titulo + '" e cabe', pop.startsWith(titulo) && caixa && caixa.x + caixa.width <= 390 && cabe, pop.slice(0, 120));
  await page.screenshot({ path: dir + '/z238-' + chave.replace(/\./g, '-') + '.png' });
  await page.mouse.click(20, 830); await page.waitForTimeout(700);
}
await page.click('#navegacao button:has-text("Investir")'); await page.waitForTimeout(900);
await page.click('#telaInvestimentos button:has-text("Rentabilidade")'); await page.waitForTimeout(700);
await info('Investir · Rentabilidade', 'investir.rentabilidade', 'Rentabilidade da carteira');
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(900);
await page.click('#telaInicio .linha-alvo:has-text("Cartão Exemplo")'); await page.waitForTimeout(1300);
await info('Cartão', 'cartao.topo', 'O cartão');
await fecharTudo();
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(600);
await page.click('#telaInicio .segmentos button:has-text("Empreendedor")'); await page.waitForTimeout(900);
await page.click('#telaInicio [data-modulo="servicos"]'); await page.waitForTimeout(900);
await page.click('#telaInicio .abas-modulo button:has-text("Resumo")').catch(() => {}); await page.waitForTimeout(700);
await info('Serviços · Resumo', 'servicos.resumo', 'Serviços e Vendas');
await page.goBack(); await page.waitForTimeout(900);
await page.click('#telaInicio [data-modulo="doces"]'); await page.waitForTimeout(900);
await info('Doces · Membros', 'doces.membros', 'Membros da empresa');
await page.goBack(); await page.waitForTimeout(900);
await page.click('#telaInicio [data-modulo="estoque"]'); await page.waitForTimeout(900);
await info('Estoque · Obra de hoje', 'estoque.obraDeHoje', 'Obra de hoje');

conferir((++n) + '. nenhum erro na página', erros.length === 0, erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
