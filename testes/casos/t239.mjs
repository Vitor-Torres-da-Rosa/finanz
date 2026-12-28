// Conversar com o Finanz (pedido de 27/12/2026): o "cérebro" de regras que
// depois vai atender o WhatsApp. Entende frases curtas, pergunta o que falta
// com opções, confirma antes de lançar, desfaz, responde saldo, fatura,
// devedores e gastos do mês, e guarda o que não entende sem nomes nem
// números. Quando não sabe, espera a Claude ensinar a regra e responde.
// Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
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
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t239-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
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

await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
conferir('1. o Mais tem o cartão "Automações" com "Conversar com o Finanz"', await page.locator('#telaMais .cartao-automacoes .botao-conversa').count() === 1);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(700);
conferir('2. abre a conversa com a saudação e o "i" (na ⚙)', /Olá, Fulana!/.test(limpo(await page.textContent('#folha .conversa-lista'))) &&
  await page.locator('#folha .dica-i-botao[data-dica="automacoes.conversa.v11"]').count() === 1 && await page.locator('#folha .cv-atalho').count() === 4);

const ultima = async () => limpo(await page.locator('#folha .conversa-finanz:not(.conversa-aprendendo)').last().textContent());
const opcoes = async () => (await page.$$eval('#folha .conversa-opcao', ns => ns.map(n => n.textContent.trim())));
const diz = async (t) => { await page.fill('#folha .conversa-campo', t); await page.click('#folha .conversa-enviar'); await semAnel(); await page.waitForTimeout(250); return ultima(); };

// Gasto completo numa frase: valor, descrição, data, conta e categoria.
let r = await diz('gastei 50 de gasolina ontem no nubank');
conferir('3. "gastei 50 de gasolina ontem no nubank" vira a confirmação certinha', /Lançar assim\?/.test(r) && /Despesa de R\$ 50,00/.test(r) && /Gasolina/.test(r) &&
  /Transporte › Combustível/.test(r) && /Nubank Exemplo/.test(r) && /26\/12\/2026/.test(r), r);
conferir('4. com as opções Sim, Não, Mudar a conta, Mudar a categoria', JSON.stringify(await opcoes()).includes('Sim') && (await opcoes()).length === 4, (await opcoes()).join(' | '));
r = await diz('sim');
conferir('5. "sim" lança e diz o saldo novo da conta', /Lançado ✓/.test(r) && /Saldo de Nubank Exemplo: R\$ 650,00/.test(r), r);
await page.screenshot({ path: dir + '/z239-conversa-gasto.png' });

// Falta a conta: pergunta com as contas numeradas.
r = await diz('paguei 80 de luz');
conferir('6. sem conta, pergunta de qual conta saiu, com opções', /Saiu de qual conta\?/.test(r) && (await opcoes()).join('|').includes('Carteira'), r + ' · ' + (await opcoes()).join(' | '));
const iCarteira = (await opcoes()).findIndex(o => /Carteira/.test(o)) + 1;
r = await diz(String(iCarteira));
conferir('7. respondendo o número, vai para a confirmação com Moradia › Luz', /Moradia › Luz/.test(r) && /Carteira/.test(r) && /hoje/.test(r), r);
r = await diz('ok');
conferir('8. "ok" lança na carteira', /Lançado ✓/.test(r) && /Saldo de Carteira: R\$ 120,00/.test(r), r);

// Desfazer o último.
r = await diz('desfazer');
conferir('9. "desfazer" tira o último lançamento feito aqui', /Desfeito: despesa de R\$ 80,00/.test(r), r);
r = await diz('saldo da carteira');
conferir('10. e o saldo da carteira volta a R$ 200,00', /Saldo de Carteira hoje: R\$ 200,00/.test(r), r);

// Cartão: entra na fatura certa.
r = await diz('comprei um tênis de 250,90 no cartão');
conferir('11. "no cartão" com um cartão só usa o Cartão C6, e tênis é Pessoal › Calçados', /Despesa de R\$ 250,90/.test(r) && /Cartão C6/.test(r) && /Pessoal › Calçados/.test(r), r);
r = await diz('1');
conferir('12. lançado no cartão, diz a fatura em que entra', /Lançado ✓/.test(r) && /Entra na fatura de/.test(r), r);

// Recebimento por extenso, sem conta, recusa cartão como opção.
r = await diz('recebi duzentos reais do cliente');
const ops = await opcoes();
conferir('13. "duzentos reais" é R$ 200,00 e a pergunta da conta não oferece o cartão', /Entrou em qual conta\?/.test(r) && !ops.join('|').includes('Cartão C6'), r + ' · ' + ops.join(' | '));
r = await diz('nubank');
conferir('14. respondendo pelo nome, segue para a categoria ou a confirmação', /Em qual categoria\?|Lançar assim\?/.test(r), r);
if (/Em qual categoria\?/.test(r)) { r = await diz('serviços'); }
conferir('15. a confirmação mostra a receita de R$ 200,00', /Receita de R\$ 200,00/.test(r), r);
r = await diz('não');
conferir('16. "não" cancela sem lançar', /não lancei nada/.test(r), r);

