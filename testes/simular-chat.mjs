// Relatório da simulação do chat: roda todas as frases de chat-corpus.mjs e
// mostra, por assunto, quantas o chat acertou e o que respondeu nas outras.
//   node testes/simular-chat.mjs            (tudo)
//   node testes/simular-chat.mjs saldo      (só os grupos com "saldo" no nome)
// Precisa do app de teste no ar (bash testes/subir.sh).
import fs from 'node:fs';
import path from 'node:path';
import { chromium, dir } from './comum.mjs';
import { abrirComDados, rodar } from './chat-simulacao.mjs';
import { grupos } from './chat-corpus.mjs';

const filtro = (process.argv[2] || '').toLowerCase();
const escolhidos = grupos.filter(g => !filtro || g.grupo.toLowerCase().includes(filtro));
const browser = await chromium.launch();
const { page, erros } = await abrirComDados(browser, 'simular');
const resultado = await rodar(page, escolhidos);
let ok = 0, total = 0;
const linhas = [];
for (const r of resultado) {
  ok += r.ok; total += r.total;
  linhas.push((r.ok === r.total ? '✓' : '✗') + ' ' + r.grupo + ': ' + r.ok + '/' + r.total);
  for (const f of r.falhas) linhas.push('    "' + f.frase + '" → ' + f.final.slice(0, 160));
}
const semCat = resultado.flatMap(r => r.semCategoria || []);
if (semCat.length) linhas.push('', 'perguntou a categoria (' + semCat.length + '): ' + semCat.join(' | '));
linhas.push('', 'total: ' + ok + '/' + total + ' (' + Math.round(100 * ok / Math.max(total, 1)) + '%)');
if (erros.length) linhas.push('erros na página: ' + erros.join(' | '));
const texto = linhas.join('\n');
console.log(texto);
fs.writeFileSync(path.join(dir, 'simulacao-chat.txt'), texto + '\n');
await browser.close();
