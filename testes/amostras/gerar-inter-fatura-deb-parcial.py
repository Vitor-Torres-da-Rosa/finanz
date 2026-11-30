# Fatura do cartao do Banco Inter (sintetica, nomes inventados), no
# formato dos prints do Vitor de 01/12/2026: o debito automatico parcial
# ("DEB AUT PARCIAL") e o estorno dele ("EST DEB AUTOM PARCIAL MAN") nao
# sao compra, nem o "PAGAMENTO DE FATURA" e o "PAGAMENTO ON LINE". So a parcela da loja e compra:
# R$ 2.013,37. Gera inter-fatura-deb-parcial.pdf.
paginas = []
paginas.append([
    (800, [(40, 'F2', 'Banco Inter'), (400, 'F1', 'Fatura do cartao')]),
    (780, [(40, 'F1', 'FULANO DE TAL')]),
    (760, [(40, 'F1', 'Data de vencimento'), (200, 'F1', '10/09/2026')]),
    (746, [(40, 'F1', 'Valor da fatura'), (200, 'F1', 'R$ 2.013,37')]),
    (720, [(40, 'F2', 'Despesas da fatura')]),
    (700, [(40, 'F1', 'Data'), (140, 'F1', 'Movimentacao'), (360, 'F1', 'Beneficiario'), (480, 'F1', 'Valor')]),
    (684, [(40, 'F1', '09 de ago. 2026'), (140, 'F1', 'EST DEB AUTOM PARCIAL MAN'), (360, 'F1', '-'), (480, 'F1', 'R$ 500,00')]),
    (670, [(40, 'F1', '07 de ago. 2026'), (140, 'F1', 'PAGAMENTO DE FATURA'), (360, 'F1', '-'), (480, 'F1', '+ R$ 2.013,40')]),
    (656, [(40, 'F1', '07 de ago. 2026'), (140, 'F1', 'DEB AUT PARCIAL'), (360, 'F1', '-'), (480, 'F1', '+ R$ 500,00')]),
    (663, [(40, 'F1', '07 de ago. 2026'), (140, 'F1', 'PAGAMENTO ON LINE'), (360, 'F1', '-'), (480, 'F1', 'R$ 2.013,37')]),
    (642, [(40, 'F1', '16 de jul. 2026'), (140, 'F1', 'LOJA EXEMPLO* CICLANO (Parcela 02 de 06)'), (360, 'F1', '-'), (480, 'F1', 'R$ 2.013,37')]),
    (610, [(40, 'F1', 'Total da fatura'), (480, 'F1', 'R$ 2.013,37')]),
])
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
open('inter-fatura-deb-parcial.pdf', 'wb').write(out)
print('ok', len(out), 'bytes,', len(paginas), 'paginas')