// Mudar a categoria na confirmação.
r = await diz('gastei 35 no açougue com dinheiro');
conferir('17. "com dinheiro" é a carteira, e açougue é Alimentação', /Carteira/.test(r) && /Alimentação › Açougue/.test(r), r);
r = await diz('mudar a categoria');
conferir('18. "mudar a categoria" lista as categorias', /Qual categoria\?/.test(r) && (await opcoes()).join('|').includes('Lazer'), r);
const iLazer = (await opcoes()).findIndex(o => /Lazer/.test(o)) + 1;
r = await diz(String(iLazer));
conferir('19. escolhida, volta à confirmação com a nova categoria', /Lançar assim\?/.test(r) && /\nLazer|Lazer ·/.test(r.replace(/ · /g, '\n')) || /Lazer/.test(r), r);
r = await diz('cancela');
conferir('20. "cancela" na confirmação desiste', /não lancei nada/.test(r), r);

// Consultas.
r = await diz('saldo');
conferir('21. "saldo" lista as contas e o total, sem o cartão', /Nubank Exemplo: R\$ 650,00/.test(r) && /Carteira: R\$ 200,00/.test(r) && /Total: R\$ 850,00/.test(r) && !/Cartão C6:/.test(r), r);
r = await diz('quanto devo no cartão?');
conferir('22. "quanto devo no cartão?" responde a fatura', /Fatura:/.test(r) && /Cartão C6: R\$ 250,90/.test(r), r);
r = await diz('quem me deve');
conferir('23. "quem me deve" lista o cliente em atraso', /1 cliente em atraso/.test(r) && /Cliente Exemplo: R\$ 1\.500,00 \(desde 10\/10\/2026\)/.test(r), r);
r = await diz('quanto gastei com mercado esse mês?');
conferir('24. "quanto gastei com mercado" soma a subcategoria', /com Mercado: R\$ 300,00 em 1 lançamento/.test(r), r);
r = await diz('gastos do mês');
conferir('25. "gastos do mês" dá entradas, saídas e onde mais gastou', /Em dezembro: entraram/.test(r) && /Onde mais gastou/.test(r), r);
await page.screenshot({ path: dir + '/z239-conversa-consultas.png' });

// Valor sem verbo: pergunta se foi gasto ou recebimento.
r = await diz('120 pizza');
conferir('26. valor sem verbo pergunta se foi gasto ou recebimento', /Foi um gasto ou um recebimento\?/.test(r), r);
r = await diz('gasto');
conferir('27. "gasto" segue a conversa', /Saiu de qual conta\?|Lançar assim\?|Em qual categoria\?/.test(r), r);
r = await diz('cancelar');

// Não entendida: guarda sem nome nem número.
const enviados = [];
const regras = [];
await page.route('**/rest/v1/conversa_regras*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(regras) }));
page.on('request', rq => { if (rq.method() === 'POST' && /\/rest\/v1\/conversa_nao_entendidas/.test(rq.url())) enviados.push(rq.postData() || ''); });
r = await diz('aquela parada do Cliente Exemplo de 345 que te falei');
conferir('28. frase solta: avisa que ainda não sabe e que está aprendendo', /Ainda não sei essa/.test(r) && /aprendendo/.test(r), r);
const ne = await page.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf('finanz.conversa.naoEntendidas') === 0).map(k => localStorage.getItem(k)).join(''));
await page.waitForTimeout(600);
conferir('29b. e manda para o servidor só a frase anonimizada', enviados.length === 1 && /\[cliente\]/.test(enviados[0]) && !/Exemplo|345/.test(enviados[0]), enviados.join(' | '));
conferir('29. e guarda a frase sem o nome do cliente nem o número', /\[cliente\]/.test(ne) && /000/.test(ne) && !/Exemplo|345/.test(ne), ne);

