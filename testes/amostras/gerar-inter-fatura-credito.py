# Fatura do cartao do Banco Inter (sintetica, nomes inventados), no formato
# dos prints do Vitor de 01/12/2026: uma compra no Mercado Livre em 6x com as
# 6 parcelas antecipadas na mesma fatura e o estorno dela com "+" na frente
# ("+ R$ 299,91"), que e credito, nao gasto. E a parcela 2/6 de outra compra
# com centavos a menos que a 1/6. Vence em 07/12/2026.
# Gera inter-fatura-credito.pdf.
paginas = []
L = []
y = 690
def lin(data, desc, valor):
    global y
    L.append((y, [(40, 'F1', data), (140, 'F1', desc), (360, 'F1', '-'), (470, 'F1', valor)]))
    y -= 14
lin('28 de nov. 2026', 'LOJA DE PECAS', 'R$ 35,00')
lin('12 de nov. 2026', 'MERCADOLIVRE*MERCADOL (Parcela 01 de 06)', '+ R$ 299,91')
lin('07 de nov. 2026', 'PAGAMENTO ON LINE', '+ R$ 2.787,30')
lin('02 de nov. 2026', 'MERCADOLIVRE*MERCADOL (Parcela 01 de 06)', 'R$ 50,01')
for k in range(2, 7):
    lin('02 de nov. 2026', 'MERCADOLIVRE*MERCADOL (Parcela 0%d de 06)' % k, 'R$ 49,98')
lin('08 de out. 2026', 'FULANA DE TAL (Parcela 02 de 06)', 'R$ 460,69')
paginas.append([
    (800, [(40, 'F2', 'Banco Inter'), (400, 'F1', 'Fatura do cartao')]),
    (780, [(40, 'F1', 'FULANO DE TAL')]),
    (760, [(40, 'F1', 'Data de vencimento'), (200, 'F1', '07/12/2026')]),
    (746, [(40, 'F1', 'Valor da fatura'), (200, 'F1', 'R$ 495,69')]),
    (720, [(40, 'F2', 'Despesas da fatura')]),
    (704, [(40, 'F1', 'Data'), (140, 'F1', 'Movimentacao'), (360, 'F1', 'Beneficiario'), (470, 'F1', 'Valor')]),
] + L + [(y - 20, [(40, 'F1', 'Total da fatura'), (470, 'F1', 'R$ 495,69')])])
def esc(t): return t.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
objs = [b'<< /Type /Catalog /Pages 2 0 R >>', None]
kids = []
fontes = len(objs) + 1
objs.append(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
objs.append(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
for linhas in paginas:
    corpo = []
    for y, partes in linhas:
        for x, f, t in partes:
            corpo.append('BT /%s 9 Tf %d %d Td (%s) Tj ET' % (f, x, y, esc(t)))
    stream = '\n'.join(corpo).encode('latin-1')
    objs.append(b'<< /Length %d >>\nstream\n' % len(stream) + stream + b'\nendstream')
    conteudo = len(objs)
    objs.append(b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 %d 0 R /F2 %d 0 R >> >> /Contents %d 0 R >>' % (fontes, fontes + 1, conteudo))
    kids.append(len(objs))
objs[1] = b'<< /Type /Pages /Kids [' + b' '.join(b'%d 0 R' % k for k in kids) + b'] /Count %d >>' % len(kids)
out = bytearray(b'%PDF-1.4\n')
pos = []
for i, o in enumerate(objs, 1):
    pos.append(len(out))
    out += b'%d 0 obj\n' % i + o + b'\nendobj\n'
xref = len(out)
out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objs) + 1)
for p in pos: out += b'%010d 00000 n \n' % p
out += b'trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n' % (len(objs) + 1, xref)
open('inter-fatura-credito.pdf', 'wb').write(out)
print('ok', len(out), 'bytes,', len(paginas), 'paginas')
