# Extrato do Banco Inter com a descrição repetida ("Pix enviado Pix
# enviado: ..."), como sai em alguns PDFs do banco. O app mostra o texto uma
# vez só (teste t74). Dados fictícios (pedido do Vitor, 28/12/2026);
# substitui o inter-repetido.pdf antigo, que tinha nomes reais.
#
# Rodar de dentro de testes/amostras: python3 gerar-inter-repetido.py
import zlib

LINHAS = [
    'Extrato Banco Inter',
    'Periodo: 26 de Maio de 2022 a 09 de Junho de 2022',
    'Data Descricao Valor Saldo por transacao',
    '26 de Maio de 2022 Saldo do dia: R$ 1.000,00',
    'Pix enviado Pix enviado: "Cp :31872495-Fulana de Tal Exemplo" -R$ 120,00 R$ 880,00',
    '06 de Junho de 2022 Saldo do dia: R$ 200,00',
    'Pix enviado Pix enviado: "Cp :31872495-Fulana de Tal Exemplo" -R$ 680,00 R$ 200,00',
    '09 de Junho de 2022 Saldo do dia: R$ 50,00',
    'Pix recebido Pix recebido: "Cp :18236120-Ciclano Exemplo" R$ 9,50 R$ 59,50',
]


def esc(t):
    return t.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')


corpo = ['BT /F1 9 Tf']
y = 780
for t in LINHAS:
    corpo.append('1 0 0 1 40 %d Tm (%s) Tj' % (y, esc(t)))
    y -= 22
corpo.append('ET')
stream = zlib.compress('\n'.join(corpo).encode('latin-1'), 9)
objs = [
    b'<< /Type /Catalog /Pages 2 0 R >>',
    b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    b'<< /Length %d /Filter /FlateDecode >>\nstream\n' % len(stream) + stream + b'\nendstream',
    b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
]
out = bytearray(b'%PDF-1.4\n')
pos = []
for i, o in enumerate(objs, 1):
    pos.append(len(out))
    out += b'%d 0 obj\n' % i + o + b'\nendobj\n'
xref = len(out)
out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objs) + 1)
for p in pos:
    out += b'%010d 00000 n \n' % p
out += b'trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n' % (len(objs) + 1, xref)
open('inter-repetido.pdf', 'wb').write(bytes(out))
print('inter-repetido.pdf gerado')