// Aprender na hora: a frase vai para o servidor, a Claude ensina a regra em
// conversa_regras e o Finanz, que estava esperando, responde sozinho.
conferir('33. não pergunta nada à pessoa: só espera aprender', !/Me ensina/.test(r) && (await page.locator('#folha .conversa-opcao:has-text("Foi um gasto")').count()) === 0, r);
r = await diz('rachei com a galera a conta do bar 80');
conferir('34. frase nova também fica esperando', /Ainda não sei essa/.test(r), r);
const carregando = limpo(await page.locator('#folha .conversa-aprendendo').textContent().catch(() => ''));
conferir('34b. mostra o carregando com a estimativa de tempo', /Aprendendo…/.test(carregando) && /cerca de 2 min · 0:0\d/.test(carregando), carregando);
// Minimiza e vai para outra tela: quando a resposta chega, o ícone avisa no canto.
await page.click('#folha .cv-config'); await page.waitForTimeout(200); await page.click('#folha .conversa-minimizar'); await page.waitForTimeout(700);
conferir('34c. minimizar fecha o chat e deixa o ícone no canto', !(await page.locator('#folha.aberta').count()) && await page.locator('#bolhaConversa').isVisible());
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(500);
await page.evaluate(() => { localStorage.removeItem('finanz.conversa.regras'); });
regras.push({ palavras: 'rachei galera conta bar', intencao: 'gasto', resposta: '', categoria: 'Lazer', subcategoria: '' });
await page.waitForSelector('#bolhaConversa .bolha-conversa-nova', { timeout: 25000 }).catch(() => {});
conferir('34d. a resposta chegou com o chat fechado: o ícone mostra que tem novidade, em outra tela', await page.locator('#bolhaConversa .bolha-conversa-nova').count() === 1);
await page.screenshot({ path: dir + '/z239-icone-resposta.png' });
await page.click('#bolhaConversa'); await page.waitForTimeout(900);
conferir('34e. tocar no ícone abre o chat e o ícone some', await page.locator('#folha.aberta .conversa-lista').count() === 1 && await page.locator('#bolhaConversa').count() === 0);
r = limpo(await page.locator('#folha .conversa-finanz').filter({ hasText: 'Aprendi!' }).last().textContent().catch(() => ''));
conferir('35. a Claude ensinou: o Finanz responde sozinho, já montando o gasto com o valor da frase', /Aprendi!/.test(r) && /rachei com a galera/.test(r) && /Saiu de qual conta\?|Lançar assim\?|Em qual categoria\?/.test(r), r);
r = await diz('cancelar');
r = await diz('rachei a conta do bar 45 ontem');
conferir('36. frase parecida depois: responde direto, sem esperar', !/Ainda não sei|gasto ou um recebimento/.test(r) && /Saiu de qual conta\?|Lançar assim\?/.test(r), r);
r = await diz('cancelar');
regras.push({ palavras: 'onde mudo senha', intencao: 'texto', resposta: 'Em Mais › Minha conta › Trocar a senha.', categoria: '', subcategoria: '' });
await page.goBack(); await page.waitForTimeout(400);
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(500);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(1200);
r = await diz('onde que eu mudo a minha senha');
conferir('37. regra de explicação: responde o texto que a Claude ensinou', /Trocar a senha/.test(r), r);
await page.screenshot({ path: dir + '/z239-conversa-aprendeu.png' });
r = await diz('aquela outra coisa la do negocio que eu nao lembro');
conferir('38. sem a regra, continua esperando sem travar', /Ainda não sei essa/.test(r), r);
r = await diz('80 pizza');
conferir('40. "120 pizza" explicado como gasto antes: "80 pizza" já vai como gasto', !/gasto ou um recebimento|Me ensina/.test(r) && /Saiu de qual conta\?|Lançar assim\?|Em qual categoria\?/.test(r), r);
r = await diz('cancelar');
const ens = await page.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf('finanz.conversa.aprendidas') === 0).map(k => localStorage.getItem(k)).join(''));
conferir('39. o que aprendeu fica guardado sem números', /pizza/.test(ens) && !/\d{2}/.test(ens.replace(/"em":"[^"]*"/g, '')), ens);

// Sair: fecha o chat e o ícone não fica.
await page.click('#folha .cv-config'); await page.waitForTimeout(200); await page.click('#folha .conversa-sair'); await page.waitForTimeout(700);
conferir('30b. "Sair" fecha o chat e tira o ícone', !(await page.locator('#folha.aberta').count()) && await page.locator('#bolhaConversa').count() === 0);
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(600);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(600);
// A conversa fica guardada: reabrindo, as mensagens continuam.
await page.goBack(); await page.waitForTimeout(500);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(600);
conferir('30. reabrindo, a conversa continua lá, com a lista do que não entendeu', (await page.locator('#folha .conversa-msg').count()) > 20 && await page.locator('#folha .conversa-nao-entendidas').count() === 1);
const caixa = await page.evaluate(() => { const b = document.querySelector('#folha .conversa-envio').getBoundingClientRect(); return b.right <= innerWidth + 1 && b.left >= -1; });
conferir('31. a linha de escrever cabe na tela', caixa);
conferir('32. sem erros na página', erros.length === 0, erros.join(' | '));

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
