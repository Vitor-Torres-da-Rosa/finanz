// Simulação do chat (pedido de 28/12/2026): "todas as simulações possíveis
// e variações da mesma pergunta… e o app conseguir responder e agir de
// acordo". Roda o corpus inteiro (testes/chat-corpus.mjs, centenas de
// jeitos de perguntar sobre cada assunto do app) e confere que o chat age:
// lança, transfere, desfaz, dá baixa em parcela, responde pelo WhatsApp e
// mostra a resposta na tela. Dados fictícios.
import { chromium, dir } from '../comum.mjs';
import { abrirComDados, rodar } from '../chat-simulacao.mjs';
import { grupos, totalDeFrases } from '../chat-corpus.mjs';
const browser = await chromium.launch();
const { page, erros } = await abrirComDados(browser, 't244', 2);
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => String(t || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

// 1. O corpus inteiro, grupo por grupo.
const res = await rodar(page, grupos);
let ok = 0;
for (const r of res) {
  ok += r.ok;
  conferir('1. ' + r.grupo + ' (' + r.ok + '/' + r.total + ')', r.ok === r.total, r.falhas.slice(0, 3).map(f => '"' + f.frase + '" → ' + f.final.slice(0, 120)).join(' | ') || undefined);
}
conferir('1b. ' + ok + ' de ' + totalDeFrases + ' frases certas', ok === totalDeFrases && totalDeFrases >= 500);

// 2. Agir de acordo: uma conversa de verdade, sem zerar entre as frases.
const falar = async (f) => limpo((await page.evaluate((x) => window.finanzResponderApp(x), f)).texto);
await page.evaluate(() => window.finanzZerarConversa());
let r = await falar('gastei 50 de gasolina no nubank');
conferir('2. gasto completo: conta e categoria saem da frase', /^Lançar assim\? Despesa de R\$ 50,00/.test(r) && /Combustível/.test(r) && /Nubank/.test(r), r);
r = await falar('sim');
conferir('3. com o "sim" lança e mostra o saldo novo', /Saldo de Nubank: R\$ 6\.070,00/.test(r), r);
r = await falar('saldo do nubank');
conferir('4. o saldo perguntado já vem com o gasto', /^Saldo de Nubank hoje: R\$ 6\.070,00/.test(r), r);
r = await falar('desfazer');
conferir('5. "desfazer" tira o gasto', /^Desfeito: despesa de R\$ 50,00/.test(r), r);
r = await falar('saldo do nubank');
conferir('6. e o saldo volta', /R\$ 6\.120,00/.test(r), r);

r = await falar('transferi 100 do nubank pra carteira');
conferir('7. transferência: mostra de onde sai e para onde vai', /^Transferir assim\? R\$ 100,00 de Nubank para Carteira/.test(r), r);
r = await falar('sim');
conferir('8. transfere com o "sim" e mostra os dois saldos', /^Transferido ✅ R\$ 100,00 de Nubank para Carteira/.test(r) && /Saldo de Nubank: R\$ 6\.020,00/.test(r) && /Saldo de Carteira: R\$ 235,00/.test(r), r);
r = await falar('saldo');
conferir('9. o total não muda com a transferência', /Total: R\$ 6\.755,00/.test(r), r);
r = await falar('quanto gastei esse mês');
conferir('10. transferência não vira gasto', /saíram R\$ 695,00/.test(r), r);
r = await falar('desfaz');
conferir('11. "desfaz" tira a transferência', /^Desfeito: transferência de R\$ 100,00/.test(r), r);
r = await falar('saldo da carteira');
conferir('12. carteira volta ao que era', /R\$ 135,00/.test(r), r);

r = await falar('saquei 50');
conferir('13. saque pergunta só de onde saiu', /^De qual conta saiu\?/.test(r), r);
r = await falar('inter');
conferir('14. responde pelo nome da conta', /^Transferir assim\? R\$ 50,00 de Inter para Carteira/.test(r), r);
r = await falar('não');
conferir('15. "não" cancela sem transferir', /não transferi nada/.test(r), r);
r = await falar('saldo do inter');
conferir('16. nada mudou', /R\$ 500,00/.test(r), r);

r = await falar('a maria me pagou 300');
conferir('17. pagamento de cliente pela frase', /Maria Exemplo/.test(r) && /R\$ 300,00/.test(r), r);
r = await falar('sim');
r = await falar('quanto a maria me deve');
conferir('18. depois da baixa a dívida diminui', /^Maria Exemplo te deve R\$ 300,00 no total \(1 parcela\)/.test(r), r);
r = await falar('quem me pagou esse mês');
conferir('19. e aparece em "quem me pagou"', /^Pagamentos de clientes em dezembro: R\$ 300,00/.test(r) && /Maria Exemplo/.test(r), r);
r = await falar('quanto tenho a receber');
conferir('20. a receber já sem a parcela paga', /^Você tem R\$ 2\.300,00 a receber/.test(r), r);

r = await falar('como lanço um gasto?');
conferir('21. pergunta de "como" não começa lançamento', /Despesa/.test(r) && !/^Lançar|^Qual foi o valor/.test(r), r);
r = await falar('sim');
// Depois do caminho vem o botão "Abrir agora" (28/12/2026): o "sim" abre o
// lançamento, sem lançar nada nem ir aprender.
conferir('22. e o "sim" depois dela não lança nada nem vai aprender', /^Não tenho nada esperando resposta|^Abrindo: Lançar despesa/.test(r) && !/Lançado|Ainda não sei/.test(r), r);

// 3. Pelo WhatsApp: mesma cabeça; pergunta sobre o app vira "No app do Finanz".
await page.evaluate(() => window.finanzZerarConversa());
const zap = async (f) => limpo(await page.evaluate((x) => window.finanzResponderWhatsapp(x), f));
r = await zap('como cadastro um cartão');
conferir('23. WhatsApp: caminho com "No app do Finanz"', /^No app do Finanz: Em Início › Visão geral › Cartões/.test(r), r);
r = await zap('quanto gastei ontem');
conferir('24. WhatsApp: número na hora', /^Gastos de ontem: R\$ 25,00/.test(r), r);
r = await zap('transferi 20 do inter pro nubank');
conferir('25. WhatsApp: transferência com opções numeradas', /^Transferir assim\?/.test(r) && /1\) Sim/.test(r), r);
r = await zap('2');
conferir('26. WhatsApp: "2" (Não) cancela', /não transferi nada/.test(r), r);

// 4. Na tela do chat.
await page.evaluate(() => window.finanzZerarConversa());
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(900);
// O chat mostra o anel por meio segundo antes de cada resposta.
const semAnel = () => page.waitForFunction(() => !document.querySelector('#folha .cv-pensando'), null, { timeout: 4000 }).catch(() => {});
const dizer = async (t) => { await page.fill('#folha .conversa-campo', t); await page.click('#folha .conversa-enviar'); await semAnel(); await page.waitForTimeout(600); };
const ultima = async () => limpo(await page.locator('#folha .conversa-finanz:not(.conversa-aprendendo)').last().textContent());
await dizer('quanto tenho a receber?');
r = await ultima();
conferir('27. na tela: a resposta com o número', /R\$ 2\.300,00 a receber/.test(r), r);
await dizer('qual foi meu maior gasto');
r = await ultima();
conferir('28. na tela: maior gasto', /^Seu maior gasto em dezembro: R\$ 300,00/.test(r), r);
await dizer('como faço backup?');
r = await ultima();
conferir('29. na tela: caminho só porque perguntou "como"', /Mais › Proteja seus dados/.test(r), r);
await page.screenshot({ path: dir + '/t244-chat.png' });

conferir('30. sem erro na página', !erros.length, erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
