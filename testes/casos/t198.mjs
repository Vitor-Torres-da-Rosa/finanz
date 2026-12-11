// Criptografia de ponta a ponta (pedido do Vitor em 25/11/2026): com a
// "senha dos dados", tudo vai para a nuvem cifrado; o que estava aberto é
// convertido e só então apagado; outro aparelho pede a senha uma vez; e
// "Esqueci a senha" apaga a nuvem para recomeçar.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
let falhas = 0;
const conferir = (rotulo, ok, achado) => {
  if (!ok) falhas++;
  console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado));
};
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const email = 't198-' + Date.now() + '-' + process.pid + '@exemplo.com';
const SENHA_DADOS = 'cofre-forte-123';

const novaPagina = async () => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto(ENDERECO, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('finanz.cofre.teste', '1'); sessionStorage.setItem('finanz.privado', '0'); });
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1600);
  return page;
};
const nuvem = (page, metodo, caminho, corpo) => page.evaluate(async ({ metodo, caminho, corpo }) => {
  const tok = JSON.parse(localStorage.getItem('caixa.nuvem.v4')).access_token;
  const cfg = window.FINANZ_CONFIG;
  const r = await fetch(cfg.supabaseUrl + caminho, { method: metodo, body: corpo ? JSON.stringify(corpo) : undefined,
    headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', Prefer: 'return=minimal' } });
  return r.status === 204 || r.status === 201 ? [] : r.json().catch(() => []);
}, { metodo, caminho, corpo });

// ---- aparelho 1: conta nova ----
const p1 = await novaPagina();
await p1.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await p1.click('.btn-dourado:has-text("Criar minha conta")'); await p1.waitForTimeout(500);
const c = p1.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill(email); await c.nth(3).fill('senha123');
await p1.click('.btn-dourado:has-text("Continuar")'); await p1.waitForTimeout(400);
await p1.click('.btn-dourado:has-text("Continuar")'); await p1.waitForTimeout(400);
await p1.click('.btn-dourado:has-text("Criar minha conta")');
await p1.waitForTimeout(6000);
// 25/11/2026: o app não pede a senha sozinho; quem quer, liga em Proteja seus dados.
conferir('1. conta sem cofre: o app NÃO pede sozinho para criar a senha', await p1.locator('#folha.aberta .botao-criar-cofre').count() === 0);

// dados abertos, do jeito antigo
await p1.evaluate(() => new Promise(res => {
  const m = 'x' + Math.random().toString(36).slice(2, 7);
  const L = (id, data, desc, v) => ({ id: m + id, tipo: 'saida', valor: v, descricao: desc, categoria: 'Alimentação', data, contaId: m + 'in' });
  const dados = { contas: [{ id: m + 'in', nome: 'Banco Inter', tipo: 'Conta corrente', saldoInicial: 500000 }],
    lancamentos: (() => { const h = new Date(); const d = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-01';
      return [L('a', d, 'Mercado Segredo', 12345), L('b', d, 'Padaria Secreta', 2300), L('c', d, 'Farmácia Oculta', 4500)]; })(),
    metas: [{ id: m + 'mt', nome: 'Viagem Confidencial', alvo: 900000, guardado: 100000, prazo: '2027-06-01' }],
    orcamentos: { geral: 300000, categorias: { 'Alimentação': 100000 } } };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await p1.click('#dialogoAcoes button:has-text("Restaurar")'); await p1.waitForTimeout(6000);
// Desde a 5.111.0: sem a senha dos dados, nada vai para o servidor, e a
// tabela antiga fica fechada (o servidor recusa, não devolve vazio).
let abertos = await nuvem(p1, 'GET', '/rest/v1/lancamentos?select=id,descricao&excluido_em=is.null');
const antesNoCofre = await nuvem(p1, 'GET', '/rest/v1/cofre?select=id');
conferir('2. antes do cofre, nada vai para o servidor: a tabela antiga recusa e o cofre está vazio',
  !Array.isArray(abertos) && Array.isArray(antesNoCofre) && antesNoCofre.length === 0, JSON.stringify(abertos).slice(0, 80));

// ---- cria a senha dos dados em Mais ----
await p1.click('#navegacao button:has-text("Mais")'); await p1.waitForTimeout(900);
const linhaMais = limpo(await p1.textContent('#telaMais .botao-proteja'));
conferir('3. em Mais, a linha "Proteja seus dados" diz que a senha ainda não foi criada', /Proteja seus dados/.test(linhaMais) && /senha ainda não criada/.test(linhaMais), linhaMais);
await p1.click('#telaMais .botao-proteja'); await p1.waitForTimeout(800);
const hub = limpo(await p1.textContent('#folha .botao-senha-dados'));
conferir('3b. dentro, a senha dos dados diz que ainda não foi criada', /Ainda não criada/.test(hub), hub);
await p1.screenshot({ path: dir + '/z198-proteja.png' });
await p1.click('#folha .botao-senha-dados'); await p1.waitForTimeout(700);
await p1.fill('#folha .campo-senha-dados', SENHA_DADOS);
await p1.fill('#folha .campo-senha-dados2', 'outra-coisa-99');
// O olho mostra o que foi digitado (pedido de 25/11/2026).
await p1.click('#folha .senha-com-olho:has(.campo-senha-dados) .olho-senha'); await p1.waitForTimeout(200);
const tipoVisto = await p1.getAttribute('#folha .campo-senha-dados', 'type');
await p1.screenshot({ path: dir + '/z198-olho.png' });
await p1.click('#folha .senha-com-olho:has(.campo-senha-dados) .olho-senha'); await p1.waitForTimeout(200);
const tipoDeNovo = await p1.getAttribute('#folha .campo-senha-dados', 'type');
conferir('3c. o olho mostra a senha e esconde de novo; os dois campos têm olho', tipoVisto === 'text' && tipoDeNovo === 'password' &&
  await p1.locator('#folha .olho-senha').count() === 2, tipoVisto + '/' + tipoDeNovo);
await p1.click('#folha .botao-criar-cofre'); await p1.waitForTimeout(300);
conferir('4. as duas senhas precisam ser iguais', /não são iguais/.test(limpo(await p1.textContent('#folha'))));
await p1.fill('#folha .campo-senha-dados2', SENHA_DADOS);
// Desde 11/12/2026: o aviso de não esquecer em destaque, e a caixinha
// "Anotei a senha" é obrigatória.
conferir('4b. o aviso de não esquecer a senha aparece em destaque', /Não esqueça esta senha/.test(limpo(await p1.textContent('#folha .aviso-senha-sem-volta').catch(() => ''))));
await p1.click('#folha .botao-criar-cofre'); await p1.waitForTimeout(300);
conferir('4c. sem marcar "Anotei a senha", não cria', /Marque que anotou a senha/.test(limpo(await p1.textContent('#folha'))));
await p1.check('#folha .confirmo-senha-anotada input');
await p1.click('#folha .botao-criar-cofre');
await p1.waitForFunction(() => /Seus dados estão cifrados/.test((document.querySelector('#dialogoFundo.aberta') || {}).textContent || ''), null, { timeout: 60000 }).catch(() => {});
conferir('5. criada: o app avisa que tudo está cifrado e lembra de anotar a senha', /Seus dados estão cifrados/.test(limpo(await p1.textContent('#dialogoFundo').catch(() => ''))) &&
  /anote agora num lugar seguro/.test(limpo(await p1.textContent('#dialogoFundo').catch(() => ''))));
await p1.screenshot({ path: dir + '/z198-cifrado.png' });
await p1.click('#dialogoAcoes button').catch(() => {}); await p1.waitForTimeout(500);

// a conversão roda depois da sincronia: espera as linhas abertas sumirem
for (let i = 0; i < 30; i++) {
  const n = await nuvem(p1, 'GET', '/rest/v1/cofre?select=id&tabela=eq.lancamentos');
  if (Array.isArray(n) && n.length >= 3) break;
  await p1.waitForTimeout(1000);
}
const cofreLinhas = await nuvem(p1, 'GET', '/rest/v1/cofre?select=id,tabela,dados,excluido_em');
// A conversão termina marcando o perfil: espera essa marca.
let perfil = {};
for (let i = 0; i < 20; i++) {
  perfil = (await nuvem(p1, 'GET', '/rest/v1/perfis?select=*'))[0] || {};
  if (perfil.cofre && perfil.cofre.convertido) break;
  await p1.waitForTimeout(1000);
}
const contasAbertas = await nuvem(p1, 'GET', '/rest/v1/contas?select=id');
const metasAbertas = await nuvem(p1, 'GET', '/rest/v1/metas?select=id');
const orcAbertos = await nuvem(p1, 'GET', '/rest/v1/orcamentos?select=categoria');
const tabelas = [...new Set(cofreLinhas.map(x => x.tabela))].sort().join(',');
const tudo = JSON.stringify(cofreLinhas);
console.log('no cofre:', cofreLinhas.length, 'linhas |', tabelas);
conferir('6. no servidor: nada aberto nas tabelas antigas', !abertos.length && !contasAbertas.length && !metasAbertas.length && !orcAbertos.length,
  [abertos.length, contasAbertas.length, metasAbertas.length, orcAbertos.length].join('/'));
conferir('7. no cofre: tudo, e ilegível (nem descrição, nem nome, nem valor)', cofreLinhas.filter(x => x.tabela === 'lancamentos' && !x.excluido_em).length === 3 &&
  /contas/.test(tabelas) && /metas/.test(tabelas) && /perfis/.test(tabelas) && /orcamentos/.test(tabelas) &&
  !/Mercado|Segredo|Padaria|Inter|Viagem|Confidencial|12345|Vitor/.test(tudo), tabelas);
conferir('8. o perfil aberto ficou no padrão, e a chave só embrulhada', !perfil.nome && perfil.cofre && perfil.cofre.kdf && perfil.cofre.kdf.voltas >= 100000 &&
  perfil.cofre.chave && perfil.cofre.convertido && !/Vitor/.test(JSON.stringify(perfil)), JSON.stringify(perfil.cofre || {}).slice(0, 120));
// A cópia "de alteração" sai uns 45 s depois da mexida: espera ela.
let copias = [];
for (let i = 0; i < 75; i++) {
  copias = await nuvem(p1, 'GET', '/rest/v1/instantaneos?select=motivo,resumo,dados');
  if (Array.isArray(copias) && copias.length) break;
  await p1.waitForTimeout(1000);
}
conferir('8b. as cópias automáticas também sobem cifradas (dados e resumo)', copias.length > 0 &&
  copias.every(x => x.dados.startsWith('cofre1:') && x.resumo.startsWith('cofre1:')), copias.map(x => x.motivo + ':' + x.dados.slice(0, 10)).join(' '));
await p1.reload({ waitUntil: 'networkidle' }); await p1.waitForTimeout(5000);
await p1.click('#navegacao button:has-text("Transações")'); await p1.waitForTimeout(1200);
const tr1 = limpo(await p1.textContent('#telaTransacoes'));
conferir('9. no próprio aparelho, nada muda: tudo continua à vista, sem pedir senha', /Mercado Segredo/.test(tr1) && !(await p1.locator('#folha .campo-senha-dados').count()), tr1.slice(0, 80));

// ---- aparelho 2: entra e pede a senha uma vez ----
const p2 = await novaPagina();
await p2.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await p2.click('.btn-contorno:has-text("Entrar na minha conta")'); await p2.waitForTimeout(1200);
const campos = p2.locator('.ent-campo input');
await campos.nth(0).fill(email); await campos.nth(1).fill('senha123');
await p2.click('.btn-dourado:has-text("Entrar")');
await p2.waitForSelector('#folha .botao-abrir-cofre', { timeout: 30000 }).catch(() => {});
conferir('10. outro aparelho: pede a senha dos dados', await p2.locator('#folha .botao-abrir-cofre').count() === 1);
await p2.screenshot({ path: dir + '/z198-senha-outro-aparelho.png' });
await p2.fill('#folha .campo-senha-dados', 'errada-errada');
await p2.click('#folha .botao-abrir-cofre');
await p2.waitForFunction(() => /Senha errada/.test((document.querySelector('#folha') || {}).textContent || ''), null, { timeout: 20000 }).catch(() => {});
conferir('11. senha errada não abre', /Senha errada/.test(limpo(await p2.textContent('#folha'))));
await p2.fill('#folha .campo-senha-dados', SENHA_DADOS);
await p2.click('#folha .botao-abrir-cofre'); await p2.waitForTimeout(8000);
await p2.click('#navegacao button:has-text("Transações")'); await p2.waitForTimeout(1500);
const tr2 = limpo(await p2.textContent('#telaTransacoes'));
conferir('12. com a senha certa, os dados descem e abrem', /Mercado Segredo/.test(tr2) && /Padaria Secreta/.test(tr2), tr2.slice(0, 120));
await p2.click('#navegacao button:has-text("Planejar")'); await p2.waitForTimeout(1200);
conferir('13. metas e orçamento também', /Viagem Confidencial/.test(limpo(await p2.textContent('#telaPlanejamento'))));
await p2.click('#navegacao button:has-text("Mais")'); await p2.waitForTimeout(900);
conferir('14. em Mais, a linha diz que a criptografia está ligada', /criptografia ligada/.test(limpo(await p2.textContent('#telaMais .botao-proteja'))));
await p2.click('#telaMais .botao-proteja'); await p2.waitForTimeout(800);
const ligada = limpo(await p2.textContent('#folha .botao-senha-dados'));
await p2.click('#folha .botao-senha-dados'); await p2.waitForTimeout(800);
conferir('14b. e dentro, "Ligada ✓", com "Trocar a senha"', /Ligada ✓/.test(ligada) && await p2.locator('#folha .botao-trocar-senha').count() === 1, ligada);
for (let i = 0; i < 3 && await p2.locator('#folha.aberta').count(); i++) { await p2.goBack(); await p2.waitForTimeout(600); }
// recarregando, não pede de novo
await p2.reload({ waitUntil: 'networkidle' }); await p2.waitForTimeout(6000);
conferir('15. recarregando, não pede de novo', !(await p2.locator('#folha .botao-abrir-cofre').count()));

// ---- aparelho 3: esqueceu a senha ----
const p3 = await novaPagina();
await p3.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await p3.click('.btn-contorno:has-text("Entrar na minha conta")'); await p3.waitForTimeout(1200);
const campos3 = p3.locator('.ent-campo input');
await campos3.nth(0).fill(email); await campos3.nth(1).fill('senha123');
await p3.click('.btn-dourado:has-text("Entrar")');
await p3.waitForSelector('#folha .botao-esqueci-cofre', { timeout: 30000 });
await p3.click('#folha .botao-esqueci-cofre');
await p3.waitForSelector('#dialogoFundo.aberta'); await p3.waitForTimeout(400);
const aviso = limpo(await p3.textContent('#dialogoFundo'));
conferir('16. "Esqueci a senha" explica que não tem volta e deixa escolher', /não abrem mais/.test(aviso) && /Deixar como está/.test(aviso), aviso.slice(0, 120));
await p3.click('#dialogoAcoes button:has-text("Apagar a nuvem")'); await p3.waitForTimeout(700);
await p3.click('#dialogoAcoes button:has-text("Apagar de vez")');
await p3.waitForSelector('#folha .botao-criar-cofre', { timeout: 30000 }).catch(() => {});
const depois = await nuvem(p3, 'GET', '/rest/v1/cofre?select=id');
const perfil3 = (await nuvem(p3, 'GET', '/rest/v1/perfis?select=cofre'))[0] || {};
conferir('17. apagado: o cofre some da nuvem e o app pede uma senha nova', !depois.length && !perfil3.cofre &&
  await p3.locator('#folha .botao-criar-cofre').count() === 1, depois.length);

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
